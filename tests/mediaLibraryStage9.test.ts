import { describe, expect, it, vi } from 'vitest';
import { Permission, Role, type Models } from 'appwrite';
import { STORAGE_BUCKET_SPEC } from '../appwrite/schema';
import {
  buildZipArchiveBytes,
  computeCrc32,
  computeFileSha256,
  computeMediaAssociations,
  computeStorageDashboardStats,
  detectDuplicateGroups,
  inferMediaAssetCategory,
  removeMediaCollectionSafely,
  removeMediaFolderSafely,
  sanitizeMediaFilename,
  validateFileMagicBytes,
  validateMediaUploadFull,
  INITIAL_MEDIA_COLLECTIONS,
  INITIAL_MEDIA_FOLDERS,
} from '../src/utils/mediaLibraryUtils';
import {
  createAppwriteStorageService,
  type StorageLike,
} from '../src/services/appwriteStorageService';
import type { ExtendedMediaAsset, TablesDBLike } from '../src/services/appwriteDatabaseService';
import type { MediaFolder } from '../src/types/creatorflow';
import {
  mergeCloudIntoLocalWorkspace,
  type WorkspaceSnapshot,
} from '../src/services/workspaceSyncService';
import {
  MEDIA_AI_METADATA_ONLY_DISCLAIMER,
  MEDIA_AI_MULTIMODAL_DISCLAIMER,
  MEDIA_AI_PRODUCTION_MATCH_DISCLAIMER,
  PROMPT_REGISTRY_VERSION,
} from '../server/ai/promptRegistry';
import {
  AiServiceError,
  createServerAiService,
  type GenAiClientLike,
} from '../server/ai/geminiService';
import {
  INITIAL_ASSISTANT_MESSAGES,
  INITIAL_SAMPLE_IDEAS,
  INITIAL_SAMPLE_PLANNER_ITEMS,
  INITIAL_SAMPLE_PROJECTS,
  INITIAL_USER_SETTINGS,
} from '../src/data/demoData';

function makeFile(bytes: Uint8Array | string, name: string, type: string): File {
  const payload = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes;
  const copy = new Uint8Array(payload.byteLength);
  copy.set(payload);
  return new File([copy.buffer], name, { type });
}

describe('Stage 9 — Media Library File Validation & Security Hardening', () => {
  it('allows expanded Stage 9 extensions while strictly excluding SVG and executables', () => {
    const allowed = new Set<string>(STORAGE_BUCKET_SPEC.allowedFileExtensions);
    for (const ext of [
      'png', 'jpg', 'jpeg', 'webp', 'gif',
      'mp4', 'webm', 'mov',
      'mp3', 'wav', 'm4a', 'ogg',
      'pdf', 'txt', 'docx', 'json',
    ]) {
      expect(allowed.has(ext)).toBe(true);
    }
    for (const blocked of ['svg', 'svgz', 'html', 'js', 'exe', 'sh', 'php', 'bat']) {
      expect(allowed.has(blocked)).toBe(false);
    }
  });

  it('sanitizes path traversal, null bytes, and dangerous filename characters', () => {
    expect(sanitizeMediaFilename('../../etc/passwd.png')).toBe('passwd.png');
    expect(sanitizeMediaFilename('C:\\evil\\..\\shot<1>:final?.jpg')).toBe('shot_1__final_.jpg');
    expect(sanitizeMediaFilename('...hidden\0name.txt')).toBe('hiddenname.txt');
    expect(sanitizeMediaFilename('   ')).toBe('untitled-asset');
  });

  it('accepts valid files with genuine magic bytes across all 5 categories', async () => {
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const jpgBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const webpBytes = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    const gifBytes = new TextEncoder().encode('GIF89a\x01\x00\x01\x00');
    const mp4Bytes = new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]);
    const webmBytes = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42]);
    const mp3Bytes = new TextEncoder().encode('ID3\x03\x00\x00\x00\x00\x00\x10');
    const wavBytes = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45,
    ]);
    const oggBytes = new TextEncoder().encode('OggS\x00\x02');
    const pdfBytes = new TextEncoder().encode('%PDF-1.7\n%CreatorFlow Brief');
    const docxBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);

    const resPng = await validateMediaUploadFull(makeFile(pngBytes, 'thumb.png', 'image/png'));
    expect(resPng.category).toBe('image');
    expect(resPng.sanitizedName).toBe('thumb.png');

    expect((await validateMediaUploadFull(makeFile(jpgBytes, 'cover.jpg', 'image/jpeg'))).category).toBe('image');
    expect((await validateMediaUploadFull(makeFile(webpBytes, 'banner.webp', 'image/webp'))).category).toBe('image');
    expect((await validateMediaUploadFull(makeFile(gifBytes, 'loop.gif', 'image/gif'))).category).toBe('image');
    expect((await validateMediaUploadFull(makeFile(mp4Bytes, 'broll.mp4', 'video/mp4'))).category).toBe('video');
    expect((await validateMediaUploadFull(makeFile(webmBytes, 'clip.webm', 'video/webm'))).category).toBe('video');
    expect((await validateMediaUploadFull(makeFile(mp3Bytes, 'vo.mp3', 'audio/mpeg'))).category).toBe('audio');
    expect((await validateMediaUploadFull(makeFile(wavBytes, 'sfx.wav', 'audio/wav'))).category).toBe('audio');
    expect((await validateMediaUploadFull(makeFile(oggBytes, 'bed.ogg', 'audio/ogg'))).category).toBe('audio');
    expect((await validateMediaUploadFull(makeFile(pdfBytes, 'brief.pdf', 'application/pdf'))).category).toBe('document');
    expect((await validateMediaUploadFull(makeFile('Production brief notes', 'notes.txt', 'text/plain'))).category).toBe('document');
    expect((await validateMediaUploadFull(
      makeFile(docxBytes, 'script.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    )).category).toBe('document');
    expect((await validateMediaUploadFull(makeFile('{"scene":1}', 'manifest.json', 'application/json'))).category).toBe('other');
    expect(inferMediaAssetCategory('manifest.json', 'application/json')).toBe('other');
  });

  it('blocks SVG, executables, spoofed extensions, disguised script payloads, 0-byte, and >25MB files', async () => {
    await expect(
      validateMediaUploadFull(makeFile('<svg></svg>', 'logo.svg', 'image/svg+xml'))
    ).rejects.toThrow(/SVG/i);

    await expect(
      validateMediaUploadFull(makeFile('echo hi', 'run.sh', 'text/plain'))
    ).rejects.toThrow(/executable or script/i);

    const peDisguised = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
    await expect(
      validateMediaUploadFull(makeFile(peDisguised, 'fake.png', 'image/png'))
    ).rejects.toThrow(/executable binary/i);

    const elfDisguised = new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01, 0x01, 0x00]);
    expect(validateFileMagicBytes(elfDisguised, 'mp4', 'video/mp4').valid).toBe(false);

    const shebangTxt = new TextEncoder().encode('#!/bin/bash\nrm -rf /');
    await expect(
      validateMediaUploadFull(makeFile(shebangTxt, 'notes.txt', 'text/plain'))
    ).rejects.toThrow(/executable binary or shell script/i);

    await expect(
      validateMediaUploadFull(makeFile('<html><script>alert(1)</script></html>', 'readme.txt', 'text/plain'))
    ).rejects.toThrow(/SVG, HTML, or embedded script/i);

    await expect(
      validateMediaUploadFull(makeFile('not actually a png image', 'spoof.png', 'image/png'))
    ).rejects.toThrow(/does not match a valid PNG/i);

    await expect(
      validateMediaUploadFull(makeFile(new Uint8Array([]), 'empty.txt', 'text/plain'))
    ).rejects.toThrow(/empty/i);

    const fakeBigFile = {
      name: 'huge.mp4',
      size: 27 * 1024 * 1024,
      type: 'video/mp4',
      slice: () => new Blob([new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70])]),
    } as unknown as File;
    await expect(validateMediaUploadFull(fakeBigFile)).rejects.toThrow(/25 MB/i);
  });
});

describe('Stage 9 — SHA-256 Hashing, Duplicate Detection, Safe Folder/Collection Deletion & Storage Stats', () => {
  it('computes deterministic SHA-256 hashes and separates exact hash duplicates from potential name duplicates', async () => {
    const h1 = await computeFileSha256(new TextEncoder().encode('identical-frame-bytes'));
    const h2 = await computeFileSha256(new TextEncoder().encode('identical-frame-bytes'));
    const h3 = await computeFileSha256(new TextEncoder().encode('different-frame-bytes'));

    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toHaveLength(64);

    const assets: ExtendedMediaAsset[] = [
      {
        id: 'a1',
        name: 'Hero_Thumb.png',
        category: 'image',
        formatLabel: 'PNG',
        sizeLabel: '1.0 MB',
        sizeBytes: 1_048_576,
        durationOrDimensions: '1280×720',
        createdAt: '2026-10-20',
        previewTint: '',
        isSampleData: false,
        sha256Hash: h1,
      },
      {
        id: 'a2',
        name: 'Hero_Thumb_Copy.png',
        category: 'image',
        formatLabel: 'PNG',
        sizeLabel: '1.0 MB',
        sizeBytes: 1_048_576,
        durationOrDimensions: '1280×720',
        createdAt: '2026-10-21',
        previewTint: '',
        isSampleData: false,
        sha256Hash: h2,
      },
      {
        id: 'a3',
        name: 'Brief.pdf',
        category: 'document',
        formatLabel: 'PDF',
        sizeLabel: '200 KB',
        sizeBytes: 204_800,
        durationOrDimensions: 'PDF',
        createdAt: '2026-10-19',
        previewTint: '',
        isSampleData: false,
      },
      {
        id: 'a4',
        name: 'brief.pdf',
        category: 'document',
        formatLabel: 'PDF',
        sizeLabel: '250 KB',
        sizeBytes: 256_000,
        durationOrDimensions: 'PDF',
        createdAt: '2026-10-22',
        previewTint: '',
        isSampleData: false,
      },
      {
        id: 'a5',
        name: 'Hero_Thumb_Trashed.png',
        category: 'image',
        formatLabel: 'PNG',
        sizeLabel: '1.0 MB',
        sizeBytes: 1_048_576,
        durationOrDimensions: '1280×720',
        createdAt: '2026-10-22',
        previewTint: '',
        isSampleData: false,
        sha256Hash: h1,
        deletedAt: '2026-10-24T00:00:00Z',
      },
    ];

    const groups = detectDuplicateGroups(assets);
    expect(groups).toHaveLength(2);
    const exact = groups.find((g) => g.matchType === 'exact-hash');
    const potential = groups.find((g) => g.matchType === 'potential-name');

    expect(exact).toBeDefined();
    expect(exact!.assets.map((a) => a.id)).toEqual(['a1', 'a2']);
    expect(exact!.reclaimableBytes).toBe(1_048_576);

    expect(potential).toBeDefined();
    expect(potential!.assets.map((a) => a.id)).toEqual(['a3', 'a4']);
    expect(potential!.reclaimableBytes).toBe(0);
    expect(potential!.reason).toMatch(/not guaranteed identical/i);
  });

  it('safely deletes folders and collections without deleting any underlying assets', () => {
    const folders: MediaFolder[] = [
      { id: 'f-root', name: 'Root', parentId: null, color: 'cyan', createdAt: '2026-10-01', updatedAt: '2026-10-01' },
      { id: 'f-mid', name: 'Middle', parentId: 'f-root', color: 'violet', createdAt: '2026-10-01', updatedAt: '2026-10-01' },
      { id: 'f-leaf', name: 'Leaf', parentId: 'f-mid', color: 'emerald', createdAt: '2026-10-01', updatedAt: '2026-10-01' },
    ];
    const assets: ExtendedMediaAsset[] = [
      {
        id: 'a1',
        name: 'Clip.mp4',
        category: 'video',
        formatLabel: 'MP4',
        sizeLabel: '2 MB',
        durationOrDimensions: '00:15',
        createdAt: '2026-10-20',
        previewTint: '',
        isSampleData: false,
        folderId: 'f-mid',
        collectionIds: ['mcol-brand-kit', 'mcol-launch'],
      },
    ];

    const afterFolderDel = removeMediaFolderSafely(folders, assets, 'f-mid');
    expect(afterFolderDel.folders.map((f) => f.id)).toEqual(['f-root', 'f-leaf']);
    expect(afterFolderDel.folders.find((f) => f.id === 'f-leaf')?.parentId).toBe('f-root');
    expect(afterFolderDel.assets).toHaveLength(1);
    expect(afterFolderDel.assets[0].folderId).toBe('f-root');

    const afterColDel = removeMediaCollectionSafely(
      INITIAL_MEDIA_COLLECTIONS,
      afterFolderDel.assets,
      'mcol-brand-kit'
    );
    expect(afterColDel.collections.some((c) => c.id === 'mcol-brand-kit')).toBe(false);
    expect(afterColDel.assets).toHaveLength(1);
    expect(afterColDel.assets[0].collectionIds).toEqual(['mcol-launch']);
  });

  it('detects cross-module associations across Projects, Scripts, Video Scenes, Designs, Planner, and Publish Center', () => {
    const asset: ExtendedMediaAsset = {
      id: 'asset-hero',
      name: 'Hero.png',
      category: 'image',
      formatLabel: 'PNG',
      sizeLabel: '500 KB',
      sizeBytes: 512_000,
      durationOrDimensions: '1280×720',
      createdAt: '2026-10-24',
      previewTint: '',
      isSampleData: false,
      assignedProjectId: 'proj-1',
    };

    const project = {
      ...INITIAL_SAMPLE_PROJECTS[0],
      id: 'proj-1',
      title: 'Launch Video',
      coverAssetId: 'asset-hero',
      publish: {
        ...INITIAL_SAMPLE_PROJECTS[0].publish,
        selectedMediaAssetIds: ['asset-hero'],
      },
      scenes: [
        {
          ...INITIAL_SAMPLE_PROJECTS[0].scenes[0],
          id: 'sc-1',
          title: 'Opening Hook',
          assignedAssetId: 'asset-hero',
        },
      ],
    };

    const summary = computeMediaAssociations(asset, {
      projects: [project],
      scripts: [{ id: 'scr-1', title: 'Launch Script', mediaAssetIds: ['asset-hero'] } as any],
      videoProjects: [
        {
          id: 'vp-1',
          title: 'Launch Cut',
          scenes: [{ id: 'vsc-2', title: 'B-Roll Cutaway', mediaAssetIds: ['asset-hero'] }],
        } as any,
      ],
      designs: [
        {
          id: 'des-1',
          title: 'YouTube Cover',
          elements: [{ id: 'el-1', mediaAssetId: 'asset-hero' }],
          background: { type: 'solid', color: '#000' },
        } as any,
      ],
      plannerItems: [{ id: 'pl-1', title: 'Launch Slot', mediaAssetIds: ['asset-hero'] } as any],
    });

    expect(summary.projects).toHaveLength(1);
    expect(summary.publishProjects).toHaveLength(1);
    expect(summary.scenes).toHaveLength(2);
    expect(summary.scripts).toHaveLength(1);
    expect(summary.designs).toHaveLength(1);
    expect(summary.plannerItems).toHaveLength(1);
    expect(summary.totalReferences).toBe(7);
  });

  it('computes honest Storage Dashboard statistics without fabricating quotas', () => {
    const assets: ExtendedMediaAsset[] = [
      {
        id: 'c1',
        name: 'Cloud.mp4',
        category: 'video',
        formatLabel: 'MP4',
        sizeLabel: '4.0 MB',
        sizeBytes: 4_000_000,
        durationOrDimensions: '00:20',
        createdAt: '2026-10-25',
        previewTint: '',
        isSampleData: false,
        storageFileId: 'file-123',
        assignedProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
      },
      {
        id: 'l1',
        name: 'Local.png',
        category: 'image',
        formatLabel: 'PNG',
        sizeLabel: '500 KB',
        sizeBytes: 500_000,
        durationOrDimensions: '1280×720',
        createdAt: '2026-10-24',
        previewTint: '',
        isSampleData: false,
        localBlobKey: 'mblob-1',
        isArchived: true,
      },
      {
        id: 's1',
        name: 'Sample.png',
        category: 'image',
        formatLabel: 'PNG',
        sizeLabel: '1.2 MB',
        durationOrDimensions: '1280×720',
        createdAt: '2026-10-20',
        previewTint: '',
        isSampleData: true,
      },
      {
        id: 't1',
        name: 'Trashed.pdf',
        category: 'document',
        formatLabel: 'PDF',
        sizeLabel: '100 KB',
        sizeBytes: 100_000,
        durationOrDimensions: 'PDF',
        createdAt: '2026-10-19',
        previewTint: '',
        isSampleData: false,
        deletedAt: '2026-10-25T10:00:00Z',
      },
    ];

    const stats = computeStorageDashboardStats(assets, INITIAL_SAMPLE_PROJECTS, {
      indexedDbBlobCount: 1,
      indexedDbTotalBytes: 500_000,
      browserEstimateUsageBytes: 1_200_000,
      browserEstimateQuotaBytes: 500_000_000,
    });

    expect(stats.totalActiveFiles).toBe(3);
    expect(stats.trashedFiles).toBe(1);
    expect(stats.archivedFiles).toBe(1);
    expect(stats.catalogKnownBytes).toBe(4_500_000);
    expect(stats.cloudStoredBytes).toBe(4_000_000);
    expect(stats.cloudFileCount).toBe(1);
    expect(stats.localIndexedDbCount).toBe(1);
    expect(stats.localIndexedDbBytes).toBe(500_000);
    expect(stats.sampleFixtureCount).toBe(1);
    expect(stats.unknownSizeFileCount).toBe(1);
    expect(stats.byCategory.video.count).toBe(1);
    expect(stats.byCategory.image.count).toBe(2);
  });
});

describe('Stage 9 — Zero-Dependency Store-Mode ZIP Archive Builder', () => {
  it('generates valid ZIP binary headers, CRC-32 checksums, and deduplicates duplicate entry names', () => {
    const data1 = new TextEncoder().encode('CreatorFlow Media Asset 1');
    const data2 = new TextEncoder().encode('CreatorFlow Media Asset 2');

    expect(computeCrc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);

    const zipBytes = buildZipArchiveBytes([
      { name: 'notes.txt', data: data1 },
      { name: 'notes.txt', data: data2 },
    ]);

    const dv = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
    expect(dv.getUint32(0, true)).toBe(0x04034b50);
    expect(dv.getUint32(14, true)).toBe(computeCrc32(data1));
    expect(dv.getUint32(18, true)).toBe(data1.length);

    const eocdOffset = zipBytes.length - 22;
    expect(dv.getUint32(eocdOffset, true)).toBe(0x06054b50);
    expect(dv.getUint16(eocdOffset + 8, true)).toBe(2);

    const ascii = new TextDecoder().decode(zipBytes);
    expect(ascii).toContain('notes.txt');
    expect(ascii).toContain('notes-1.txt');
  });
});

describe('Stage 9 — Centralized Media Library AI Assistant Endpoints & Safeguards', () => {
  it('registers prompt version 3.6.0 and honest disclaimers for multimodal vs metadata-only analysis', () => {
    expect(PROMPT_REGISTRY_VERSION).toBe('3.6.0');
    expect(MEDIA_AI_METADATA_ONLY_DISCLAIMER).toMatch(/metadata-only/i);
    expect(MEDIA_AI_MULTIMODAL_DISCLAIMER).toMatch(/raster image bytes/i);
    expect(MEDIA_AI_PRODUCTION_MATCH_DISCLAIMER).toMatch(/media library metadata/i);
  });

  it('rejects invalid requests (empty asset, disallowed SVG inline image, oversized inline image) and missing API key', async () => {
    const mockClient: GenAiClientLike = {
      models: {
        generateContent: vi.fn(),
        generateContentStream: vi.fn(),
      },
    };
    const svc = createServerAiService({
      getApiKey: () => 'test-key',
      createClient: () => mockClient,
    });

    await expect(
      svc.analyzeMediaAsset({
        asset: { id: '1', name: '', category: 'image', formatLabel: 'PNG', sizeLabel: '10 KB' },
      })
    ).rejects.toMatchObject({ statusCode: 400, code: 'AI_INVALID_REQUEST' });

    await expect(
      svc.analyzeMediaAsset({
        asset: { id: '1', name: 'logo.svg', category: 'image', formatLabel: 'SVG', sizeLabel: '10 KB' },
        imageInlineData: { mimeType: 'image/svg+xml' as any, base64Data: 'PHN2Zz48L3N2Zz4=' },
      })
    ).rejects.toMatchObject({ statusCode: 400, code: 'AI_INVALID_REQUEST' });

    const hugeBase64 = 'A'.repeat(6_000_000);
    await expect(
      svc.analyzeMediaAsset({
        asset: { id: '1', name: 'big.png', category: 'image', formatLabel: 'PNG', sizeLabel: '4.5 MB' },
        imageInlineData: { mimeType: 'image/png', base64Data: hugeBase64 },
      })
    ).rejects.toMatchObject({ statusCode: 400, code: 'AI_INVALID_REQUEST' });

    await expect(
      svc.matchMediaToProduction({
        projectContext: { id: 'p1', title: 'Test', primaryPlatform: 'YouTube' },
        scenes: [],
        assets: [],
      })
    ).rejects.toMatchObject({ statusCode: 400, code: 'AI_INVALID_REQUEST' });

    const noKeySvc = createServerAiService({ getApiKey: () => '' });
    await expect(
      noKeySvc.analyzeMediaAsset({
        asset: { id: '1', name: 'clip.mp4', category: 'video', formatLabel: 'MP4', sizeLabel: '2 MB' },
      })
    ).rejects.toBeInstanceOf(AiServiceError);
  });

  it('runs metadata-only and multimodal-image asset analysis honestly and strips hallucinated project IDs', async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        suggestedDescription: 'High-contrast studio thumbnail cover',
        suggestedTags: ['Thumbnail', 'thumbnail', 'Studio', 'YouTube'],
        suggestedKeywords: ['creator setup', 'tech review'],
        suggestedCategory: 'image',
        suggestedFolderName: 'Thumbnails & Covers',
        suggestedProjectId: 'hallucinated-proj-id',
        suggestedProjectReason: 'Looks relevant',
        confidenceNote: 'Based on provided metadata.',
      }),
      usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 80, totalTokenCount: 200 },
    });

    const svc = createServerAiService({
      getApiKey: () => 'test-key',
      createClient: () => ({ models: { generateContent, generateContentStream: vi.fn() } }),
    });

    // 1. Metadata-only mode
    const metaRes = await svc.analyzeMediaAsset({
      asset: { id: 'a1', name: 'studio_cover.png', category: 'image', formatLabel: 'PNG', sizeLabel: '420 KB' },
      projects: [{ id: 'proj-real', title: 'Tech Setup 2026', primaryPlatform: 'YouTube' }],
    });

    expect(metaRes.analysisMode).toBe('metadata-only');
    expect(metaRes.disclaimer).toBe(MEDIA_AI_METADATA_ONLY_DISCLAIMER);
    expect(metaRes.suggestedProjectId).toBeNull();
    expect(metaRes.suggestedTags).toEqual(['thumbnail', 'studio', 'youtube']);

    // 2. Multimodal image mode
    const visionRes = await svc.analyzeMediaAsset({
      asset: { id: 'a1', name: 'studio_cover.png', category: 'image', formatLabel: 'PNG', sizeLabel: '420 KB' },
      projects: [{ id: 'proj-real', title: 'Tech Setup 2026', primaryPlatform: 'YouTube' }],
      imageInlineData: { mimeType: 'image/png', base64Data: 'iVBORw0KGgo=' },
    });
    expect(visionRes.analysisMode).toBe('multimodal-image');
    expect(visionRes.disclaimer).toBe(MEDIA_AI_MULTIMODAL_DISCLAIMER);
    const secondCallArg = generateContent.mock.calls[1][0];
    expect(secondCallArg.contents.parts[0].inlineData).toEqual({
      mimeType: 'image/png',
      data: 'iVBORw0KGgo=',
    });
  });

  it('strictly filters hallucinated sceneIds and assetIds in matchMediaToProduction', async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        summary: 'Matched 1 scene and identified 1 missing asset.',
        missingAssets: [
          {
            label: 'Desk overhead B-roll',
            category: 'video',
            reason: 'Needed for Scene 2 walkthrough.',
            targetSceneTitle: 'Gear Walkthrough',
            priority: 'high',
          },
        ],
        sceneMatches: [
          {
            sceneId: 'sc-real-1',
            sceneTitle: 'Opening Hook',
            recommendedAssetId: 'asset-real-1',
            recommendedAssetName: 'Intro_Cover.png',
            rationale: 'Strong visual hook',
          },
          {
            sceneId: 'sc-fake-999',
            sceneTitle: 'Invented Scene',
            recommendedAssetId: 'asset-real-1',
            recommendedAssetName: 'Intro_Cover.png',
            rationale: 'Should be filtered out',
          },
          {
            sceneId: 'sc-real-1',
            sceneTitle: 'Opening Hook',
            recommendedAssetId: 'asset-fake-999',
            recommendedAssetName: 'Fake.mp4',
            rationale: 'Should be filtered out',
          },
        ],
        organizationTips: ['Group all Q4 B-roll clips into one folder.'],
      }),
      usageMetadata: { promptTokenCount: 150, candidatesTokenCount: 90, totalTokenCount: 240 },
    });

    const svc = createServerAiService({
      getApiKey: () => 'test-key',
      createClient: () => ({ models: { generateContent, generateContentStream: vi.fn() } }),
    });

    const res = await svc.matchMediaToProduction({
      projectContext: { id: 'p1', title: 'Studio Tour', primaryPlatform: 'YouTube' },
      scenes: [{ id: 'sc-real-1', order: 1, title: 'Opening Hook', visualDescription: 'Wide studio shot' }],
      assets: [{ id: 'asset-real-1', name: 'Intro_Cover.png', category: 'image', formatLabel: 'PNG', sizeLabel: '500 KB' }],
    });

    expect(res.sceneMatches).toHaveLength(1);
    expect(res.sceneMatches[0].sceneId).toBe('sc-real-1');
    expect(res.sceneMatches[0].recommendedAssetId).toBe('asset-real-1');
    expect(res.missingAssets).toHaveLength(1);
    expect(res.disclaimer).toBe(MEDIA_AI_PRODUCTION_MATCH_DISCLAIMER);
  });
});

describe('Stage 9 — Appwrite Storage Progress, Cancellation, Document Mapping & Non-Destructive Sync', () => {
  const userId = 'user-dam-1';
  const mockAccount = {
    get: vi.fn().mockResolvedValue({ $id: userId, name: 'Creator', email: 'c@example.com' }),
    create: vi.fn(),
    createEmailPasswordSession: vi.fn(),
    deleteSession: vi.fn(),
  };

  it('fires real onProgress events, maps PDF safely to Appwrite base schema, and cleans up on cancellation or DB failure', async () => {
    const deleteFile = vi.fn().mockResolvedValue({});
    const createFile = vi.fn().mockImplementation(async (params: any) => {
      params.onProgress?.({ progress: 50, sizeUploaded: 12 });
      return {
        $id: 'file-pdf-1',
        $permissions: [Permission.read(Role.user(userId))],
      } as unknown as Models.File;
    });

    const storage: StorageLike = {
      createFile,
      getFile: vi.fn(),
      deleteFile,
      getFileView: vi.fn().mockReturnValue('https://cloud.appwrite.io/view/file-pdf-1'),
      getFileDownload: vi.fn().mockReturnValue('https://cloud.appwrite.io/dl/file-pdf-1'),
      getFilePreview: vi.fn().mockReturnValue('https://cloud.appwrite.io/prev/file-pdf-1'),
    };

    const createRow = vi.fn().mockImplementation(async ({ data }: any) => ({
      $id: 'row-pdf-1',
      ...data,
    }));

    const tablesDB: TablesDBLike = {
      listRows: vi.fn().mockResolvedValue({ total: 0, rows: [] }),
      createRow,
      getRow: vi.fn(),
      updateRow: vi.fn(),
      deleteRow: vi.fn(),
    };

    const storageSvc = createAppwriteStorageService({
      storage,
      tablesDB,
      account: mockAccount as any,
      bucketId: 'creatorflow_media',
      databaseId: 'creatorflow_db',
    });

    const pdfFile = makeFile('%PDF-1.7\nCreator Brief Content', 'Launch_Brief.pdf', 'application/pdf');
    const progressEvents: number[] = [];

    const uploaded = await storageSvc.uploadAssetFile({
      file: pdfFile,
      folderId: 'mfolder-docs',
      tags: ['brief'],
      onProgress: (p) => progressEvents.push(p.percent),
    });

    expect(progressEvents).toEqual([0, 50, 100]);
    expect(uploaded.category).toBe('document');
    expect(uploaded.storageProvider).toBe('appwrite');
    expect(createRow).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          category: 'image',
          asset_purpose: 'project_file',
        }),
      })
    );

    const ac = new AbortController();
    createFile.mockImplementationOnce(async () => {
      ac.abort();
      return { $id: 'file-orphan-1', $permissions: [] } as unknown as Models.File;
    });
    await expect(
      storageSvc.uploadAssetFile({ file: pdfFile, signal: ac.signal })
    ).rejects.toThrow(/cancelled/i);
    expect(deleteFile).toHaveBeenCalledWith({
      bucketId: 'creatorflow_media',
      fileId: 'file-orphan-1',
    });

    createFile.mockResolvedValueOnce({ $id: 'file-comp-1', $permissions: [] } as unknown as Models.File);
    createRow.mockRejectedValueOnce(new Error('DB network failure'));
    await expect(storageSvc.uploadAssetFile({ file: pdfFile })).rejects.toThrow(/DB network failure/i);
    expect(deleteFile).toHaveBeenCalledWith({
      bucketId: 'creatorflow_media',
      fileId: 'file-comp-1',
    });
  });

  it('preserves local IndexedDB blob keys, folders, and collections non-destructively during cloud merge', () => {
    const localSnapshot: WorkspaceSnapshot = {
      projects: INITIAL_SAMPLE_PROJECTS,
      activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
      ideas: INITIAL_SAMPLE_IDEAS,
      plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
      mediaAssets: [
        {
          id: 'local-asset-1',
          name: 'Local_Thumb.png',
          category: 'image',
          formatLabel: 'PNG · Local IndexedDB',
          sizeLabel: '120 KB',
          sizeBytes: 122_880,
          durationOrDimensions: '1280×720',
          createdAt: '2026-10-24',
          previewTint: '',
          isSampleData: false,
          localBlobKey: 'mblob-keep-me',
          storageProvider: 'local-indexeddb',
        },
      ],
      mediaFolders: INITIAL_MEDIA_FOLDERS,
      mediaCollections: INITIAL_MEDIA_COLLECTIONS,
      assistantMessages: INITIAL_ASSISTANT_MESSAGES,
      settings: INITIAL_USER_SETTINGS,
    };

    const cloudSnapshot: WorkspaceSnapshot = {
      projects: [],
      activeProjectId: '',
      ideas: [],
      plannerItems: [],
      mediaAssets: [
        {
          id: 'cloud-row-1',
          name: 'Local_Thumb.png',
          category: 'image',
          formatLabel: 'PNG · Cloud Catalog',
          sizeLabel: '120 KB',
          sizeBytes: 122_880,
          durationOrDimensions: '1280×720',
          createdAt: '2026-10-24',
          previewTint: '',
          isSampleData: false,
          storageProvider: 'catalog-only',
        },
      ],
      mediaFolders: [
        {
          id: 'mfolder-cloud',
          name: 'Cloud Archive',
          parentId: null,
          color: 'amber',
          createdAt: '2026-10-25',
          updatedAt: '2026-10-25',
        },
      ],
      mediaCollections: [],
      assistantMessages: [],
      settings: INITIAL_USER_SETTINGS,
    };

    const { merged } = mergeCloudIntoLocalWorkspace(localSnapshot, cloudSnapshot, {
      cloudLegacyMaps: {
        projects: {},
        mediaAssets: { 'local-asset-1': 'cloud-row-1' },
        ideas: {},
        plannerItems: {},
        assistantMessages: {},
      },
    });

    expect(merged.mediaAssets).toHaveLength(1);
    expect(merged.mediaAssets[0].id).toBe('cloud-row-1');
    expect(merged.mediaAssets[0].localBlobKey).toBe('mblob-keep-me');
    expect(merged.mediaAssets[0].storageProvider).toBe('local-indexeddb');
    expect(merged.mediaFolders?.some((f) => f.id === 'mfolder-cloud')).toBe(true);
    expect(merged.mediaFolders?.some((f) => f.id === 'mfolder-thumbnails')).toBe(true);
    expect(merged.mediaCollections?.some((c) => c.id === 'mcol-brand-kit')).toBe(true);
  });
});
