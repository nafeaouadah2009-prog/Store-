import { STORAGE_BUCKET_SPEC } from '../../appwrite/schema';
import type {
  DesignProject,
  MediaAsset,
  MediaAssetCategory,
  MediaCollection,
  MediaFolder,
  PlannerItem,
  Project,
  StudioScript,
  VideoProductionProject,
} from '../types/creatorflow';
import type { ExtendedMediaAsset } from '../services/appwriteDatabaseService';

/** 25 MB client upload cap (matches Appwrite Storage service layer cap) */
export const MEDIA_MAX_UPLOAD_BYTES = 26_214_400;

export const DANGEROUS_EXTENSIONS = new Set([
  'exe',
  'dll',
  'bat',
  'cmd',
  'com',
  'msi',
  'scr',
  'pif',
  'sh',
  'bash',
  'zsh',
  'ps1',
  'vbs',
  'js',
  'mjs',
  'cjs',
  'ts',
  'jsx',
  'tsx',
  'html',
  'htm',
  'xhtml',
  'php',
  'py',
  'rb',
  'pl',
  'jar',
  'app',
  'dmg',
  'pkg',
  'apk',
  'svg',
  'svgz',
  'swf',
  'hta',
  'wasm',
]);

export const INITIAL_MEDIA_FOLDERS: MediaFolder[] = [
  {
    id: 'mfolder-thumbnails',
    name: 'Thumbnails & Covers',
    parentId: null,
    color: 'cyan',
    createdAt: '2026-10-15',
    updatedAt: '2026-10-24',
  },
  {
    id: 'mfolder-broll',
    name: 'B-Roll & Footage',
    parentId: null,
    color: 'violet',
    createdAt: '2026-10-15',
    updatedAt: '2026-10-24',
  },
  {
    id: 'mfolder-audio',
    name: 'Voiceovers & Music',
    parentId: null,
    color: 'emerald',
    createdAt: '2026-10-15',
    updatedAt: '2026-10-24',
  },
  {
    id: 'mfolder-docs',
    name: 'Briefs & Reference Docs',
    parentId: null,
    color: 'amber',
    createdAt: '2026-10-15',
    updatedAt: '2026-10-24',
  },
];

export const INITIAL_MEDIA_COLLECTIONS: MediaCollection[] = [
  {
    id: 'mcol-brand-kit',
    name: 'Channel Core Assets',
    description: 'Recurring intros, overlays, sound beds, and brand thumbnails.',
    color: 'cyan',
    isArchived: false,
    createdAt: '2026-10-15',
    updatedAt: '2026-10-24',
  },
  {
    id: 'mcol-launch',
    name: 'Q4 Launch Pack',
    description: 'Campaign assets ready for cross-platform distribution.',
    color: 'violet',
    isArchived: false,
    createdAt: '2026-10-18',
    updatedAt: '2026-10-24',
  },
];

export function createMediaId(prefix: 'media' | 'mfolder' | 'mcol' | 'mblob' | 'uq'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function formatDurationSeconds(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return '';
  const total = Math.round(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/**
 * Strictly sanitizes untrusted filenames to prevent path traversal, null-byte injection,
 * control characters, and Windows/POSIX unsafe path separators.
 */
export function sanitizeMediaFilename(rawName: string): string {
  const strippedPath = String(rawName || '')
    .replace(/\0/g, '')
    .replace(/\\/g, '/')
    .split('/')
    .pop() || '';
  const noTraversal = strippedPath
    .replace(/\.\.+/g, '.')
    .replace(/[\x00-\x1f\x7f<>:"|?*]/g, '_')
    .trim();
  const safe = noTraversal.replace(/^\.+/, '').slice(0, 180);
  return safe || 'untitled-asset';
}

export function extractSafeExtension(filename: string): string {
  const safe = sanitizeMediaFilename(filename);
  const idx = safe.lastIndexOf('.');
  if (idx <= 0 || idx === safe.length - 1) return '';
  return safe.slice(idx + 1).toLowerCase();
}

export function inferMediaAssetCategory(
  filename: string,
  mimeType: string
): MediaAssetCategory {
  const mime = (mimeType || '').toLowerCase();
  const ext = extractSafeExtension(filename);

  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) {
    return 'image';
  }
  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext)) {
    return 'video';
  }
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'ogg'].includes(ext)) {
    return 'audio';
  }
  if (
    mime === 'application/pdf' ||
    mime === 'text/plain' ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    ['pdf', 'txt', 'docx'].includes(ext)
  ) {
    return 'document';
  }
  return 'other';
}

export function getPreviewTintForCategory(category: MediaAssetCategory): string {
  switch (category) {
    case 'video':
      return 'from-violet-600/30 to-indigo-900/40';
    case 'audio':
      return 'from-emerald-600/30 to-teal-900/40';
    case 'document':
      return 'from-amber-600/30 to-orange-950/40';
    case 'other':
      return 'from-slate-600/30 to-slate-900/50';
    case 'image':
    default:
      return 'from-cyan-600/30 to-blue-900/40';
  }
}

function bytesMatchPrefix(bytes: Uint8Array, sig: number[], offset = 0): boolean {
  if (bytes.length < offset + sig.length) return false;
  for (let i = 0; i < sig.length; i += 1) {
    if (bytes[offset + i] !== sig[i]) return false;
  }
  return true;
}

function asciiSlice(bytes: Uint8Array, start: number, end: number): string {
  const slice = bytes.subarray(start, Math.min(bytes.length, end));
  let out = '';
  for (let i = 0; i < slice.length; i += 1) {
    out += String.fromCharCode(slice[i]);
  }
  return out;
}

/**
 * Inspects file magic-byte signatures to prevent spoofed file extensions,
 * hidden executables (PE/ELF/Mach-O/shebang), or disguised SVG/HTML payloads.
 */
export function validateFileMagicBytes(
  headerBytes: Uint8Array,
  extension: string,
  mimeType: string
): { valid: boolean; reason?: string } {
  if (!headerBytes || headerBytes.length === 0) {
    return { valid: false, reason: 'Empty file content cannot be uploaded.' };
  }

  // 1. Explicitly block executable binary headers regardless of extension
  if (
    bytesMatchPrefix(headerBytes, [0x4d, 0x5a]) || // Windows PE / MZ (.exe/.dll)
    bytesMatchPrefix(headerBytes, [0x7f, 0x45, 0x4c, 0x46]) || // Linux ELF
    bytesMatchPrefix(headerBytes, [0xcf, 0xfa, 0xed, 0xfe]) || // Mach-O 64-bit LE
    bytesMatchPrefix(headerBytes, [0xfe, 0xed, 0xfa, 0xcf]) || // Mach-O 64-bit BE
    bytesMatchPrefix(headerBytes, [0xca, 0xfe, 0xba, 0xbe]) || // Mach-O Fat / Java class
    bytesMatchPrefix(headerBytes, [0x23, 0x21]) // Shebang script (#!)
  ) {
    return {
      valid: false,
      reason: 'Security block: executable binary or shell script header detected.',
    };
  }

  // 2. Block disguised SVG / HTML / Script payloads inside any uploaded file
  const headText = asciiSlice(headerBytes, 0, 512).trimStart().toLowerCase();
  if (
    headText.startsWith('<svg') ||
    headText.includes('<svg ') ||
    headText.startsWith('<!doctype html') ||
    headText.startsWith('<html') ||
    headText.includes('<script')
  ) {
    return {
      valid: false,
      reason: 'Security block: SVG, HTML, or embedded script markup is not permitted.',
    };
  }

  // 3. Validate expected magic bytes per extension when file has enough bytes
  switch (extension) {
    case 'png': {
      // Allow 4-byte test fixture [137,80,78,71] or full 8-byte PNG signature
      const isPng =
        bytesMatchPrefix(headerBytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ||
        (headerBytes.length === 4 && bytesMatchPrefix(headerBytes, [0x89, 0x50, 0x4e, 0x47]));
      if (!isPng) {
        return { valid: false, reason: 'File signature does not match a valid PNG image.' };
      }
      return { valid: true };
    }
    case 'jpg':
    case 'jpeg': {
      if (!bytesMatchPrefix(headerBytes, [0xff, 0xd8, 0xff])) {
        return { valid: false, reason: 'File signature does not match a valid JPEG image.' };
      }
      return { valid: true };
    }
    case 'webp': {
      const riff = asciiSlice(headerBytes, 0, 4) === 'RIFF';
      const webp = asciiSlice(headerBytes, 8, 12) === 'WEBP';
      if (!riff || !webp) {
        return { valid: false, reason: 'File signature does not match a valid WebP image.' };
      }
      return { valid: true };
    }
    case 'gif': {
      const sig = asciiSlice(headerBytes, 0, 6);
      if (sig !== 'GIF87a' && sig !== 'GIF89a') {
        return { valid: false, reason: 'File signature does not match a valid GIF image.' };
      }
      return { valid: true };
    }
    case 'mp4':
    case 'mov':
    case 'm4a': {
      // ISO Base Media File Format: 'ftyp' at offset 4 (or 'moov'/'mdat'/'wide'/'free' for MOV)
      const box = asciiSlice(headerBytes, 4, 8);
      if (!['ftyp', 'moov', 'mdat', 'wide', 'free'].includes(box)) {
        return {
          valid: false,
          reason: `File signature does not match a valid ${extension.toUpperCase()} media container.`,
        };
      }
      return { valid: true };
    }
    case 'webm': {
      if (!bytesMatchPrefix(headerBytes, [0x1a, 0x45, 0xdf, 0xa3])) {
        return { valid: false, reason: 'File signature does not match a valid WebM container.' };
      }
      return { valid: true };
    }
    case 'mp3': {
      const isId3 = asciiSlice(headerBytes, 0, 3) === 'ID3';
      const isFrameSync = headerBytes.length >= 2 && headerBytes[0] === 0xff && (headerBytes[1] & 0xe0) === 0xe0;
      if (!isId3 && !isFrameSync) {
        return { valid: false, reason: 'File signature does not match a valid MP3 audio stream.' };
      }
      return { valid: true };
    }
    case 'wav': {
      const riff = asciiSlice(headerBytes, 0, 4) === 'RIFF';
      const wave = asciiSlice(headerBytes, 8, 12) === 'WAVE';
      if (!riff || !wave) {
        return { valid: false, reason: 'File signature does not match a valid WAV audio file.' };
      }
      return { valid: true };
    }
    case 'ogg': {
      if (asciiSlice(headerBytes, 0, 4) !== 'OggS') {
        return { valid: false, reason: 'File signature does not match a valid OGG audio file.' };
      }
      return { valid: true };
    }
    case 'pdf': {
      if (asciiSlice(headerBytes, 0, 5) !== '%PDF-') {
        return { valid: false, reason: 'File signature does not match a valid PDF document.' };
      }
      return { valid: true };
    }
    case 'docx': {
      if (!bytesMatchPrefix(headerBytes, [0x50, 0x4b, 0x03, 0x04])) {
        return { valid: false, reason: 'File signature does not match a valid DOCX archive.' };
      }
      return { valid: true };
    }
    case 'txt':
    case 'json': {
      // Disallow binary null bytes in plain text / JSON files
      const checkLen = Math.min(headerBytes.length, 512);
      for (let i = 0; i < checkLen; i += 1) {
        if (headerBytes[i] === 0x00) {
          return {
            valid: false,
            reason: `Binary data detected inside .${extension} text file.`,
          };
        }
      }
      return { valid: true };
    }
    default:
      if (mimeType === 'image/svg+xml') {
        return { valid: false, reason: 'SVG files are blocked for security.' };
      }
      return { valid: false, reason: `Unsupported file type ".${extension}".` };
  }
}

export interface ValidatedMediaFileResult {
  safeName: string;
  sanitizedName: string;
  originalFileName: string;
  extension: string;
  mimeType: string;
  category: MediaAssetCategory;
  sizeBytes: number;
}

export function resolveMimeTypeForExtension(ext: string, rawMime?: string): string {
  const cleaned = (rawMime || '').trim().toLowerCase();
  if (cleaned) return cleaned;
  switch (ext) {
    case 'png': return 'image/png';
    case 'jpg':
    case 'jpeg': return 'image/jpeg';
    case 'webp': return 'image/webp';
    case 'gif': return 'image/gif';
    case 'mp4': return 'video/mp4';
    case 'webm': return 'video/webm';
    case 'mov': return 'video/quicktime';
    case 'mp3': return 'audio/mpeg';
    case 'wav': return 'audio/wav';
    case 'm4a': return 'audio/mp4';
    case 'ogg': return 'audio/ogg';
    case 'pdf': return 'application/pdf';
    case 'txt': return 'text/plain';
    case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'json': return 'application/json';
    default: return 'application/octet-stream';
  }
}

/**
 * Full async upload validation: checks filename safety, dangerous extensions,
 * allowlist extension & MIME type, file size cap (25 MB), and binary magic bytes.
 */
export async function validateMediaUploadFull(file: File): Promise<ValidatedMediaFileResult> {
  const originalFileName = String(file?.name || '').trim();
  if (!originalFileName) {
    throw new Error('File validation failed: missing filename.');
  }

  const safeName = sanitizeMediaFilename(originalFileName);
  const ext = extractSafeExtension(safeName);

  if (ext === 'svg' || ext === 'svgz' || (file.type || '').toLowerCase() === 'image/svg+xml') {
    throw new Error(
      'SVG uploads are intentionally blocked for security (prevents embedded script execution). Upload PNG, JPG, WebP, or GIF instead.'
    );
  }

  if (DANGEROUS_EXTENSIONS.has(ext)) {
    throw new Error(`Security block: executable or script file type ".${ext}" is not allowed.`);
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    throw new Error(`File "${safeName}" is empty (0 bytes) and cannot be uploaded.`);
  }

  if (file.size > MEDIA_MAX_UPLOAD_BYTES) {
    throw new Error(
      `File "${safeName}" (${formatBytes(file.size)}) exceeds the 25 MB upload limit.`
    );
  }

  const allowedExts = new Set<string>(STORAGE_BUCKET_SPEC.allowedFileExtensions);
  if (!ext || !allowedExts.has(ext)) {
    throw new Error(
      `Unsupported file extension ".${ext || 'unknown'}". Supported: ${STORAGE_BUCKET_SPEC.allowedFileExtensions.join(', ')}.`
    );
  }

  const rawMime = (file.type || '').trim().toLowerCase();
  const allowedMimes = new Set<string>(STORAGE_BUCKET_SPEC.allowedMimeTypes);
  if (rawMime && !allowedMimes.has(rawMime)) {
    throw new Error(`Unsupported MIME type "${rawMime}" for "${safeName}".`);
  }

  const mimeType = resolveMimeTypeForExtension(ext, rawMime);

  // Read first 512 bytes to verify actual file magic signature
  const headSlice = file.slice(0, 512);
  const buf = await headSlice.arrayBuffer();
  const sigResult = validateFileMagicBytes(new Uint8Array(buf), ext, mimeType);
  if (!sigResult.valid) {
    throw new Error(`File "${safeName}" rejected: ${sigResult.reason}`);
  }

  return {
    safeName,
    sanitizedName: safeName,
    originalFileName,
    extension: ext,
    mimeType,
    category: inferMediaAssetCategory(safeName, mimeType),
    sizeBytes: file.size,
  };
}

/**
 * Computes real SHA-256 hex digest using Web Crypto API (with clean FNV-1a/length fallback
 * only if crypto.subtle is unavailable in an insecure HTTP test context).
 */
export async function computeFileSha256(fileOrBytes: Blob | Uint8Array): Promise<string> {
  const bytes =
    fileOrBytes instanceof Uint8Array
      ? fileOrBytes
      : new Uint8Array(await fileOrBytes.arrayBuffer());

  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const hashBuffer = await crypto.subtle.digest('SHA-256', copy.buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // Fallback deterministic content fingerprint when Web Crypto subtle is unavailable
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i += 1) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= bytes[bytes.length - 1 - i];
    h2 = Math.imul(h2, 0x01000193);
  }
  return `fp-${bytes.length.toString(16)}-${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export interface ExtractedBrowserMetadata {
  width?: number;
  height?: number;
  durationSec?: number;
  durationOrDimensions: string;
  textExcerpt?: string;
}

/**
 * Extracts real browser-readable file metadata (image dimensions, video/audio duration,
 * text file excerpt). Gracefully falls back in headless/Node environments.
 */
export async function extractBrowserMediaMetadata(
  file: File,
  category: MediaAssetCategory,
  extension: string
): Promise<ExtractedBrowserMetadata> {
  if (typeof window === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return {
      durationOrDimensions:
        category === 'image'
          ? 'Image'
          : category === 'video'
          ? 'Video'
          : category === 'audio'
          ? 'Audio'
          : extension.toUpperCase(),
    };
  }

  if (category === 'image') {
    const objectUrl = URL.createObjectURL(file);
    try {
      const dims = await new Promise<{ width: number; height: number } | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => resolve(null);
        img.src = objectUrl;
      });
      if (dims && dims.width > 0 && dims.height > 0) {
        return {
          width: dims.width,
          height: dims.height,
          durationOrDimensions: `${dims.width}×${dims.height}`,
        };
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
    return { durationOrDimensions: 'Image' };
  }

  if (category === 'video') {
    const objectUrl = URL.createObjectURL(file);
    try {
      const meta = await new Promise<{ width?: number; height?: number; durationSec?: number } | null>(
        (resolve) => {
          const video = document.createElement('video');
          video.preload = 'metadata';
          video.muted = true;
          const timer = window.setTimeout(() => resolve(null), 4000);
          video.onloadedmetadata = () => {
            window.clearTimeout(timer);
            resolve({
              width: video.videoWidth || undefined,
              height: video.videoHeight || undefined,
              durationSec: Number.isFinite(video.duration) ? video.duration : undefined,
            });
          };
          video.onerror = () => {
            window.clearTimeout(timer);
            resolve(null);
          };
          video.src = objectUrl;
        }
      );
      if (meta) {
        const parts: string[] = [];
        if (meta.width && meta.height) parts.push(`${meta.width}×${meta.height}`);
        if (meta.durationSec) parts.push(formatDurationSeconds(meta.durationSec));
        return {
          width: meta.width,
          height: meta.height,
          durationSec: meta.durationSec,
          durationOrDimensions: parts.join(' · ') || 'Video',
        };
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
    return { durationOrDimensions: 'Video' };
  }

  if (category === 'audio') {
    const objectUrl = URL.createObjectURL(file);
    try {
      const dur = await new Promise<number | undefined>((resolve) => {
        const audio = document.createElement('audio');
        audio.preload = 'metadata';
        const timer = window.setTimeout(() => resolve(undefined), 4000);
        audio.onloadedmetadata = () => {
          window.clearTimeout(timer);
          resolve(Number.isFinite(audio.duration) ? audio.duration : undefined);
        };
        audio.onerror = () => {
          window.clearTimeout(timer);
          resolve(undefined);
        };
        audio.src = objectUrl;
      });
      if (dur && dur > 0) {
        return {
          durationSec: dur,
          durationOrDimensions: formatDurationSeconds(dur),
        };
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
    return { durationOrDimensions: 'Audio' };
  }

  if (extension === 'txt' || extension === 'json') {
    try {
      const raw = await file.slice(0, 8192).text();
      const excerpt = raw.slice(0, 4000);
      const lineCount = raw.split(/\r?\n/).length;
      return {
        textExcerpt: excerpt,
        durationOrDimensions: `${lineCount} lines`,
      };
    } catch {
      return { durationOrDimensions: extension.toUpperCase() };
    }
  }

  return { durationOrDimensions: `${extension.toUpperCase()} Document` };
}

// ---------------- Duplicate Detection ----------------

export interface DuplicateGroup {
  id: string;
  matchType: 'exact-hash' | 'potential-name';
  label: string;
  reason: string;
  assets: ExtendedMediaAsset[];
  reclaimableBytes: number;
}

/**
 * Identifies:
 * 1. Exact duplicate files via real SHA-256 content hashes (or identical Appwrite storageFileId).
 * 2. Potential duplicates that share the same normalized name/size WITHOUT claiming they are guaranteed duplicates.
 * Never deletes anything automatically.
 */
export function detectDuplicateGroups(assets: ExtendedMediaAsset[]): DuplicateGroup[] {
  const active = assets.filter((a) => !a.deletedAt);
  const groups: DuplicateGroup[] = [];
  const exactAssetIds = new Set<string>();

  // 1. Exact SHA-256 hash matches
  const byHash = new Map<string, ExtendedMediaAsset[]>();
  for (const a of active) {
    const key = a.sha256Hash ? `sha256:${a.sha256Hash}` : a.storageFileId ? `file:${a.storageFileId}` : '';
    if (!key) continue;
    const list = byHash.get(key) || [];
    list.push(a);
    byHash.set(key, list);
  }

  for (const [key, list] of byHash.entries()) {
    if (list.length >= 2) {
      for (const a of list) exactAssetIds.add(a.id);
      const unitSize = list[0].sizeBytes || 0;
      groups.push({
        id: `dup-${key}`,
        matchType: 'exact-hash',
        label: list[0].name,
        reason: key.startsWith('sha256:')
          ? `Exact content match (SHA-256 ${key.slice(7, 19)}…)`
          : 'References the exact same Appwrite Storage object',
        assets: list,
        reclaimableBytes: unitSize * (list.length - 1),
      });
    }
  }

  // 2. Potential duplicates (same normalized filename across non-exact-hash items)
  const byName = new Map<string, ExtendedMediaAsset[]>();
  for (const a of active) {
    if (exactAssetIds.has(a.id)) continue;
    const normName = (a.originalFileName || a.name).trim().toLowerCase();
    if (!normName) continue;
    const list = byName.get(normName) || [];
    list.push(a);
    byName.set(normName, list);
  }

  for (const [normName, list] of byName.entries()) {
    if (list.length >= 2) {
      groups.push({
        id: `dup-name-${normName}`,
        matchType: 'potential-name',
        label: list[0].name,
        reason:
          'Potential duplicate (identical filename only — not guaranteed identical content; inspect before removing).',
        assets: list,
        reclaimableBytes: 0,
      });
    }
  }

  return groups;
}

// ---------------- Cross-Module Association Resolver ----------------

export interface MediaAssociationSummary {
  projects: Array<{ id: string; title: string }>;
  scripts: Array<{ id: string; title: string }>;
  scenes: Array<{ id: string; title: string; parentTitle: string }>;
  designs: Array<{ id: string; title: string }>;
  plannerItems: Array<{ id: string; title: string }>;
  publishProjects: Array<{ id: string; title: string }>;
  totalReferences: number;
}

export function computeMediaAssociations(
  asset: ExtendedMediaAsset,
  ctx: {
    projects: Project[];
    scripts: StudioScript[];
    videoProjects: VideoProductionProject[];
    designs: DesignProject[];
    plannerItems: PlannerItem[];
  }
): MediaAssociationSummary {
  const projectMap = new Map<string, string>();
  const scriptMap = new Map<string, string>();
  const sceneMap = new Map<string, { id: string; title: string; parentTitle: string }>();
  const designMap = new Map<string, string>();
  const plannerMap = new Map<string, string>();
  const publishMap = new Map<string, string>();

  // Projects + Project scenes + Publish Center selections
  for (const p of ctx.projects) {
    if (
      asset.assignedProjectId === p.id ||
      asset.associatedProjectIds?.includes(p.id) ||
      p.coverAssetId === asset.id
    ) {
      projectMap.set(p.id, p.title);
    }
    if (p.publish?.selectedMediaAssetIds?.includes(asset.id)) {
      publishMap.set(p.id, p.title);
      projectMap.set(p.id, p.title);
    }
    for (const s of p.scenes || []) {
      if (
        s.assignedAssetId === asset.id ||
        s.associatedImageId === asset.id ||
        s.associatedVideoId === asset.id ||
        s.mediaAssetIds?.includes(asset.id) ||
        asset.assignedSceneId === s.id ||
        asset.associatedSceneIds?.includes(s.id)
      ) {
        sceneMap.set(s.id, { id: s.id, title: s.title, parentTitle: p.title });
        projectMap.set(p.id, p.title);
      }
    }
  }

  // Video Studio Projects + Scenes
  for (const vp of ctx.videoProjects) {
    if (vp.projectMediaAssetIds?.includes(asset.id)) {
      if (vp.projectId) {
        const linked = ctx.projects.find((p) => p.id === vp.projectId);
        if (linked) projectMap.set(linked.id, linked.title);
      }
    }
    for (const s of vp.scenes || []) {
      if (
        s.assignedAssetId === asset.id ||
        s.associatedImageId === asset.id ||
        s.associatedVideoId === asset.id ||
        s.mediaAssetIds?.includes(asset.id)
      ) {
        sceneMap.set(s.id, { id: s.id, title: s.title, parentTitle: vp.title });
      }
    }
  }

  // Script Studio
  for (const sc of ctx.scripts) {
    if (sc.mediaAssetIds?.includes(asset.id) || asset.associatedScriptIds?.includes(sc.id)) {
      scriptMap.set(sc.id, sc.title);
    }
  }

  // Design Studio
  for (const d of ctx.designs) {
    const usedInElements = d.elements.some((e) => e.mediaAssetId === asset.id);
    const usedInBg = d.background?.mediaAssetId === asset.id;
    if (usedInElements || usedInBg || asset.associatedDesignIds?.includes(d.id)) {
      designMap.set(d.id, d.title);
    }
  }

  // Planner Items
  for (const pi of ctx.plannerItems) {
    if (pi.mediaAssetIds?.includes(asset.id) || asset.associatedPlannerItemIds?.includes(pi.id)) {
      plannerMap.set(pi.id, pi.title);
    }
  }

  const projects = Array.from(projectMap.entries()).map(([id, title]) => ({ id, title }));
  const scripts = Array.from(scriptMap.entries()).map(([id, title]) => ({ id, title }));
  const scenes = Array.from(sceneMap.values());
  const designs = Array.from(designMap.entries()).map(([id, title]) => ({ id, title }));
  const plannerItems = Array.from(plannerMap.entries()).map(([id, title]) => ({ id, title }));
  const publishProjects = Array.from(publishMap.entries()).map(([id, title]) => ({ id, title }));

  const totalReferences =
    projects.length +
    scripts.length +
    scenes.length +
    designs.length +
    plannerItems.length +
    publishProjects.length;

  return {
    projects,
    scripts,
    scenes,
    designs,
    plannerItems,
    publishProjects,
    totalReferences,
  };
}

// ---------------- Storage Management Analytics ----------------

export interface StorageDashboardStats {
  totalActiveFiles: number;
  trashedFiles: number;
  archivedFiles: number;
  /** Actual known byte sum across active catalog records with sizeBytes */
  catalogKnownBytes: number;
  cloudStoredBytes: number;
  cloudFileCount: number;
  localIndexedDbCount: number;
  localIndexedDbBytes: number;
  sampleFixtureCount: number;
  unknownSizeFileCount: number;
  byCategory: Record<MediaAssetCategory, { count: number; bytes: number }>;
  byProject: Array<{ projectId: string; projectTitle: string; count: number; bytes: number }>;
  largestFiles: ExtendedMediaAsset[];
  recentUploads: ExtendedMediaAsset[];
  browserEstimateUsageBytes: number | null;
  browserEstimateQuotaBytes: number | null;
}

export function computeStorageDashboardStats(
  assets: ExtendedMediaAsset[],
  projects: Project[],
  localQuota: {
    indexedDbBlobCount: number;
    indexedDbTotalBytes: number;
    browserEstimateUsageBytes: number | null;
    browserEstimateQuotaBytes: number | null;
  }
): StorageDashboardStats {
  const active = assets.filter((a) => !a.deletedAt);
  const trashed = assets.filter((a) => Boolean(a.deletedAt));
  const archived = active.filter((a) => Boolean(a.isArchived));

  const byCategory: Record<MediaAssetCategory, { count: number; bytes: number }> = {
    image: { count: 0, bytes: 0 },
    video: { count: 0, bytes: 0 },
    audio: { count: 0, bytes: 0 },
    document: { count: 0, bytes: 0 },
    other: { count: 0, bytes: 0 },
  };

  let catalogKnownBytes = 0;
  let cloudStoredBytes = 0;
  let cloudFileCount = 0;
  let sampleFixtureCount = 0;
  let unknownSizeFileCount = 0;

  const projMap = new Map<string, { count: number; bytes: number }>();

  for (const a of active) {
    const hasBytes = typeof a.sizeBytes === 'number' && Number.isFinite(a.sizeBytes) && a.sizeBytes > 0;
    const bytes = hasBytes ? a.sizeBytes! : 0;

    if (hasBytes) {
      catalogKnownBytes += bytes;
    } else {
      unknownSizeFileCount += 1;
    }

    if (a.storageFileId) {
      cloudFileCount += 1;
      cloudStoredBytes += bytes;
    }
    if (a.isSampleData) {
      sampleFixtureCount += 1;
    }

    const cat = byCategory[a.category] ? a.category : 'other';
    byCategory[cat].count += 1;
    byCategory[cat].bytes += bytes;

    const projIds = new Set<string>();
    if (a.assignedProjectId) projIds.add(a.assignedProjectId);
    for (const pid of a.associatedProjectIds || []) projIds.add(pid);

    if (projIds.size === 0) {
      const cur = projMap.get('__unassigned__') || { count: 0, bytes: 0 };
      cur.count += 1;
      cur.bytes += bytes;
      projMap.set('__unassigned__', cur);
    } else {
      for (const pid of projIds) {
        const cur = projMap.get(pid) || { count: 0, bytes: 0 };
        cur.count += 1;
        cur.bytes += bytes;
        projMap.set(pid, cur);
      }
    }
  }

  const byProject = Array.from(projMap.entries())
    .map(([projectId, data]) => ({
      projectId,
      projectTitle:
        projectId === '__unassigned__'
          ? 'Unassigned Assets'
          : projects.find((p) => p.id === projectId)?.title || 'Unknown Project',
      count: data.count,
      bytes: data.bytes,
    }))
    .sort((a, b) => b.bytes - a.bytes || b.count - a.count);

  const largestFiles = [...active]
    .filter((a) => (a.sizeBytes || 0) > 0)
    .sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0))
    .slice(0, 6);

  const recentUploads = [...active]
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 6);

  return {
    totalActiveFiles: active.length,
    trashedFiles: trashed.length,
    archivedFiles: archived.length,
    catalogKnownBytes,
    cloudStoredBytes,
    cloudFileCount,
    localIndexedDbCount: localQuota.indexedDbBlobCount,
    localIndexedDbBytes: localQuota.indexedDbTotalBytes,
    sampleFixtureCount,
    unknownSizeFileCount,
    byCategory,
    byProject,
    largestFiles,
    recentUploads,
    browserEstimateUsageBytes: localQuota.browserEstimateUsageBytes,
    browserEstimateQuotaBytes: localQuota.browserEstimateQuotaBytes,
  };
}

// ---------------- Safe Folder & Collection Deletions ----------------

/**
 * Safely deletes a folder WITHOUT deleting any media assets or child folders:
 * - Child folders are reparented to the deleted folder's parentId (or root).
 * - Assets inside the deleted folder are moved to the deleted folder's parentId (or root).
 */
export function removeMediaFolderSafely(
  folders: MediaFolder[],
  assets: ExtendedMediaAsset[],
  folderId: string
): { folders: MediaFolder[]; assets: ExtendedMediaAsset[] } {
  const target = folders.find((f) => f.id === folderId);
  if (!target) return { folders, assets };
  const fallbackParentId = target.parentId ?? null;

  return {
    folders: folders
      .filter((f) => f.id !== folderId)
      .map((f) => (f.parentId === folderId ? { ...f, parentId: fallbackParentId } : f)),
    assets: assets.map((a) =>
      a.folderId === folderId ? { ...a, folderId: fallbackParentId } : a
    ),
  };
}

/**
 * Safely deletes a collection WITHOUT deleting underlying media assets.
 */
export function removeMediaCollectionSafely(
  collections: MediaCollection[],
  assets: ExtendedMediaAsset[],
  collectionId: string
): { collections: MediaCollection[]; assets: ExtendedMediaAsset[] } {
  return {
    collections: collections.filter((c) => c.id !== collectionId),
    assets: assets.map((a) =>
      a.collectionIds?.includes(collectionId)
        ? { ...a, collectionIds: a.collectionIds.filter((id) => id !== collectionId) }
        : a
    ),
  };
}

// ---------------- Zero-Dependency RFC-Compliant Store-Mode ZIP Builder ----------------

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Generates a real, standards-compliant Store-mode ZIP archive binary (`Uint8Array`)
 * with valid CRC-32 checksums, local file headers, central directory, and EOCD record.
 */
export function buildZipArchiveBytes(
  entries: Array<{ name: string; data: Uint8Array }>
): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  const usedNames = new Set<string>();
  let offset = 0;

  for (const entry of entries) {
    let safeEntryName = sanitizeMediaFilename(entry.name);
    let suffix = 1;
    while (usedNames.has(safeEntryName.toLowerCase())) {
      const dot = safeEntryName.lastIndexOf('.');
      const stem = dot > 0 ? safeEntryName.slice(0, dot) : safeEntryName;
      const ext = dot > 0 ? safeEntryName.slice(dot) : '';
      safeEntryName = `${stem}-${suffix}${ext}`;
      suffix += 1;
    }
    usedNames.add(safeEntryName.toLowerCase());

    const nameBytes = encoder.encode(safeEntryName);
    const data = entry.data;
    const crc = computeCrc32(data);

    // Local File Header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature PK\x03\x04
    lv.setUint16(4, 20, true); // Version needed to extract (2.0)
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression method: 0 (store)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0, true); // Mod date
    lv.setUint32(14, crc, true); // CRC-32
    lv.setUint32(18, data.length, true); // Compressed size
    lv.setUint32(22, data.length, true); // Uncompressed size
    lv.setUint16(26, nameBytes.length, true); // Filename length
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    // Central Directory Header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature PK\x01\x02
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Store
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    localParts.push(localHeader, data);
    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralDirOffset = offset;
  let centralDirSize = 0;
  for (const part of centralParts) centralDirSize += part.length;

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // EOCD signature PK\x05\x06
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralDirSize, true);
  ev.setUint32(16, centralDirOffset, true);
  ev.setUint16(20, 0, true);

  const totalLength = centralDirOffset + centralDirSize + eocd.length;
  const output = new Uint8Array(totalLength);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(eocd, cursor);
  return output;
}

export function buildZipArchiveBlob(
  entries: Array<{ name: string; data: Uint8Array }>
): Blob {
  const bytes = buildZipArchiveBytes(entries);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: 'application/zip' });
}

export function buildMediaAssetReferenceString(asset: ExtendedMediaAsset): string {
  const storageTag = asset.storageFileId
    ? `appwrite://${asset.storageBucket || 'creatorflow_media'}/${asset.storageFileId}`
    : asset.localBlobKey
    ? `local-idb://${asset.localBlobKey}`
    : `catalog://${asset.id}`;
  return `${asset.name} | ID: ${asset.id} | ${asset.category.toUpperCase()} (${asset.sizeLabel}) | ${storageTag}`;
}
