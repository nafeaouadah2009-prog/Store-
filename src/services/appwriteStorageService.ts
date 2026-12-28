import { ID, Permission, Role, type Models } from 'appwrite';
import { CREATORFLOW_TABLES, STORAGE_BUCKET_SPEC } from '../../appwrite/schema';
import {
  APPWRITE_IDS,
  appwriteAccount,
  appwriteStorage,
  appwriteTablesDB,
} from '../lib/appwriteClient';
import type { MediaAssetCategory } from '../types/creatorflow';
import {
  extractSafeExtension,
  getPreviewTintForCategory,
  inferMediaAssetCategory,
  sanitizeMediaFilename,
  validateMediaUploadFull,
} from '../utils/mediaLibraryUtils';
import {
  requireAuthenticatedUser,
  type AccountClientLike,
} from './appwriteAuthService';
import {
  createAppwriteDatabaseService,
  type ExtendedMediaAsset,
  type TablesDBLike,
} from './appwriteDatabaseService';

/** Client-uploaded files are capped at 25 MB; 50 MB bucket cap leaves headroom for server render outputs */
export const MAX_CLIENT_UPLOAD_BYTES = 26_214_400;

export interface UploadProgressInfo {
  percent: number;
  uploadedBytes: number;
  totalBytes: number;
}

export interface StorageLike {
  createFile(params: {
    bucketId: string;
    fileId: string;
    file: File;
    permissions?: string[];
    onProgress?: (progress: {
      $id?: string;
      progress?: number;
      sizeUploaded?: number;
      chunksTotal?: number;
      chunksUploaded?: number;
    }) => void;
  }): Promise<Models.File>;
  getFile(params: { bucketId: string; fileId: string }): Promise<Models.File>;
  deleteFile(params: { bucketId: string; fileId: string }): Promise<unknown>;
  getFileView(params: { bucketId: string; fileId: string }): string;
  getFileDownload(params: { bucketId: string; fileId: string }): string;
  getFilePreview(params: {
    bucketId: string;
    fileId: string;
    width?: number;
    height?: number;
  }): string;
}

export function extractFileExtension(filename: string): string {
  return extractSafeExtension(filename);
}

export function inferMediaCategory(
  fileName: string,
  mimeType: string
): MediaAssetCategory {
  return inferMediaAssetCategory(fileName, mimeType);
}

export function validateUploadFile(file: {
  name: string;
  size: number;
  type?: string;
}): { extension: string; mimeType: string; category: MediaAssetCategory; sanitizedName: string } {
  const sanitizedName = sanitizeMediaFilename(file.name || '');
  const rawName = (file.name || '').trim();
  if (!rawName) {
    throw new Error('File validation failed: file name is required.');
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    throw new Error('File validation failed: empty files cannot be uploaded.');
  }

  if (file.size > MAX_CLIENT_UPLOAD_BYTES) {
    throw new Error(
      `File "${sanitizedName}" exceeds the 25 MB client upload limit (${(
        file.size /
        (1024 * 1024)
      ).toFixed(1)} MB).`
    );
  }

  const ext = extractFileExtension(sanitizedName);
  const allowedExts = new Set<string>(STORAGE_BUCKET_SPEC.allowedFileExtensions);
  if (!ext || !allowedExts.has(ext)) {
    throw new Error(
      `Unsupported or restricted file extension ".${ext || 'unknown'}". Allowed: ${STORAGE_BUCKET_SPEC.allowedFileExtensions.join(', ')}. (SVG and executables are intentionally excluded for XSS and security safety.)`
    );
  }

  const rawMime = (file.type || '').trim().toLowerCase();
  const allowedMimes = new Set<string>(STORAGE_BUCKET_SPEC.allowedMimeTypes);
  if (rawMime && !allowedMimes.has(rawMime)) {
    throw new Error(
      `Unsupported MIME type "${rawMime}" for file "${sanitizedName}".`
    );
  }

  const normalizedMime =
    rawMime ||
    (ext === 'png'
      ? 'image/png'
      : ext === 'jpg' || ext === 'jpeg'
      ? 'image/jpeg'
      : ext === 'webp'
      ? 'image/webp'
      : ext === 'gif'
      ? 'image/gif'
      : ext === 'mp4'
      ? 'video/mp4'
      : ext === 'webm'
      ? 'video/webm'
      : ext === 'mov'
      ? 'video/quicktime'
      : ext === 'mp3'
      ? 'audio/mpeg'
      : ext === 'wav'
      ? 'audio/wav'
      : ext === 'm4a'
      ? 'audio/mp4'
      : ext === 'ogg'
      ? 'audio/ogg'
      : ext === 'pdf'
      ? 'application/pdf'
      : ext === 'txt'
      ? 'text/plain'
      : ext === 'docx'
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'application/json');

  return {
    extension: ext,
    mimeType: normalizedMime,
    category: inferMediaCategory(sanitizedName, normalizedMime),
    sanitizedName,
  };
}

export function getPrivateOwnerFilePermissions(userId: string): string[] {
  return [
    Permission.read(Role.user(userId)),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId)),
  ];
}

export function createAppwriteStorageService(deps?: {
  storage?: StorageLike | null;
  tablesDB?: TablesDBLike | null;
  account?: AccountClientLike | null;
  bucketId?: string;
  databaseId?: string;
}) {
  const getStorage = (): StorageLike => {
    const s = deps?.storage !== undefined ? deps.storage : appwriteStorage;
    if (!s) {
      throw new Error('Appwrite Storage is not configured.');
    }
    return s;
  };

  const getAccount = (): AccountClientLike | null =>
    deps?.account !== undefined ? deps.account : appwriteAccount;

  const getTablesDb = (): TablesDBLike | null =>
    deps?.tablesDB !== undefined ? deps.tablesDB : appwriteTablesDB;

  const bucketId = deps?.bucketId || APPWRITE_IDS.bucketId;
  const databaseId = deps?.databaseId || APPWRITE_IDS.databaseId;

  const dbService = createAppwriteDatabaseService({
    tablesDB: getTablesDb(),
    account: getAccount(),
    databaseId,
  });

  async function verifyFileOwnership(
    fileId: string,
    verifiedUserId: string
  ): Promise<{ assetRowId: string | null }> {
    const tablesDb = getTablesDb();
    if (tablesDb) {
      const assets = await dbService.listMediaAssets();
      const matchingAsset = assets.find((a) => a.storageFileId === fileId);
      if (matchingAsset) {
        return { assetRowId: matchingAsset.id };
      }

      // Also inspect render_jobs in case fileId is a render output manifest/video
      const jobs = await dbService.listRenderJobs();
      const matchingJob = jobs.find((j) => j.outputStorageFileId === fileId);
      if (matchingJob) {
        return { assetRowId: null };
      }
    }

    // Fallback check against Appwrite File permissions
    const fileMeta = await getStorage().getFile({ bucketId, fileId });
    const expectedRead = Permission.read(Role.user(verifiedUserId));
    if (!Array.isArray(fileMeta.$permissions) || !fileMeta.$permissions.includes(expectedRead)) {
      throw new Error('Forbidden: storage file is not owned by the authenticated user.');
    }
    return { assetRowId: null };
  }

  async function uploadAssetFile(params: {
    file: File;
    assetPurpose?: 'media' | 'thumbnail' | 'project_file';
    assignedProjectId?: string;
    assignedSceneId?: string;
    folderId?: string | null;
    description?: string;
    tags?: string[];
    sha256Hash?: string;
    width?: number;
    height?: number;
    durationSec?: number;
    durationOrDimensions?: string;
    textExcerpt?: string;
    onProgress?: (progress: UploadProgressInfo) => void;
    signal?: AbortSignal;
  }): Promise<ExtendedMediaAsset> {
    if (params.signal?.aborted) {
      throw new Error('Upload cancelled before transfer started.');
    }

    const user = await requireAuthenticatedUser(getAccount());
    // Perform full synchronous + magic-byte signature validation before transferring bytes
    const validatedSync = validateUploadFile(params.file);
    let validatedSig = validatedSync;
    if (typeof params.file.arrayBuffer === 'function') {
      const fullResult = await validateMediaUploadFull(params.file);
      validatedSig = {
        extension: fullResult.extension,
        mimeType: fullResult.mimeType,
        category: fullResult.category,
        sanitizedName: fullResult.safeName,
      };
    }

    if (params.signal?.aborted) {
      throw new Error('Upload cancelled before transfer started.');
    }

    const storage = getStorage();

    // Verify parent project ownership before uploading binary bytes
    if (params.assignedProjectId) {
      const projectRows = await dbService.listProjectRows();
      if (!projectRows.some((p) => p.$id === params.assignedProjectId)) {
        throw new Error('Forbidden: assigned project does not belong to authenticated user.');
      }
    }

    const fileId = ID.unique();
    const createFileArgs: Parameters<StorageLike['createFile']>[0] = {
      bucketId,
      fileId,
      file: params.file,
      permissions: getPrivateOwnerFilePermissions(user.$id),
    };

    if (params.onProgress) {
      params.onProgress({
        percent: 0,
        uploadedBytes: 0,
        totalBytes: params.file.size,
      });
      createFileArgs.onProgress = (evt) => {
        const uploaded = Number(evt.sizeUploaded ?? 0);
        const pct =
          typeof evt.progress === 'number' && Number.isFinite(evt.progress)
            ? Math.min(100, Math.max(0, Math.round(evt.progress)))
            : params.file.size > 0
            ? Math.min(100, Math.round((uploaded / params.file.size) * 100))
            : 0;
        params.onProgress?.({
          percent: pct,
          uploadedBytes: uploaded,
          totalBytes: params.file.size,
        });
      };
    }

    const uploadedFile = await storage.createFile(createFileArgs);

    // If the user cancelled during transfer, immediately delete the uploaded object so no orphan remains
    if (params.signal?.aborted) {
      await storage.deleteFile({ bucketId, fileId: uploadedFile.$id }).catch(() => {});
      throw new Error('Upload cancelled by user.');
    }

    if (params.onProgress) {
      params.onProgress({
        percent: 100,
        uploadedBytes: params.file.size,
        totalBytes: params.file.size,
      });
    }

    const sizeKB = Math.max(1, Math.round(params.file.size / 1024));
    const sizeLabel =
      sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
    const nowIso = new Date().toISOString();
    const effectivePurpose =
      params.assetPurpose ||
      (validatedSig.category === 'document' || validatedSig.category === 'other'
        ? 'project_file'
        : 'media');

    try {
      const createdAsset = await dbService.createMediaAsset({
        name: validatedSig.sanitizedName,
        originalFileName: validatedSig.sanitizedName,
        category: validatedSig.category,
        assetPurpose: effectivePurpose,
        storageBucket: bucketId,
        storageFileId: uploadedFile.$id,
        storageProvider: 'appwrite',
        mimeType: validatedSig.mimeType,
        sizeBytes: params.file.size,
        formatLabel: `${validatedSig.extension.toUpperCase()} · Appwrite Private Storage`,
        sizeLabel,
        durationOrDimensions:
          params.durationOrDimensions ||
          (validatedSig.category === 'image'
            ? 'Cloud Image'
            : validatedSig.category === 'video'
            ? 'Cloud Video'
            : validatedSig.category === 'audio'
            ? 'Cloud Audio'
            : 'Cloud Document'),
        createdAt: nowIso.slice(0, 10),
        updatedAt: nowIso,
        assignedProjectId: params.assignedProjectId,
        assignedSceneId: params.assignedSceneId,
        previewTint: getPreviewTintForCategory(validatedSig.category),
        isSampleData: false,
        folderId: params.folderId ?? null,
        description: params.description,
        tags: params.tags,
        sha256Hash: params.sha256Hash,
        width: params.width,
        height: params.height,
        durationSec: params.durationSec,
        textExcerpt: params.textExcerpt,
      });

      // Keep projects.thumbnail_file_id updated if purpose is thumbnail
      const tablesDb = getTablesDb();
      if (
        tablesDb &&
        params.assetPurpose === 'thumbnail' &&
        params.assignedProjectId
      ) {
        await tablesDb.updateRow({
          databaseId,
          tableId: CREATORFLOW_TABLES.PROJECTS,
          rowId: params.assignedProjectId,
          data: { thumbnail_file_id: uploadedFile.$id },
        });
      }

      return {
        ...createdAsset,
        category: validatedSig.category,
        originalFileName: validatedSig.sanitizedName,
        storageProvider: 'appwrite',
        updatedAt: nowIso,
        folderId: params.folderId ?? null,
        description: params.description,
        tags: params.tags,
        sha256Hash: params.sha256Hash,
        width: params.width,
        height: params.height,
        durationSec: params.durationSec,
        textExcerpt: params.textExcerpt,
      };
    } catch (err) {
      // Compensating cleanup to avoid orphaned binary files if DB metadata fails
      await storage.deleteFile({ bucketId, fileId: uploadedFile.$id }).catch(() => {});
      throw err;
    }
  }

  async function getOwnedFileViewUrl(fileId: string): Promise<string> {
    const user = await requireAuthenticatedUser(getAccount());
    await verifyFileOwnership(fileId, user.$id);
    return getStorage().getFileView({ bucketId, fileId });
  }

  async function getOwnedFileDownloadUrl(fileId: string): Promise<string> {
    const user = await requireAuthenticatedUser(getAccount());
    await verifyFileOwnership(fileId, user.$id);
    return getStorage().getFileDownload({ bucketId, fileId });
  }

  async function getOwnedFilePreviewUrl(
    fileId: string,
    width = 640,
    height = 360
  ): Promise<string> {
    const user = await requireAuthenticatedUser(getAccount());
    await verifyFileOwnership(fileId, user.$id);
    return getStorage().getFilePreview({ bucketId, fileId, width, height });
  }

  async function deleteOwnedAssetAndFile(asset: ExtendedMediaAsset): Promise<void> {
    const user = await requireAuthenticatedUser(getAccount());
    const storage = getStorage();

    if (asset.storageFileId) {
      await verifyFileOwnership(asset.storageFileId, user.$id);
      await storage.deleteFile({
        bucketId: asset.storageBucket || bucketId,
        fileId: asset.storageFileId,
      });
    }

    if (getTablesDb() && !asset.id.startsWith('media-')) {
      await dbService.deleteMediaAsset(asset.id);
    }
  }

  async function deleteOwnedStorageFilesByIds(
    fileIds: string[]
  ): Promise<{ deletedCount: number; warnings: string[] }> {
    const user = await requireAuthenticatedUser(getAccount());
    const storage = getStorage();
    let deletedCount = 0;
    const warnings: string[] = [];
    for (const fileId of Array.from(new Set(fileIds.filter(Boolean)))) {
      try {
        await verifyFileOwnership(fileId, user.$id);
        await storage.deleteFile({ bucketId, fileId });
        deletedCount += 1;
      } catch (err) {
        warnings.push(
          `File ${fileId}: ${err instanceof Error ? err.message : 'could not verify or delete'}`
        );
      }
    }
    return { deletedCount, warnings };
  }

  async function probeBucketAccess(sampleFileId?: string): Promise<{
    ok: boolean;
    detail: string;
    latencyMs: number;
  }> {
    const start = Date.now();
    const user = await requireAuthenticatedUser(getAccount());
    const storage = getStorage();
    if (!sampleFileId) {
      return {
        ok: true,
        detail: `Storage client ready for bucket "${bucketId}" (no cloud files uploaded yet to verify read roundtrip).`,
        latencyMs: Date.now() - start,
      };
    }
    try {
      const meta = await storage.getFile({ bucketId, fileId: sampleFileId });
      const expectedRead = Permission.read(Role.user(user.$id));
      const owned =
        Array.isArray(meta.$permissions) && meta.$permissions.includes(expectedRead);
      return {
        ok: true,
        detail: owned
          ? `Live storage read verified on bucket "${bucketId}" (private owner permissions confirmed).`
          : `Storage bucket "${bucketId}" responded (${meta.name}).`,
        latencyMs: Date.now() - start,
      };
    } catch (err) {
      return {
        ok: false,
        detail:
          err instanceof Error
            ? `Storage bucket probe failed: ${err.message}`
            : `Unable to reach bucket "${bucketId}".`,
        latencyMs: Date.now() - start,
      };
    }
  }

  return {
    uploadAssetFile,
    getOwnedFileViewUrl,
    getOwnedFileDownloadUrl,
    getOwnedFilePreviewUrl,
    deleteOwnedAssetAndFile,
    deleteOwnedStorageFilesByIds,
    probeBucketAccess,
  };
}

export const appwriteStorageService = createAppwriteStorageService();
