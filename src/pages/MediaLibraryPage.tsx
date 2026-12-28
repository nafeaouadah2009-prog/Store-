import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  CheckSquare,
  Clock,
  Cloud,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Film,
  Filter,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Heart,
  History,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  Music,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Tag,
  Trash2,
  Unlink,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type {
  ContentLanguage,
  DesignProject,
  MediaAsset,
  MediaAssetCategory,
  MediaCollection,
  MediaFolder,
  PageId,
  PlannerItem,
  Project,
  StudioScript,
  VideoProductionProject,
  ViewStateMode,
} from '../types/creatorflow';
import type { AppwriteAuthUser } from '../lib/appwriteClient';
import type { ExtendedMediaAsset } from '../services/appwriteDatabaseService';
import type { UploadProgressInfo } from '../services/appwriteStorageService';
import {
  getLocalMediaBlob,
  saveLocalMediaBlob,
} from '../services/localMediaBlobStore';
import {
  buildZipArchiveBlob,
  computeFileSha256,
  computeMediaAssociations,
  createMediaId,
  detectDuplicateGroups,
  extractBrowserMediaMetadata,
  formatBytes,
  getPreviewTintForCategory,
  validateMediaUploadFull,
} from '../utils/mediaLibraryUtils';
import {
  DemoDataBanner,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '../components/ui/StateViews';
import { STUDIO_TOKENS } from '../styles/designTokens';
import {
  MediaUploadQueue,
  type MediaUploadQueueItem,
} from '../components/media-library/MediaUploadQueue';
import { MediaInspectorPanel } from '../components/media-library/MediaInspectorPanel';
import { MediaStorageAndDuplicatesModal } from '../components/media-library/MediaStorageAndDuplicatesModal';
import { MediaAiAssistantModal } from '../components/media-library/MediaAiAssistantModal';

export type MediaLibrarySectionId =
  | 'all'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'other'
  | 'recent-uploads'
  | 'recently-used'
  | 'favorites'
  | 'shared-projects'
  | 'unused'
  | 'archived'
  | 'trash';

type SortOption =
  | 'date-desc'
  | 'date-asc'
  | 'modified-desc'
  | 'name-asc'
  | 'name-desc'
  | 'size-desc'
  | 'size-asc'
  | 'type-asc'
  | 'last-used-desc';

export interface CloudUploadExtraMetadata {
  folderId?: string | null;
  sha256Hash?: string;
  width?: number;
  height?: number;
  durationSec?: number;
  durationOrDimensions?: string;
  textExcerpt?: string;
  onProgress?: (progress: UploadProgressInfo) => void;
  signal?: AbortSignal;
}

interface MediaLibraryPageProps {
  assets: ExtendedMediaAsset[];
  folders: MediaFolder[];
  collections: MediaCollection[];
  projects: Project[];
  scripts: StudioScript[];
  videoProjects: VideoProductionProject[];
  designs: DesignProject[];
  plannerItems: PlannerItem[];
  activeProjectId: string;
  language: ContentLanguage;
  onAddAsset: (asset: Omit<MediaAsset, 'id' | 'createdAt' | 'isSampleData'>) => string | void;
  onUpdateAsset: (assetId: string, patch: Partial<ExtendedMediaAsset>) => void;
  onBulkUpdateAssets: (assetIds: string[], patch: Partial<ExtendedMediaAsset>) => void;
  onAssignAssetToProject: (assetId: string, projectId: string, sceneId?: string) => void;
  onTrashAssets: (assetIds: string[]) => void;
  onRestoreAssets: (assetIds: string[]) => void;
  onPermanentlyDeleteAsset: (asset: ExtendedMediaAsset) => Promise<void>;
  onCreateFolder: (name: string, parentId?: string | null) => MediaFolder;
  onRenameFolder: (folderId: string, name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onCreateCollection: (name: string, description?: string) => MediaCollection;
  onUpdateCollection: (collectionId: string, patch: Partial<MediaCollection>) => void;
  onDeleteCollection: (collectionId: string) => void;
  onNavigate: (page: PageId) => void;
  viewState: ViewStateMode;
  onResetViewState: () => void;
  authUser?: AppwriteAuthUser | null;
  onUploadCloudAsset?: (
    file: File,
    assignedProjectId?: string,
    extra?: CloudUploadExtraMetadata
  ) => Promise<ExtendedMediaAsset | null>;
  onUploadLocalAssetToCloud?: (asset: ExtendedMediaAsset) => Promise<ExtendedMediaAsset | null>;
  onGetCloudViewUrl?: (fileId: string) => Promise<string | null>;
  onGetCloudDownloadUrl?: (fileId: string) => Promise<string | null>;
}

const SECTION_ITEMS: Array<{
  id: MediaLibrarySectionId;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'all', label: 'All Files', icon: Layers },
  { id: 'image', label: 'Images', icon: ImageIcon },
  { id: 'video', label: 'Videos', icon: Film },
  { id: 'audio', label: 'Audio', icon: Music },
  { id: 'document', label: 'Documents', icon: FileText },
  { id: 'other', label: 'Other Files', icon: FileCode2 },
  { id: 'recent-uploads', label: 'Recent Uploads', icon: Clock },
  { id: 'recently-used', label: 'Recently Used', icon: History },
  { id: 'favorites', label: 'Favorites', icon: Heart },
  { id: 'shared-projects', label: 'Shared Project Assets', icon: Link2 },
  { id: 'unused', label: 'Unused Assets', icon: Unlink },
  { id: 'archived', label: 'Archived', icon: Archive },
  { id: 'trash', label: 'Trash', icon: Trash2 },
];

function CategoryIcon({
  category,
  className = 'w-5 h-5',
  onDarkStage = false,
}: {
  category: MediaAssetCategory;
  className?: string;
  onDarkStage?: boolean;
}) {
  if (onDarkStage) {
    if (category === 'video') return <Film className={`${className} text-violet-300`} />;
    if (category === 'audio') return <Music className={`${className} text-emerald-300`} />;
    if (category === 'document') return <FileText className={`${className} text-amber-300`} />;
    if (category === 'other') return <FileCode2 className={`${className} text-slate-200`} />;
    return <ImageIcon className={`${className} text-cyan-300`} />;
  }
  if (category === 'video') {
    return <Film className={`${className} text-violet-600 dark:text-violet-300`} />;
  }
  if (category === 'audio') {
    return <Music className={`${className} text-emerald-600 dark:text-emerald-300`} />;
  }
  if (category === 'document') {
    return <FileText className={`${className} text-amber-600 dark:text-amber-300`} />;
  }
  if (category === 'other') {
    return <FileCode2 className={`${className} text-[var(--cf-text-secondary)]`} />;
  }
  return <ImageIcon className={`${className} text-cyan-600 dark:text-cyan-300`} />;
}

export const MediaLibraryPage: React.FC<MediaLibraryPageProps> = ({
  assets,
  folders,
  collections,
  projects,
  scripts,
  videoProjects,
  designs,
  plannerItems,
  activeProjectId,
  language,
  onAddAsset,
  onUpdateAsset,
  onBulkUpdateAssets,
  onAssignAssetToProject,
  onTrashAssets,
  onRestoreAssets,
  onPermanentlyDeleteAsset,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onCreateCollection,
  onUpdateCollection,
  onDeleteCollection,
  onNavigate,
  viewState,
  onResetViewState,
  authUser,
  onUploadCloudAsset,
  onUploadLocalAssetToCloud,
  onGetCloudViewUrl,
  onGetCloudDownloadUrl,
}) => {
  const [activeSection, setActiveSection] = useState<MediaLibrarySectionId>('all');
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Search, Filters, Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterProjectId, setFilterProjectId] = useState<string>('all');
  const [filterStorage, setFilterStorage] = useState<
    'all' | 'appwrite' | 'local-indexeddb' | 'sample'
  >('all');
  const [filterSize, setFilterSize] = useState<'all' | 'small' | 'medium' | 'large'>('all');
  const [filterDateWindow, setFilterDateWindow] = useState<'all' | '7d' | '30d' | '90d'>('all');
  const [filterFavOnly, setFilterFavOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');

  // Selection & Inspector
  const [selectedAssetId, setSelectedAssetId] = useState<string>(assets[0]?.id || '');
  const [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>([]);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  // Bulk Action Inputs
  const [bulkTagDraft, setBulkTagDraft] = useState('');
  const [bulkZipBusy, setBulkZipBusy] = useState(false);

  // Folder & Collection Creation / Editing
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderParentId, setNewFolderParentId] = useState<string>('');
  const [showNewFolderForm, setShowNewFolderForm] = useState(false);
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renamingFolderDraft, setRenamingFolderDraft] = useState('');

  const [newColName, setNewColName] = useState('');
  const [showNewColForm, setShowNewColForm] = useState(false);

  // Upload Queue & Abort Controllers
  const [uploadQueue, setUploadQueue] = useState<MediaUploadQueueItem[]>([]);
  const abortMapRef = useRef<Map<string, AbortController>>(new Map());

  // Modals & Feedback Banners
  const [storageModal, setStorageModal] = useState<{
    open: boolean;
    tab: 'storage' | 'duplicates';
  }>({ open: false, tab: 'storage' });
  const [aiModal, setAiModal] = useState<{
    open: boolean;
    tab: 'analyze' | 'match';
  }>({ open: false, tab: 'analyze' });
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);

  const flashStatus = (msg: string) => {
    setErrorFeedback(null);
    setStatusFeedback(msg);
    setTimeout(() => setStatusFeedback(null), 4500);
  };

  const flashError = (msg: string) => {
    setErrorFeedback(msg);
  };

  // Precompute cross-module associations map for all assets (fast O(N) memo)
  const associationsByAssetId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeMediaAssociations>>();
    const ctx = { projects, scripts, videoProjects, designs, plannerItems };
    for (const a of assets) {
      map.set(a.id, computeMediaAssociations(a, ctx));
    }
    return map;
  }, [assets, projects, scripts, videoProjects, designs, plannerItems]);

  const duplicateCount = useMemo(
    () => detectDuplicateGroups(assets).length,
    [assets]
  );

  // Section counts
  const sectionCounts = useMemo(() => {
    const nonTrash = assets.filter((a) => !a.deletedAt);
    const active = nonTrash.filter((a) => !a.isArchived);
    const counts: Record<MediaLibrarySectionId, number> = {
      all: active.length,
      image: active.filter((a) => a.category === 'image').length,
      video: active.filter((a) => a.category === 'video').length,
      audio: active.filter((a) => a.category === 'audio').length,
      document: active.filter((a) => a.category === 'document').length,
      other: active.filter((a) => a.category === 'other').length,
      'recent-uploads': active.length,
      'recently-used': active.filter((a) => Boolean(a.lastUsedAt)).length,
      favorites: active.filter((a) => Boolean(a.isFavorite)).length,
      'shared-projects': active.filter(
        (a) => (associationsByAssetId.get(a.id)?.totalReferences || 0) > 0
      ).length,
      unused: active.filter(
        (a) => (associationsByAssetId.get(a.id)?.totalReferences || 0) === 0
      ).length,
      archived: nonTrash.filter((a) => Boolean(a.isArchived)).length,
      trash: assets.filter((a) => Boolean(a.deletedAt)).length,
    };
    return counts;
  }, [assets, associationsByAssetId]);

  // Real Asset Overview stats (computed strictly from actual active assets — zero fabrication)
  const overviewStats = useMemo(() => {
    const active = assets.filter((a) => !a.deletedAt && !a.isArchived);
    let knownBytes = 0;
    let knownSizeCount = 0;
    let cloudCount = 0;
    let localCount = 0;
    let sampleCount = 0;
    for (const a of active) {
      if (typeof a.sizeBytes === 'number' && Number.isFinite(a.sizeBytes) && a.sizeBytes > 0) {
        knownBytes += a.sizeBytes;
        knownSizeCount += 1;
      }
      if (a.storageFileId) cloudCount += 1;
      else if (a.localBlobKey) localCount += 1;
      else if (a.isSampleData) sampleCount += 1;
    }
    return {
      totalActive: active.length,
      images: sectionCounts.image,
      videos: sectionCounts.video,
      audio: sectionCounts.audio,
      docsAndOther: sectionCounts.document + sectionCounts.other,
      knownBytes,
      knownSizeCount,
      cloudCount,
      localCount,
      sampleCount,
    };
  }, [assets, sectionCounts]);

  // Filtered & sorted asset list
  const filteredAssets = useMemo(() => {
    const nowMs = Date.now();
    const q = searchQuery.trim().toLowerCase();

    const list = assets.filter((asset) => {
      // Section membership
      if (activeSection === 'trash') {
        if (!asset.deletedAt) return false;
      } else if (activeSection === 'archived') {
        if (asset.deletedAt || !asset.isArchived) return false;
      } else {
        if (asset.deletedAt || asset.isArchived) return false;
        if (
          activeSection === 'image' ||
          activeSection === 'video' ||
          activeSection === 'audio' ||
          activeSection === 'document' ||
          activeSection === 'other'
        ) {
          if (asset.category !== activeSection) return false;
        } else if (activeSection === 'favorites') {
          if (!asset.isFavorite) return false;
        } else if (activeSection === 'recently-used') {
          if (!asset.lastUsedAt) return false;
        } else if (activeSection === 'shared-projects') {
          if ((associationsByAssetId.get(asset.id)?.totalReferences || 0) === 0) {
            return false;
          }
        } else if (activeSection === 'unused') {
          if ((associationsByAssetId.get(asset.id)?.totalReferences || 0) > 0) {
            return false;
          }
        }
      }

      // Folder & Collection scopes
      if (activeFolderId) {
        if (asset.folderId !== activeFolderId) return false;
      }
      if (activeCollectionId) {
        if (!asset.collectionIds?.includes(activeCollectionId)) return false;
      }

      // Advanced filters
      if (filterFavOnly && !asset.isFavorite) return false;

      if (filterProjectId !== 'all') {
        const assoc = associationsByAssetId.get(asset.id);
        const linked =
          asset.assignedProjectId === filterProjectId ||
          assoc?.projects.some((p) => p.id === filterProjectId);
        if (!linked) return false;
      }

      if (filterStorage !== 'all') {
        if (filterStorage === 'appwrite' && !asset.storageFileId) return false;
        if (
          filterStorage === 'local-indexeddb' &&
          (!asset.localBlobKey || Boolean(asset.storageFileId))
        ) {
          return false;
        }
        if (filterStorage === 'sample' && !asset.isSampleData) return false;
      }

      if (filterSize !== 'all') {
        const bytes = asset.sizeBytes || 0;
        if (filterSize === 'small' && bytes >= 1024 * 1024) return false;
        if (
          filterSize === 'medium' &&
          (bytes < 1024 * 1024 || bytes > 10 * 1024 * 1024)
        ) {
          return false;
        }
        if (filterSize === 'large' && bytes <= 10 * 1024 * 1024) return false;
      }

      if (filterDateWindow !== 'all') {
        const days = filterDateWindow === '7d' ? 7 : filterDateWindow === '30d' ? 30 : 90;
        const ts = Date.parse(asset.createdAt);
        if (Number.isFinite(ts) && nowMs - ts > days * 86_400_000) {
          return false;
        }
      }

      // Search across filename, description, notes, tags, type, folder, collection, project
      if (q) {
        const folderName =
          folders.find((f) => f.id === asset.folderId)?.name.toLowerCase() || '';
        const colNames = (asset.collectionIds || [])
          .map((cid) => collections.find((c) => c.id === cid)?.name.toLowerCase() || '')
          .join(' ');
        const assocProjects = (associationsByAssetId.get(asset.id)?.projects || [])
          .map((p) => p.title.toLowerCase())
          .join(' ');
        const haystack = [
          asset.name,
          asset.originalFileName || '',
          asset.description || '',
          asset.notes || '',
          asset.category,
          asset.formatLabel,
          asset.mimeType || '',
          (asset.tags || []).join(' '),
          folderName,
          colNames,
          assocProjects,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    // Sort
    const effectiveSort: SortOption =
      activeSection === 'recent-uploads' && sortBy === 'date-desc'
        ? 'date-desc'
        : activeSection === 'recently-used'
        ? 'last-used-desc'
        : sortBy;

    return [...list].sort((a, b) => {
      switch (effectiveSort) {
        case 'date-asc':
          return (a.createdAt || '').localeCompare(b.createdAt || '');
        case 'modified-desc':
          return (b.updatedAt || b.createdAt || '').localeCompare(
            a.updatedAt || a.createdAt || ''
          );
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'size-desc':
          return (b.sizeBytes || 0) - (a.sizeBytes || 0);
        case 'size-asc':
          return (a.sizeBytes || 0) - (b.sizeBytes || 0);
        case 'type-asc':
          return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
        case 'last-used-desc':
          return (b.lastUsedAt || '').localeCompare(a.lastUsedAt || '');
        case 'date-desc':
        default:
          return (b.createdAt || '').localeCompare(a.createdAt || '');
      }
    });
  }, [
    assets,
    activeSection,
    activeFolderId,
    activeCollectionId,
    filterFavOnly,
    filterProjectId,
    filterStorage,
    filterSize,
    filterDateWindow,
    searchQuery,
    sortBy,
    folders,
    collections,
    associationsByAssetId,
  ]);

  const selectedAsset =
    assets.find((a) => a.id === selectedAssetId) || filteredAssets[0] || null;

  // ---------------- Real Upload Pipeline ----------------

  const processSingleUpload = async (queueId: string, file: File) => {
    const controller = new AbortController();
    abortMapRef.current.set(queueId, controller);
    const useCloud = Boolean(authUser && onUploadCloudAsset);

    const patchQueue = (patch: Partial<MediaUploadQueueItem>) => {
      setUploadQueue((prev) =>
        prev.map((item) => (item.id === queueId ? { ...item, ...patch } : item))
      );
    };

    try {
      patchQueue({
        status: 'validating',
        progressPercent: 5,
        errorMessage: undefined,
      });

      // 1. Validate extension, MIME, size cap (25 MB), and real magic-byte signature
      const validated = await validateMediaUploadFull(file);
      if (controller.signal.aborted) {
        patchQueue({ status: 'cancelled' });
        return;
      }

      // 2. Compute SHA-256 content hash for exact duplicate detection & browser metadata
      const [sha256Hash, meta] = await Promise.all([
        computeFileSha256(file),
        extractBrowserMediaMetadata(file, validated.category, validated.extension),
      ]);

      if (controller.signal.aborted) {
        patchQueue({ status: 'cancelled' });
        return;
      }

      const existingExactDup = sha256Hash
        ? assets.find((a) => !a.deletedAt && a.sha256Hash === sha256Hash)
        : undefined;
      const duplicateWarning = existingExactDup
        ? `Exact content duplicate of "${existingExactDup.name}" (same SHA-256). Both copies were preserved safely.`
        : undefined;

      patchQueue({
        status: 'uploading',
        progressPercent: 15,
        duplicateWarning,
      });

      if (useCloud && onUploadCloudAsset) {
        const uploaded = await onUploadCloudAsset(
          file,
          filterProjectId !== 'all' ? filterProjectId : undefined,
          {
            folderId: activeFolderId,
            sha256Hash,
            width: meta.width,
            height: meta.height,
            durationSec: meta.durationSec,
            durationOrDimensions: meta.durationOrDimensions,
            textExcerpt: meta.textExcerpt,
            signal: controller.signal,
            onProgress: (p) => {
              patchQueue({
                status: 'uploading',
                progressPercent: Math.max(15, p.percent),
              });
            },
          }
        );

        if (!uploaded) {
          throw new Error('Cloud storage did not confirm upload completion.');
        }

        // Also cache a local copy in IndexedDB if <= 10 MB for instant offline/multimodal preview
        if (file.size <= 10 * 1024 * 1024) {
          const cacheKey = createMediaId('mblob');
          const cached = await saveLocalMediaBlob(
            cacheKey,
            file,
            validated.sanitizedName,
            validated.mimeType
          );
          if (cached.ok) {
            onUpdateAsset(uploaded.id, { localBlobKey: cacheKey });
          }
        }

        patchQueue({
          status: 'completed',
          progressPercent: 100,
          createdAssetId: uploaded.id,
        });
        setSelectedAssetId(uploaded.id);
        flashStatus(`Uploaded "${validated.sanitizedName}" to Private Appwrite Storage.`);
        return;
      }

      // Guest Mode: store real binary bytes in IndexedDB (never base64 in localStorage!)
      const localBlobKey = createMediaId('mblob');
      patchQueue({ progressPercent: 45 });
      const blobSave = await saveLocalMediaBlob(
        localBlobKey,
        file,
        validated.sanitizedName,
        validated.mimeType
      );

      if (controller.signal.aborted) {
        patchQueue({ status: 'cancelled' });
        return;
      }

      if (!blobSave.ok) {
        throw new Error(
          blobSave.errorMessage || 'Could not save binary file to browser IndexedDB.'
        );
      }

      patchQueue({ progressPercent: 90 });
      const nowIso = new Date().toISOString();
      const createdId = onAddAsset({
        name: validated.sanitizedName,
        originalFileName: validated.sanitizedName,
        category: validated.category,
        mimeType: validated.mimeType,
        sizeBytes: file.size,
        formatLabel: `${validated.extension.toUpperCase()} · Local Browser IndexedDB`,
        sizeLabel: formatBytes(file.size),
        durationOrDimensions: meta.durationOrDimensions,
        width: meta.width,
        height: meta.height,
        durationSec: meta.durationSec,
        textExcerpt: meta.textExcerpt,
        sha256Hash,
        folderId: activeFolderId,
        collectionIds: activeCollectionId ? [activeCollectionId] : [],
        assignedProjectId: filterProjectId !== 'all' ? filterProjectId : undefined,
        previewTint: getPreviewTintForCategory(validated.category),
        storageProvider: 'local-indexeddb',
        localBlobKey,
        updatedAt: nowIso,
      });

      patchQueue({
        status: 'completed',
        progressPercent: 100,
        createdAssetId: typeof createdId === 'string' ? createdId : undefined,
      });
      if (typeof createdId === 'string') {
        setSelectedAssetId(createdId);
      }
      flashStatus(
        `Saved "${validated.sanitizedName}" locally in browser IndexedDB (${formatBytes(file.size)}).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      const isCancelled = /cancel/i.test(msg) || controller.signal.aborted;
      patchQueue({
        status: isCancelled ? 'cancelled' : 'failed',
        errorMessage: isCancelled ? 'Cancelled by user.' : msg,
      });
    } finally {
      abortMapRef.current.delete(queueId);
    }
  };

  const handleSelectUploadFiles = (files: File[]) => {
    const dest: 'appwrite-cloud' | 'local-indexeddb' =
      authUser && onUploadCloudAsset ? 'appwrite-cloud' : 'local-indexeddb';

    const newItems: MediaUploadQueueItem[] = files.map((file) => ({
      id: createMediaId('uq'),
      file,
      fileName: file.name,
      sizeBytes: file.size,
      status: 'validating',
      progressPercent: 0,
      destination: dest,
    }));

    setUploadQueue((prev) => [...newItems, ...prev]);

    for (const item of newItems) {
      void processSingleUpload(item.id, item.file);
    }
  };

  const handleCancelUpload = (queueId: string) => {
    const ctrl = abortMapRef.current.get(queueId);
    if (ctrl) ctrl.abort();
    setUploadQueue((prev) =>
      prev.map((i) =>
        i.id === queueId
          ? { ...i, status: 'cancelled', errorMessage: 'Cancelled by user.' }
          : i
      )
    );
  };

  const handleRetryUpload = (queueId: string) => {
    const item = uploadQueue.find((i) => i.id === queueId);
    if (!item) return;
    void processSingleUpload(queueId, item.file);
  };

  // ---------------- Single & Bulk Download / ZIP ----------------

  const handleDownloadSingleAsset = async (asset: ExtendedMediaAsset) => {
    setErrorFeedback(null);
    // 1. Local IndexedDB binary blob
    if (asset.localBlobKey) {
      const blob = await getLocalMediaBlob(asset.localBlobKey);
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = asset.originalFileName || asset.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        flashStatus(`Downloaded "${asset.name}" from local storage.`);
        return;
      }
    }

    // 2. Verified Appwrite Cloud download URL
    if (asset.storageFileId && authUser && onGetCloudDownloadUrl) {
      try {
        const url = await onGetCloudDownloadUrl(asset.storageFileId);
        if (url) {
          const a = document.createElement('a');
          a.href = url;
          a.download = asset.originalFileName || asset.name;
          a.rel = 'noreferrer';
          a.click();
          flashStatus(`Started verified download for "${asset.name}".`);
          return;
        }
      } catch (err) {
        flashError(
          err instanceof Error ? err.message : 'Unable to verify cloud download.'
        );
        return;
      }
    }

    flashError(
      `No downloadable binary bytes are available for "${asset.name}". Upload a real file or sign in to download private cloud files.`
    );
  };

  const handleBulkZipDownload = async () => {
    if (bulkSelectedIds.length === 0) return;
    setBulkZipBusy(true);
    setErrorFeedback(null);

    try {
      const selected = assets.filter((a) => bulkSelectedIds.includes(a.id));
      const entries: Array<{ name: string; data: Uint8Array }> = [];
      const skippedNames: string[] = [];

      for (const asset of selected) {
        let bytes: Uint8Array | null = null;
        if (asset.localBlobKey) {
          const blob = await getLocalMediaBlob(asset.localBlobKey);
          if (blob) {
            bytes = new Uint8Array(await blob.arrayBuffer());
          }
        }
        if (!bytes && asset.storageFileId && authUser && onGetCloudDownloadUrl) {
          try {
            const url = await onGetCloudDownloadUrl(asset.storageFileId);
            if (url) {
              const resp = await fetch(url, { credentials: 'include' });
              if (resp.ok) {
                bytes = new Uint8Array(await resp.arrayBuffer());
              }
            }
          } catch {
            // Cloud binary CORS/fetch fallback handled honestly below
          }
        }

        if (bytes && bytes.length > 0) {
          entries.push({
            name: asset.originalFileName || asset.name,
            data: bytes,
          });
        } else {
          skippedNames.push(asset.name);
        }
      }

      if (entries.length === 0) {
        flashError(
          'None of the selected assets contain locally readable binary bytes for ZIP packaging (sample fixtures or cloud-only files without browser CORS access).'
        );
        return;
      }

      const zipBlob = buildZipArchiveBlob(entries);
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `creatorflow-media-bundle-${new Date().toISOString().slice(0, 10)}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);

      flashStatus(
        skippedNames.length > 0
          ? `Downloaded ZIP with ${entries.length} file(s). Skipped ${skippedNames.length} catalog-only item(s) without binary bytes.`
          : `Downloaded ZIP archive with ${entries.length} file(s).`
      );
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'Bulk ZIP packaging failed.');
    } finally {
      setBulkZipBusy(false);
    }
  };

  // ---------------- Bulk Actions ----------------

  const toggleBulkSelect = (assetId: string) => {
    setBulkSelectedIds((prev) =>
      prev.includes(assetId) ? prev.filter((id) => id !== assetId) : [...prev, assetId]
    );
  };

  const allVisibleSelected =
    filteredAssets.length > 0 &&
    filteredAssets.every((a) => bulkSelectedIds.includes(a.id));

  const handleToggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setBulkSelectedIds([]);
    } else {
      setBulkSelectedIds(filteredAssets.map((a) => a.id));
    }
  };

  const handleBulkAddTag = () => {
    const clean = bulkTagDraft.trim().toLowerCase().replace(/^#/, '');
    if (!clean || bulkSelectedIds.length === 0) return;
    for (const id of bulkSelectedIds) {
      const target = assets.find((a) => a.id === id);
      if (!target) continue;
      const nextTags = Array.from(new Set([...(target.tags || []), clean]));
      onUpdateAsset(id, { tags: nextTags, updatedAt: new Date().toISOString() });
    }
    setBulkTagDraft('');
    flashStatus(`Added tag "#${clean}" to ${bulkSelectedIds.length} asset(s).`);
  };

  const handleBulkMoveFolder = (folderId: string) => {
    if (bulkSelectedIds.length === 0) return;
    onBulkUpdateAssets(bulkSelectedIds, {
      folderId: folderId || null,
      updatedAt: new Date().toISOString(),
    });
    flashStatus(`Moved ${bulkSelectedIds.length} asset(s) to folder.`);
  };

  const handleBulkAddToCollection = (colId: string) => {
    if (!colId || bulkSelectedIds.length === 0) return;
    for (const id of bulkSelectedIds) {
      const target = assets.find((a) => a.id === id);
      if (!target) continue;
      const nextCols = Array.from(new Set([...(target.collectionIds || []), colId]));
      onUpdateAsset(id, { collectionIds: nextCols, updatedAt: new Date().toISOString() });
    }
    flashStatus(`Added ${bulkSelectedIds.length} asset(s) to collection.`);
  };

  const handleExportCollectionJson = (col: MediaCollection) => {
    const colAssets = assets.filter(
      (a) => !a.deletedAt && a.collectionIds?.includes(col.id)
    );
    const payload = {
      exportedAt: new Date().toISOString(),
      collection: col,
      assetCount: colAssets.length,
      assets: colAssets.map((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        mimeType: a.mimeType,
        sizeBytes: a.sizeBytes,
        sizeLabel: a.sizeLabel,
        tags: a.tags || [],
        description: a.description || '',
        storageProvider: a.storageProvider || 'metadata-only',
        storageFileId: a.storageFileId || null,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `collection-${col.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flashStatus(`Exported collection "${col.name}" metadata JSON.`);
  };

  // ---------------- View State Guards ----------------

  if (viewState === 'loading') return <LoadingSkeleton rows={6} />;
  if (viewState === 'error') {
    return (
      <ErrorState
        title="Media Library Indexing Interrupted"
        message="Simulated error state verifying local asset catalog recovery."
        onRetry={onResetViewState}
      />
    );
  }
  if (viewState === 'empty') {
    return (
      <EmptyState
        title="No Media Assets in Workspace"
        description="Upload images, video clips, audio stems, or reference documents to organize your CreatorFlow production assets."
        actionLabel="Restore Demo Media Assets"
        onAction={onResetViewState}
      />
    );
  }

  // Build hierarchical folder order (root folders followed by their nested children)
  const orderedFolders: Array<{ folder: MediaFolder; depth: number }> = [];
  const appendFolderBranch = (parentId: string | null, depth: number) => {
    const children = folders.filter((f) => (f.parentId || null) === parentId);
    for (const child of children) {
      orderedFolders.push({ folder: child, depth });
      appendFolderBranch(child.id, depth + 1);
    }
  };
  appendFolderBranch(null, 0);

  return (
    <div data-cf-ui="true" className="space-y-5 cf-animate-in min-w-0">
      <DemoDataBanner
        label={authUser ? 'Appwrite Private DAM Storage' : 'Guest Mode IndexedDB DAM Storage'}
        description={
          authUser
            ? 'Signed-in uploads are stored in private Appwrite Storage (creatorflow_media) with owner-only permissions. Existing local Guest Mode files are preserved and can be upgraded to cloud anytime.'
            : 'Guest Mode stores real uploaded binary files in browser IndexedDB (never base64 in localStorage) with full preview, download, folders, collections, and ZIP export.'
        }
      />

      {/* Page Header & Top Action Tools */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="min-w-0">
          <span className={STUDIO_TOKENS.eyebrow}>
            <FolderOpen className="w-3.5 h-3.5 text-[var(--cf-info)]" />
            Digital Asset Management ·{' '}
            {authUser ? 'Appwrite Private Storage' : 'Local IndexedDB'}
          </span>
          <h2 className={`${STUDIO_TOKENS.pageTitle} mt-1`}>
            Media Library
          </h2>
          <p className={STUDIO_TOKENS.pageSubtitle}>
            Upload, organize, preview, search, package, and link production assets across Projects, Script Studio, Video Studio, Design Studio, Planner, and Publish Center.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStorageModal({ open: true, tab: 'storage' })}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <HardDrive className="w-3.5 h-3.5 text-[var(--cf-info)]" />
            <span>Storage</span>
          </button>

          <button
            type="button"
            onClick={() => setStorageModal({ open: true, tab: 'duplicates' })}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <Copy className="w-3.5 h-3.5 text-[var(--cf-warning)]" />
            <span>Duplicates</span>
            {duplicateCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-[var(--cf-warning-soft)] border border-[var(--cf-warning-border)] text-[var(--cf-warning-text)] font-mono text-[10px]">
                {duplicateCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAiModal({ open: true, tab: 'analyze' })}
            className={STUDIO_TOKENS.btnTertiary}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Media Assistant</span>
          </button>
        </div>
      </div>

      {/* Real Asset Overview Metric Strip (Strictly Derived From Actual Workspace Assets) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5`}>
          <p className="text-[11px] font-medium text-[var(--cf-text-muted)]">Active Assets</p>
          <p className="mt-1 text-xl font-bold font-mono text-[var(--cf-text-primary)] tabular-nums">
            {overviewStats.totalActive}
          </p>
          <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5 truncate">
            {sectionCounts.archived} archived · {sectionCounts.trash} trash
          </p>
        </div>
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5`}>
          <p className="text-[11px] font-medium text-[var(--cf-text-muted)] flex items-center gap-1.5">
            <ImageIcon className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            Images
          </p>
          <p className="mt-1 text-xl font-bold font-mono text-[var(--cf-text-primary)] tabular-nums">
            {overviewStats.images}
          </p>
          <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">Thumbnails &amp; stills</p>
        </div>
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5`}>
          <p className="text-[11px] font-medium text-[var(--cf-text-muted)] flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
            Videos
          </p>
          <p className="mt-1 text-xl font-bold font-mono text-[var(--cf-text-primary)] tabular-nums">
            {overviewStats.videos}
          </p>
          <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">Clips &amp; B-roll</p>
        </div>
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5`}>
          <p className="text-[11px] font-medium text-[var(--cf-text-muted)] flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Audio
          </p>
          <p className="mt-1 text-xl font-bold font-mono text-[var(--cf-text-primary)] tabular-nums">
            {overviewStats.audio}
          </p>
          <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">Voice &amp; stems</p>
        </div>
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5`}>
          <p className="text-[11px] font-medium text-[var(--cf-text-muted)] flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Docs &amp; Other
          </p>
          <p className="mt-1 text-xl font-bold font-mono text-[var(--cf-text-primary)] tabular-nums">
            {overviewStats.docsAndOther}
          </p>
          <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">Briefs &amp; scripts</p>
        </div>
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5`}>
          <p className="text-[11px] font-medium text-[var(--cf-text-muted)] flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5 text-[var(--cf-info)]" />
            Tracked Size
          </p>
          <p className="mt-1 text-xl font-bold font-mono text-[var(--cf-text-primary)] tabular-nums truncate">
            {overviewStats.knownSizeCount > 0 ? formatBytes(overviewStats.knownBytes) : '0 B'}
          </p>
          <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5 truncate">
            {overviewStats.cloudCount} cloud · {overviewStats.localCount} local
          </p>
        </div>
      </div>

      {/* Real Upload Dropzone & Queue */}
      <MediaUploadQueue
        items={uploadQueue}
        isSignedIn={Boolean(authUser)}
        hasCloudUpload={Boolean(onUploadCloudAsset)}
        onSelectFiles={handleSelectUploadFiles}
        onCancelItem={handleCancelUpload}
        onRetryItem={handleRetryUpload}
        onDismissItem={(id) =>
          setUploadQueue((prev) => prev.filter((item) => item.id !== id))
        }
        onClearFinished={() =>
          setUploadQueue((prev) =>
            prev.filter((i) => i.status === 'uploading' || i.status === 'validating')
          )
        }
        onInspectAsset={(assetId) => {
          setSelectedAssetId(assetId);
          setMobileInspectorOpen(true);
        }}
      />

      {/* Status & Error Banners */}
      {errorFeedback && (
        <div
          role="alert"
          className="rounded-[var(--cf-radius-md)] bg-[var(--cf-danger-soft)] border border-[var(--cf-danger-border)] px-4 py-3 text-xs text-[var(--cf-danger-text)] flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[var(--cf-danger)] shrink-0" />
            <span className="break-words">{errorFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorFeedback(null)}
            aria-label="Dismiss error"
            className="text-[var(--cf-danger-text)] hover:opacity-75 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {statusFeedback && (
        <div
          role="status"
          className="rounded-[var(--cf-radius-md)] bg-[var(--cf-success-soft)] border border-[var(--cf-success-border)] px-4 py-3 text-xs text-[var(--cf-success-text)] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[var(--cf-success)] shrink-0" />
          <span>{statusFeedback}</span>
        </div>
      )}

      {/* Main 3-Column DAM Workspace: Sidebar | Catalog | Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Navigation: Sections, Folders, Collections */}
        <aside className="lg:col-span-3 space-y-4 min-w-0">
          {/* Mobile Horizontal Section Strip */}
          <div className="flex lg:hidden gap-1.5 overflow-x-auto pb-1">
            {SECTION_ITEMS.map((sec) => {
              const active =
                activeSection === sec.id && !activeFolderId && !activeCollectionId;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(sec.id);
                    setActiveFolderId(null);
                    setActiveCollectionId(null);
                    setBulkSelectedIds([]);
                  }}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-[var(--cf-radius-md)] text-xs font-medium whitespace-nowrap border cursor-pointer shrink-0 transition-colors ${
                    active
                      ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                      : 'bg-[var(--cf-bg-elevated)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)]'
                  }`}
                >
                  <sec.icon className="w-3.5 h-3.5" />
                  <span>{sec.label}</span>
                  <span className="font-mono text-[10px] opacity-80 tabular-nums">
                    {sectionCounts[sec.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop Dedicated Sections */}
          <div className={`hidden lg:block ${STUDIO_TOKENS.surfacePrimary} p-3 space-y-1`}>
            <p className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--cf-text-muted)]">
              Library Sections
            </p>
            {SECTION_ITEMS.map((sec) => {
              const active =
                activeSection === sec.id && !activeFolderId && !activeCollectionId;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(sec.id);
                    setActiveFolderId(null);
                    setActiveCollectionId(null);
                    setBulkSelectedIds([]);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[var(--cf-radius-md)] text-xs font-medium transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border-[var(--cf-primary-border)]'
                      : 'border-transparent text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <sec.icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{sec.label}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[var(--cf-text-muted)] tabular-nums">
                    {sectionCounts[sec.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Nested Folders */}
          <div className={`${STUDIO_TOKENS.surfacePrimary} p-3 space-y-2`}>
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--cf-text-muted)]">
                Folders ({folders.length})
              </span>
              <button
                type="button"
                onClick={() => setShowNewFolderForm((v) => !v)}
                aria-label="Create new folder"
                className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] p-1.5 rounded-lg hover:bg-[var(--cf-bg-surface)] text-[var(--cf-info-text)] cursor-pointer transition-colors"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>

            {showNewFolderForm && (
              <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-2.5 space-y-2">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name…"
                  className="w-full bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-border-focus)]"
                />
                <select
                  value={newFolderParentId}
                  onChange={(e) => setNewFolderParentId(e.target.value)}
                  className="w-full bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] rounded-lg px-2.5 py-1.5 text-[11px] text-[var(--cf-text-primary)]"
                >
                  <option value="">Top-level folder</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      Inside: {f.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newFolderName.trim();
                      if (!trimmed) return;
                      onCreateFolder(trimmed, newFolderParentId || null);
                      setNewFolderName('');
                      setNewFolderParentId('');
                      setShowNewFolderForm(false);
                      flashStatus(`Created folder "${trimmed}".`);
                    }}
                    className="flex-1 py-1 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-[var(--cf-primary-foreground)] text-[11px] font-semibold cursor-pointer"
                  >
                    Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewFolderForm(false)}
                    className="px-2.5 py-1 rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] text-[var(--cf-text-secondary)] text-[11px] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-0.5 max-h-52 overflow-y-auto">
              {orderedFolders.map(({ folder, depth }) => {
                const count = assets.filter(
                  (a) => !a.deletedAt && !a.isArchived && a.folderId === folder.id
                ).length;
                const isActive = activeFolderId === folder.id;
                return (
                  <div
                    key={folder.id}
                    style={{ paddingInlineStart: `${Math.min(depth, 3) * 12}px` }}
                    className="group flex items-center gap-1"
                  >
                    {renamingFolderId === folder.id ? (
                      <div className="flex-1 flex items-center gap-1 py-1">
                        <input
                          type="text"
                          value={renamingFolderDraft}
                          onChange={(e) => setRenamingFolderDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && renamingFolderDraft.trim()) {
                              onRenameFolder(folder.id, renamingFolderDraft.trim());
                              setRenamingFolderId(null);
                            }
                          }}
                          className="flex-1 min-w-0 bg-[var(--cf-bg-inset)] border border-[var(--cf-border-focus)] rounded-lg px-2 py-1 text-xs text-[var(--cf-text-primary)]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (renamingFolderDraft.trim()) {
                              onRenameFolder(folder.id, renamingFolderDraft.trim());
                            }
                            setRenamingFolderId(null);
                          }}
                          className="px-2 py-1 rounded-lg bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] text-[10px] font-semibold cursor-pointer"
                        >
                          OK
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFolderId(isActive ? null : folder.id);
                            setActiveCollectionId(null);
                            if (activeSection === 'trash' || activeSection === 'archived') {
                              setActiveSection('all');
                            }
                          }}
                          className={`flex-1 min-w-0 flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-[var(--cf-radius-md)] text-xs transition-colors cursor-pointer border ${
                            isActive
                              ? 'bg-[var(--cf-info-soft)] text-[var(--cf-info-text)] border-[var(--cf-info-border)]'
                              : 'border-transparent text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)]'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <Folder className="w-3.5 h-3.5 text-[var(--cf-info)] shrink-0" />
                            <span className="truncate">{folder.name}</span>
                          </span>
                          <span className="font-mono text-[10px] text-[var(--cf-text-muted)] tabular-nums">
                            {count}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingFolderId(folder.id);
                            setRenamingFolderDraft(folder.name);
                          }}
                          aria-label={`Rename folder ${folder.name}`}
                          className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteFolder(folder.id);
                            if (activeFolderId === folder.id) setActiveFolderId(null);
                            flashStatus(
                              `Removed folder "${folder.name}". All files inside were safely moved to parent/root.`
                            );
                          }}
                          aria-label={`Delete folder ${folder.name} safely`}
                          title="Delete folder safely (files stay intact)"
                          className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-danger)] cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Collections */}
          <div className={`${STUDIO_TOKENS.surfacePrimary} p-3 space-y-2`}>
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--cf-text-muted)]">
                Collections ({collections.length})
              </span>
              <button
                type="button"
                onClick={() => setShowNewColForm((v) => !v)}
                aria-label="Create new collection"
                className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] p-1.5 rounded-lg hover:bg-[var(--cf-bg-surface)] text-[var(--cf-primary-text)] cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {showNewColForm && (
              <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-2.5 space-y-2">
                <input
                  type="text"
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="Collection name…"
                  className="w-full bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-border-focus)]"
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newColName.trim();
                      if (!trimmed) return;
                      onCreateCollection(trimmed);
                      setNewColName('');
                      setShowNewColForm(false);
                      flashStatus(`Created collection "${trimmed}".`);
                    }}
                    className="flex-1 py-1 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-[var(--cf-primary-foreground)] text-[11px] font-semibold cursor-pointer"
                  >
                    Create
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewColForm(false)}
                    className="px-2.5 py-1 rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] text-[var(--cf-text-secondary)] text-[11px] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-0.5 max-h-48 overflow-y-auto">
              {collections.map((col) => {
                const count = assets.filter(
                  (a) => !a.deletedAt && a.collectionIds?.includes(col.id)
                ).length;
                const isActive = activeCollectionId === col.id;
                return (
                  <div key={col.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCollectionId(isActive ? null : col.id);
                        setActiveFolderId(null);
                      }}
                      className={`flex-1 min-w-0 flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-[var(--cf-radius-md)] text-xs transition-colors cursor-pointer border ${
                        isActive
                          ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border-[var(--cf-primary-border)]'
                          : 'border-transparent text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)]'
                      }`}
                    >
                      <span className="truncate">
                        {col.isArchived ? '[Archived] ' : ''}
                        {col.name}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--cf-text-muted)] tabular-nums">
                        {count}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportCollectionJson(col)}
                      title="Export collection metadata JSON"
                      aria-label={`Export collection ${col.name} JSON`}
                      className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-warning)] cursor-pointer transition-colors"
                    >
                      <FileJson className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCollection(col.id, { isArchived: !col.isArchived })
                      }
                      title={col.isArchived ? 'Unarchive collection' : 'Archive collection'}
                      aria-label={
                        col.isArchived
                          ? `Unarchive collection ${col.name}`
                          : `Archive collection ${col.name}`
                      }
                      className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCollection(col.id);
                        if (activeCollectionId === col.id) setActiveCollectionId(null);
                        flashStatus(
                          `Removed collection "${col.name}" without deleting any files.`
                        );
                      }}
                      title="Delete collection safely (files stay intact)"
                      aria-label={`Delete collection ${col.name}`}
                      className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] opacity-70 lg:opacity-0 lg:group-hover:opacity-100 p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-danger)] cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="px-1 pt-1 text-[10px] text-[var(--cf-text-muted)] border-t border-[var(--cf-border-subtle)]">
              Folders &amp; collections persist in your local workspace catalog.
            </p>
          </div>
        </aside>

        {/* Center Catalog: Toolbar, Bulk Actions, Grid/List */}
        <section className="lg:col-span-5 xl:col-span-5 space-y-3.5 min-w-0">
          {/* Active Breadcrumb Scope */}
          {(activeFolderId || activeCollectionId) && (
            <div className="flex items-center justify-between gap-2 rounded-[var(--cf-radius-md)] bg-[var(--cf-info-soft)] border border-[var(--cf-info-border)] px-3 py-2 text-xs text-[var(--cf-info-text)]">
              <span className="truncate font-medium">
                {activeFolderId
                  ? `Folder: ${folders.find((f) => f.id === activeFolderId)?.name || 'Folder'}`
                  : `Collection: ${collections.find((c) => c.id === activeCollectionId)?.name || 'Collection'}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveFolderId(null);
                  setActiveCollectionId(null);
                }}
                className="text-[11px] font-semibold text-[var(--cf-info-text)] hover:opacity-75 cursor-pointer shrink-0"
              >
                Clear Scope
              </button>
            </div>
          )}

          {/* Search, Sort, Filter Toggle & View Switcher */}
          <div className={`${STUDIO_TOKENS.surfacePrimary} p-3 space-y-2.5`}>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Search className="w-3.5 h-3.5 text-[var(--cf-text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, tags, notes, project…"
                  aria-label="Search media assets"
                  className="w-full min-h-[36px] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-default)] rounded-[var(--cf-radius-md)] ps-8 pe-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-border-focus)]"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort assets"
                className="min-h-[36px] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-default)] rounded-[var(--cf-radius-md)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-border-focus)]"
              >
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="modified-desc">Recently Modified</option>
                <option value="last-used-desc">Recently Used</option>
                <option value="name-asc">Name A–Z</option>
                <option value="name-desc">Name Z–A</option>
                <option value="size-desc">Largest First</option>
                <option value="size-asc">Smallest First</option>
                <option value="type-asc">By Type</option>
              </select>

              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-[var(--cf-radius-md)] border text-xs font-medium cursor-pointer transition-colors ${
                  showFilters
                    ? 'bg-[var(--cf-info-soft)] border-[var(--cf-info-border)] text-[var(--cf-info-text)]'
                    : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-default)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filter</span>
              </button>

              <div className="inline-flex rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-default)] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-1.5 rounded-lg cursor-pointer transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-primary-text)] shadow-[var(--cf-shadow-xs)]'
                      : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                  className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-1.5 rounded-lg cursor-pointer transition-colors ${
                    viewMode === 'list'
                      ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-primary-text)] shadow-[var(--cf-shadow-xs)]'
                      : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Expandable Advanced Filter Bar */}
            {showFilters && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--cf-border-subtle)] text-xs">
                <select
                  value={filterProjectId}
                  onChange={(e) => setFilterProjectId(e.target.value)}
                  aria-label="Filter by project"
                  className="bg-[var(--cf-bg-inset)] border border-[var(--cf-border-default)] rounded-[var(--cf-radius-md)] px-2.5 py-1.5 text-[var(--cf-text-primary)]"
                >
                  <option value="all">All Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>

                <select
                  value={filterStorage}
                  onChange={(e) =>
                    setFilterStorage(
                      e.target.value as 'all' | 'appwrite' | 'local-indexeddb' | 'sample'
                    )
                  }
                  aria-label="Filter by storage location"
                  className="bg-[var(--cf-bg-inset)] border border-[var(--cf-border-default)] rounded-[var(--cf-radius-md)] px-2.5 py-1.5 text-[var(--cf-text-primary)]"
                >
                  <option value="all">All Storage Locations</option>
                  <option value="appwrite">Appwrite Private Cloud</option>
                  <option value="local-indexeddb">Local IndexedDB</option>
                  <option value="sample">Demo Fixtures</option>
                </select>

                <select
                  value={filterSize}
                  onChange={(e) =>
                    setFilterSize(
                      e.target.value as 'all' | 'small' | 'medium' | 'large'
                    )
                  }
                  aria-label="Filter by file size"
                  className="bg-[var(--cf-bg-inset)] border border-[var(--cf-border-default)] rounded-[var(--cf-radius-md)] px-2.5 py-1.5 text-[var(--cf-text-primary)]"
                >
                  <option value="all">Any File Size</option>
                  <option value="small">Small (&lt; 1 MB)</option>
                  <option value="medium">Medium (1–10 MB)</option>
                  <option value="large">Large (&gt; 10 MB)</option>
                </select>

                <select
                  value={filterDateWindow}
                  onChange={(e) =>
                    setFilterDateWindow(e.target.value as 'all' | '7d' | '30d' | '90d')
                  }
                  aria-label="Filter by upload date"
                  className="bg-[var(--cf-bg-inset)] border border-[var(--cf-border-default)] rounded-[var(--cf-radius-md)] px-2.5 py-1.5 text-[var(--cf-text-primary)]"
                >
                  <option value="all">Any Upload Date</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                </select>

                <label className="sm:col-span-2 flex items-center justify-between px-1 pt-1 text-[11px] text-[var(--cf-text-secondary)]">
                  <span className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filterFavOnly}
                      onChange={(e) => setFilterFavOnly(e.target.checked)}
                    />
                    Favorites only
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterProjectId('all');
                      setFilterStorage('all');
                      setFilterSize('all');
                      setFilterDateWindow('all');
                      setFilterFavOnly(false);
                      setSearchQuery('');
                    }}
                    className="font-semibold text-[var(--cf-primary-text)] hover:opacity-80 cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </label>
              </div>
            )}

            {/* Selection Summary + Bulk Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--cf-border-subtle)] text-[11px]">
              <button
                type="button"
                onClick={handleToggleSelectAllVisible}
                className="inline-flex items-center gap-1.5 text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] cursor-pointer transition-colors"
              >
                {allVisibleSelected ? (
                  <CheckSquare className="w-3.5 h-3.5 text-[var(--cf-primary)]" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-[var(--cf-text-muted)]" />
                )}
                <span>
                  {bulkSelectedIds.length > 0
                    ? `${bulkSelectedIds.length} selected`
                    : `Showing ${filteredAssets.length} item(s)`}
                </span>
              </button>

              {bulkSelectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBulkSelectedIds([])}
                  className="text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] cursor-pointer"
                >
                  Clear selection
                </button>
              )}
            </div>

            {bulkSelectedIds.length > 0 && (
              <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-info-border)] p-2.5 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={bulkZipBusy}
                    onClick={() => void handleBulkZipDownload()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cf-info-soft)] hover:bg-[var(--cf-info-border)] border border-[var(--cf-info-border)] text-[11px] font-semibold text-[var(--cf-info-text)] cursor-pointer disabled:opacity-50"
                  >
                    {bulkZipBusy ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Package className="w-3 h-3" />
                    )}
                    ZIP Download
                  </button>

                  {activeSection === 'trash' ? (
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreAssets(bulkSelectedIds);
                        setBulkSelectedIds([]);
                        flashStatus('Restored selected assets from Trash.');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cf-success-soft)] border border-[var(--cf-success-border)] text-[11px] font-semibold text-[var(--cf-success-text)] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onBulkUpdateAssets(bulkSelectedIds, {
                            isArchived: activeSection !== 'archived',
                            updatedAt: new Date().toISOString(),
                          });
                          setBulkSelectedIds([]);
                          flashStatus(
                            activeSection === 'archived'
                              ? 'Unarchived selected assets.'
                              : 'Archived selected assets.'
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)] border border-[var(--cf-border-default)] text-[11px] font-medium text-[var(--cf-text-secondary)] cursor-pointer"
                      >
                        <Archive className="w-3 h-3" />
                        {activeSection === 'archived' ? 'Unarchive' : 'Archive'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onTrashAssets(bulkSelectedIds);
                          setBulkSelectedIds([]);
                          flashStatus('Moved selected assets to Trash.');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cf-danger-soft)] hover:bg-[var(--cf-danger-border)] border border-[var(--cf-danger-border)] text-[11px] font-medium text-[var(--cf-danger-text)] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Move to Trash
                      </button>
                    </>
                  )}
                </div>

                {activeSection !== 'trash' && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={bulkTagDraft}
                        onChange={(e) => setBulkTagDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleBulkAddTag();
                        }}
                        placeholder="Bulk tag…"
                        className="w-24 bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] rounded-lg px-2 py-1 text-[11px] text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                      />
                      <button
                        type="button"
                        onClick={handleBulkAddTag}
                        aria-label="Apply bulk tag"
                        className="px-2 py-1 rounded-lg bg-[var(--cf-primary-soft)] border border-[var(--cf-primary-border)] text-[var(--cf-primary-text)] cursor-pointer"
                      >
                        <Tag className="w-3 h-3" />
                      </button>
                    </div>

                    <select
                      defaultValue=""
                      aria-label="Bulk move to folder"
                      onChange={(e) => {
                        if (e.target.value === '__root__') {
                          handleBulkMoveFolder('');
                        } else if (e.target.value) {
                          handleBulkMoveFolder(e.target.value);
                        }
                        e.target.value = '';
                      }}
                      className="bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] rounded-lg px-2 py-1 text-[11px] text-[var(--cf-text-primary)]"
                    >
                      <option value="">Move to folder…</option>
                      <option value="__root__">Root (No folder)</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>

                    <select
                      defaultValue=""
                      aria-label="Bulk add to collection"
                      onChange={(e) => {
                        if (e.target.value) handleBulkAddToCollection(e.target.value);
                        e.target.value = '';
                      }}
                      className="bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] rounded-lg px-2 py-1 text-[11px] text-[var(--cf-text-primary)]"
                    >
                      <option value="">Add to collection…</option>
                      {collections
                        .filter((c) => !c.isArchived)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Asset Grid or List */}
          {filteredAssets.length === 0 ? (
            <div className={`${STUDIO_TOKENS.surfacePrimary} p-8 text-center space-y-1.5`}>
              <p className="text-sm font-semibold text-[var(--cf-text-primary)]">
                {activeSection === 'trash'
                  ? 'Trash is empty'
                  : 'No media assets match this view'}
              </p>
              <p className="text-xs text-[var(--cf-text-muted)]">
                {activeSection === 'trash'
                  ? 'Deleted items appear here first so you can safely restore them.'
                  : 'Upload files above or adjust your active section, folder, or search filters.'}
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredAssets.map((asset) => {
                const isSelected = selectedAsset?.id === asset.id;
                const isChecked = bulkSelectedIds.includes(asset.id);
                const assoc = associationsByAssetId.get(asset.id);
                const hasLinkedProject = Boolean(assoc && assoc.projects.length > 0);
                const projSummary =
                  assoc && assoc.projects.length > 0
                    ? assoc.projects.length === 1
                      ? assoc.projects[0].title
                      : `${assoc.projects[0].title} +${assoc.projects.length - 1}`
                    : 'Unassigned';

                return (
                  <div
                    key={asset.id}
                    onClick={() => {
                      setSelectedAssetId(asset.id);
                      setMobileInspectorOpen(true);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedAssetId(asset.id);
                        setMobileInspectorOpen(true);
                      }
                    }}
                    className={`rounded-[var(--cf-radius-lg)] bg-[var(--cf-bg-elevated)] border p-3.5 transition-all cursor-pointer flex flex-col justify-between min-w-0 shadow-[var(--cf-shadow-xs)] ${
                      isSelected
                        ? 'border-[var(--cf-primary)] ring-1 ring-[var(--cf-primary-border)] shadow-[var(--cf-shadow-sm)]'
                        : 'border-[var(--cf-border-subtle)] hover:border-[var(--cf-border-strong)]'
                    }`}
                  >
                    <div>
                      {/* Preview Banner (Protected Dark Media Stage) */}
                      <div
                        data-design-canvas-stage="true"
                        className={`h-24 rounded-[var(--cf-radius-md)] bg-slate-900 bg-gradient-to-br ${
                          asset.previewTint || getPreviewTintForCategory(asset.category)
                        } border border-white/10 flex flex-col items-center justify-center p-2.5 mb-3 relative`}
                      >
                        {/* Top-start bulk checkbox */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleBulkSelect(asset.id);
                          }}
                          aria-label={`Select ${asset.name}`}
                          className="absolute top-2 start-2 p-1 rounded-lg bg-slate-950/75 hover:bg-slate-900 text-slate-200 cursor-pointer"
                        >
                          {isChecked ? (
                            <CheckSquare className="w-3.5 h-3.5 text-cyan-400" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-300" />
                          )}
                        </button>

                        {/* Top-end favorite toggle */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateAsset(asset.id, {
                              isFavorite: !asset.isFavorite,
                              updatedAt: new Date().toISOString(),
                            });
                          }}
                          aria-label={`Toggle favorite for ${asset.name}`}
                          className="absolute top-2 end-2 p-1 rounded-lg bg-slate-950/75 hover:bg-slate-900 cursor-pointer"
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              asset.isFavorite
                                ? 'text-rose-400 fill-rose-400'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>

                        <CategoryIcon category={asset.category} className="w-6 h-6" onDarkStage />
                        <span className="mt-1 text-[10px] font-mono uppercase tracking-wider text-slate-100 truncate max-w-full px-2">
                          {asset.category} · {asset.durationOrDimensions || asset.sizeLabel}
                        </span>
                      </div>

                      <h3
                        className="text-xs font-semibold text-[var(--cf-text-primary)] truncate"
                        title={asset.name}
                      >
                        {asset.name}
                      </h3>
                      <p className="text-[11px] text-[var(--cf-text-muted)] font-mono mt-0.5 truncate tabular-nums">
                        {asset.sizeLabel} · {asset.createdAt}
                      </p>

                      {asset.tags && asset.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {asset.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="px-1.5 py-0.5 rounded bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] text-[10px] text-[var(--cf-text-secondary)]"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 pt-2 border-t border-[var(--cf-border-subtle)] flex items-center justify-between gap-2 text-[10px] text-[var(--cf-text-muted)]">
                      {hasLinkedProject ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate('projects');
                          }}
                          title={`Open linked project: ${projSummary}`}
                          className="truncate text-[var(--cf-primary-text)] hover:underline cursor-pointer text-start"
                        >
                          {projSummary}
                        </button>
                      ) : (
                        <span className="truncate">{projSummary}</span>
                      )}
                      <span className="inline-flex items-center gap-1 font-mono shrink-0 text-[var(--cf-text-secondary)]">
                        {asset.storageFileId ? (
                          <>
                            <Cloud className="w-3 h-3 text-[var(--cf-info)]" />
                            <span>Cloud</span>
                          </>
                        ) : asset.localBlobKey ? (
                          <>
                            <HardDrive className="w-3 h-3 text-[var(--cf-primary)]" />
                            <span>Local</span>
                          </>
                        ) : (
                          <span>Sample</span>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={`${STUDIO_TOKENS.surfacePrimary} overflow-x-auto`}>
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-[var(--cf-border-subtle)] text-[10px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)] bg-[var(--cf-bg-inset)]">
                    <th className="py-2.5 px-3 w-8 text-start"></th>
                    <th className="py-2.5 px-3 text-start">Asset</th>
                    <th className="py-2.5 px-3 text-start">Size</th>
                    <th className="py-2.5 px-3 hidden sm:table-cell text-start">Storage</th>
                    <th className="py-2.5 px-3 hidden sm:table-cell text-start">Uploaded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cf-border-subtle)] text-xs">
                  {filteredAssets.map((asset) => {
                    const isSelected = selectedAsset?.id === asset.id;
                    const isChecked = bulkSelectedIds.includes(asset.id);
                    return (
                      <tr
                        key={asset.id}
                        onClick={() => {
                          setSelectedAssetId(asset.id);
                          setMobileInspectorOpen(true);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[var(--cf-primary-soft)]'
                            : 'hover:bg-[var(--cf-bg-surface)]'
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBulkSelect(asset.id);
                            }}
                            aria-label={`Select ${asset.name}`}
                            className="cursor-pointer"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-3.5 h-3.5 text-[var(--cf-primary)]" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-[var(--cf-text-muted)]" />
                            )}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 min-w-0 max-w-[200px]">
                          <div className="flex items-center gap-2 min-w-0">
                            <CategoryIcon category={asset.category} className="w-4 h-4 shrink-0" />
                            <span className="font-medium text-[var(--cf-text-primary)] truncate">
                              {asset.name}
                            </span>
                            {asset.isFavorite && (
                              <Heart className="w-3 h-3 text-rose-500 fill-rose-500 dark:text-rose-400 dark:fill-rose-400 shrink-0" />
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--cf-text-secondary)] whitespace-nowrap tabular-nums">
                          {asset.sizeLabel}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-[var(--cf-text-secondary)] hidden sm:table-cell whitespace-nowrap">
                          {asset.storageFileId
                            ? 'Private Cloud'
                            : asset.localBlobKey
                            ? 'IndexedDB'
                            : 'Sample'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--cf-text-muted)] hidden sm:table-cell whitespace-nowrap tabular-nums">
                          {asset.createdAt}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right File Details & Preview Inspector */}
        <aside
          className={`lg:col-span-4 xl:col-span-4 min-w-0 ${
            mobileInspectorOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <MediaInspectorPanel
            asset={selectedAsset}
            projects={projects}
            scripts={scripts}
            videoProjects={videoProjects}
            designs={designs}
            plannerItems={plannerItems}
            folders={folders}
            collections={collections}
            activeProjectId={activeProjectId}
            authUserId={authUser?.$id}
            onUpdateAsset={onUpdateAsset}
            onAssignAssetToProject={(assetId, projectId, sceneId) => {
              onAssignAssetToProject(assetId, projectId, sceneId);
              flashStatus('Linked asset to project / scene.');
            }}
            onDownloadAsset={handleDownloadSingleAsset}
            onGetCloudViewUrl={onGetCloudViewUrl}
            onUploadLocalToCloud={
              onUploadLocalAssetToCloud
                ? async (a) => {
                    try {
                      const uploaded = await onUploadLocalAssetToCloud(a);
                      if (uploaded) {
                        setSelectedAssetId(uploaded.id);
                        flashStatus(
                          `Uploaded local file "${a.name}" to Private Appwrite Storage.`
                        );
                      }
                    } catch (err) {
                      flashError(
                        err instanceof Error
                          ? err.message
                          : 'Cloud upload failed.'
                      );
                    }
                  }
                : undefined
            }
            onTrashAsset={(id) => {
              onTrashAssets([id]);
              flashStatus('Moved asset to Trash (can be restored anytime).');
            }}
            onRestoreAsset={(id) => {
              onRestoreAssets([id]);
              flashStatus('Restored asset from Trash.');
            }}
            onPermanentlyDeleteAsset={async (a) => {
              try {
                await onPermanentlyDeleteAsset(a);
                setBulkSelectedIds((prev) => prev.filter((id) => id !== a.id));
                flashStatus(`Permanently deleted "${a.name}" and cleaned up references.`);
              } catch (err) {
                flashError(
                  err instanceof Error
                    ? err.message
                    : 'Permanent deletion failed.'
                );
              }
            }}
            onOpenAiAssistant={(a) => {
              setSelectedAssetId(a.id);
              setAiModal({ open: true, tab: 'analyze' });
            }}
            onNavigate={onNavigate}
            onCloseMobile={() => setMobileInspectorOpen(false)}
          />
        </aside>
      </div>

      {/* Storage Management & Duplicate Detection Modal */}
      <MediaStorageAndDuplicatesModal
        open={storageModal.open}
        initialTab={storageModal.tab}
        assets={assets}
        projects={projects}
        onClose={() => setStorageModal((prev) => ({ ...prev, open: false }))}
        onInspectAsset={(assetId) => {
          setSelectedAssetId(assetId);
          setMobileInspectorOpen(true);
        }}
        onTrashAsset={(assetId) => {
          onTrashAssets([assetId]);
          flashStatus('Moved selected duplicate to Trash.');
        }}
      />

      {/* AI Media Assistant Modal */}
      <MediaAiAssistantModal
        open={aiModal.open}
        initialTab={aiModal.tab}
        selectedAsset={selectedAsset}
        assets={assets}
        projects={projects}
        folders={folders}
        collections={collections}
        language={language}
        onClose={() => setAiModal((prev) => ({ ...prev, open: false }))}
        onApplyAssetSuggestions={(assetId, patch, suggestedFolderName) => {
          let resolvedFolderId: string | undefined;
          if (suggestedFolderName) {
            const existingFolder = folders.find(
              (f) => f.name.toLowerCase() === suggestedFolderName.toLowerCase()
            );
            if (existingFolder) {
              resolvedFolderId = existingFolder.id;
            } else {
              const created = onCreateFolder(suggestedFolderName, null);
              resolvedFolderId = created.id;
            }
          }
          onUpdateAsset(assetId, {
            ...patch,
            ...(resolvedFolderId ? { folderId: resolvedFolderId } : {}),
          });
          flashStatus('Applied reviewed AI metadata suggestions to asset.');
        }}
        onLinkAssetToScene={(assetId, projectId, sceneId) => {
          onAssignAssetToProject(assetId, projectId, sceneId);
          flashStatus('Linked recommended asset to storyboard scene.');
        }}
      />
    </div>
  );
};
