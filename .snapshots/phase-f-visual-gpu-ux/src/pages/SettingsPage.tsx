import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Cloud,
  CloudOff,
  Database,
  HardDrive,
  Info,
  Lock,
  RotateCcw,
  Save,
  Shield,
  Sliders,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type {
  AccountDeletionResult,
  AppwriteIdentityInfo,
  BackupHistoryEntry,
  CloudHealthReport,
  GuestCloudMergePreview,
  SettingsSectionId,
  SyncActivityEntry,
  SyncConflictResolution,
  UserSettings,
  ViewStateMode,
  WorkspaceBackupManifest,
} from '../types/creatorflow';
import type { AppwriteAuthUser } from '../lib/appwriteClient';
import type { SyncReport, WorkspaceSnapshot } from '../services/workspaceSyncService';
import type { ExtendedMediaAsset } from '../services/appwriteDatabaseService';
import type { AiProviderStatus, AiUsageRecord } from '../types/ai';
import { listLinkedIdentities } from '../services/appwriteAuthService';
import { normalizeUserSettings } from '../utils/settingsDataControlUtils';
import {
  ErrorState,
  LoadingSkeleton,
  ModalDialog,
  PageHeader,
  SearchInput,
} from '../components/ui';
import {
  resumeBlockedBackNavigation,
  useUnsavedBackGuard,
} from '../lib/androidBackHandler';
import { STUDIO_TOKENS } from '../styles/designTokens';
import { AccountProfileSection } from '../components/settings/AccountProfileSection';
import { AuthSecuritySection } from '../components/settings/AuthSecuritySection';
import { CloudSyncSection } from '../components/settings/CloudSyncSection';
import { DataManagementSection } from '../components/settings/DataManagementSection';
import { PrivacySection } from '../components/settings/PrivacySection';
import { WorkspacePreferencesSection } from '../components/settings/WorkspacePreferencesSection';
import { AiConfigurationSection } from '../components/settings/AiConfigurationSection';
import { StorageManagementSection } from '../components/settings/StorageManagementSection';
import { NotificationsSection } from '../components/settings/NotificationsSection';
import { AboutSection } from '../components/settings/AboutSection';
import { useI18n } from '../i18n';

interface SettingsSectionMeta {
  id: SettingsSectionId;
  group: 'Workspace' | 'Security & Cloud' | 'Data & Tools';
  label: string;
  desc: string;
  keywords: string[];
  icon: React.ReactNode;
  editableForm: boolean;
}

const SETTINGS_SECTIONS: SettingsSectionMeta[] = [
  {
    id: 'account-profile',
    group: 'Workspace',
    label: 'Account & Profile',
    desc: 'Identity, avatar & creator bio',
    keywords: ['profile', 'name', 'avatar', 'photo', 'email', 'bio', 'handle', 'niche', 'guest'],
    icon: <User className="h-4 w-4" />,
    editableForm: true,
  },
  {
    id: 'workspace-preferences',
    group: 'Workspace',
    label: 'Workspace Preferences',
    desc: 'Theme, RTL/LTR, dates & accessibility',
    keywords: ['theme', 'dark', 'light', 'system', 'arabic', 'rtl', 'ltr', 'language', 'timezone', 'date', 'time', 'calendar', 'accessibility', 'motion'],
    icon: <Sliders className="h-4 w-4" />,
    editableForm: true,
  },
  {
    id: 'notifications',
    group: 'Workspace',
    label: 'Notifications',
    desc: 'Reminders, alerts & browser channel',
    keywords: ['notifications', 'reminders', 'planner', 'publishing', 'review', 'browser', 'alerts'],
    icon: <Bell className="h-4 w-4" />,
    editableForm: true,
  },
  {
    id: 'auth-security',
    group: 'Security & Cloud',
    label: 'Authentication & Security',
    desc: 'Password, sessions & account removal',
    keywords: ['password', 'reset', 'recovery', 'verify', 'verification', 'sessions', 'sign out', 'delete account', 'security'],
    icon: <Shield className="h-4 w-4" />,
    editableForm: false,
  },
  {
    id: 'cloud-sync',
    group: 'Security & Cloud',
    label: 'Cloud & Synchronization',
    desc: 'Appwrite health, merge & conflicts',
    keywords: ['cloud', 'appwrite', 'sync', 'conflict', 'merge', 'connection', 'health', 'database', 'latency'],
    icon: <Cloud className="h-4 w-4" />,
    editableForm: false,
  },
  {
    id: 'privacy',
    group: 'Security & Cloud',
    label: 'Privacy',
    desc: 'Local vs remote data & preferences',
    keywords: ['privacy', 'local', 'remote', 'ai data', 'mask', 'transparency', 'services'],
    icon: <Lock className="h-4 w-4" />,
    editableForm: true,
  },
  {
    id: 'data-management',
    group: 'Data & Tools',
    label: 'Data Management',
    desc: 'JSON backups, CSV exports & restore',
    keywords: ['backup', 'restore', 'export', 'import', 'json', 'csv', 'data', 'history'],
    icon: <Database className="h-4 w-4" />,
    editableForm: false,
  },
  {
    id: 'storage-management',
    group: 'Data & Tools',
    label: 'Storage Management',
    desc: 'Media files, sizes & safe cleanup',
    keywords: ['storage', 'media', 'files', 'unused', 'large', 'bucket', 'creatorflow_media', 'cleanup'],
    icon: <HardDrive className="h-4 w-4" />,
    editableForm: false,
  },
  {
    id: 'ai-configuration',
    group: 'Data & Tools',
    label: 'AI Configuration',
    desc: 'Gemini status, model, tone & tokens',
    keywords: ['ai', 'gemini', 'model', 'tokens', 'usage', 'tone', 'context', 'rate limit'],
    icon: <Sparkles className="h-4 w-4" />,
    editableForm: true,
  },
  {
    id: 'about',
    group: 'Data & Tools',
    label: 'About CreatorFlow',
    desc: 'Version, architecture & principles',
    keywords: ['about', 'version', 'architecture', 'appwrite', 'modules'],
    icon: <Info className="h-4 w-4" />,
    editableForm: false,
  },
];

type SettingsCategoryId =
  | 'profile-workspace'
  | 'appearance-language'
  | 'ai-privacy'
  | 'account-sync'
  | 'backups-about';

const SETTINGS_CATEGORIES: Array<{
  id: SettingsCategoryId;
  enLabel: string;
  arLabel: string;
  sections: SettingsSectionId[];
}> = [
  {
    id: 'profile-workspace',
    enLabel: 'Profile & Workspace',
    arLabel: 'الملف الشخصي والتنبيهات',
    sections: ['account-profile', 'notifications'],
  },
  {
    id: 'appearance-language',
    enLabel: 'Appearance & Language',
    arLabel: 'المظهر واللغة',
    sections: ['workspace-preferences'],
  },
  {
    id: 'ai-privacy',
    enLabel: 'AI & Privacy',
    arLabel: 'الذكاء والخصوصية',
    sections: ['ai-configuration', 'privacy'],
  },
  {
    id: 'account-sync',
    enLabel: 'Account, Security & Sync',
    arLabel: 'الحساب والأمان والمزامنة',
    sections: ['auth-security', 'cloud-sync'],
  },
  {
    id: 'backups-about',
    enLabel: 'Backups & Diagnostics',
    arLabel: 'النسخ الاحتياطي وحول التطبيق',
    sections: ['data-management', 'storage-management', 'about'],
  },
];

const GROUP_ORDER: Array<SettingsSectionMeta['group']> = [
  'Workspace',
  'Security & Cloud',
  'Data & Tools',
];

export interface SettingsPageProps {
  settings: UserSettings;
  onUpdateSettings: (updated: UserSettings) => void;
  onRestoreSampleData: () => void;
  viewState: ViewStateMode;
  onResetViewState: () => void;
  authUser?: AppwriteAuthUser | null;
  onOpenAuthModal?: () => void;
  onSignOut?: () => Promise<void>;
  onRefreshSession?: () => Promise<void>;
  onUpdateAppwriteName?: (newName: string) => Promise<void>;
  onUploadAvatarFile?: (file: File) => Promise<{
    assetId?: string;
    storageFileId?: string;
    previewUrl: string;
  }>;
  onSyncWorkspaceToCloud?: () => Promise<SyncReport | null>;
  onLoadCloudWorkspace?: () => Promise<boolean>;
  onCheckCloudHealth?: () => Promise<CloudHealthReport>;
  cloudHealth?: CloudHealthReport | null;
  syncActivity?: SyncActivityEntry[];
  pendingSyncOpsCount?: number;
  lastSuccessfulSyncAt?: string | null;
  lastSyncAttemptAt?: string | null;
  lastSyncError?: string | null;
  onPreviewCloudMerge?: () => Promise<GuestCloudMergePreview | null>;
  mergePreview?: GuestCloudMergePreview | null;
  onApplyMergeWithResolutions?: (
    resolutions: Record<string, SyncConflictResolution>
  ) => Promise<void>;
  workspace?: WorkspaceSnapshot;
  backupHistory?: BackupHistoryEntry[];
  onRecordBackupHistory?: (entry: {
    action: BackupHistoryEntry['action'];
    fileName: string;
    summary: string;
    recordCount: number;
  }) => void;
  onRestoreBackup?: (manifest: WorkspaceBackupManifest, mode: 'replace' | 'merge') => void;
  onDownloadMediaAsset?: (asset: ExtendedMediaAsset) => Promise<void>;
  onDeleteMediaAsset?: (asset: ExtendedMediaAsset) => Promise<void>;
  onDeleteOwnedCloudWorkspaceData?: (opts: {
    alsoDeleteStorageFiles: boolean;
    alsoClearLocal: boolean;
  }) => Promise<AccountDeletionResult>;
  onDeleteFullAccount?: (opts: {
    confirmEmail: string;
    confirmPhrase: string;
    alsoDeleteCloudData: boolean;
    alsoClearLocal: boolean;
    fallbackDisableIfServerUnconfigured: boolean;
  }) => Promise<AccountDeletionResult>;
  aiProviderStatus?: AiProviderStatus | null;
  aiUsageRecords?: AiUsageRecord[];
  onRefreshAiStatus?: () => void;
  initialSection?: SettingsSectionId;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  onRestoreSampleData,
  viewState,
  onResetViewState,
  authUser = null,
  onOpenAuthModal,
  onSignOut,
  onRefreshSession,
  onUpdateAppwriteName,
  onUploadAvatarFile,
  onSyncWorkspaceToCloud,
  onCheckCloudHealth,
  cloudHealth = null,
  syncActivity = [],
  pendingSyncOpsCount = 0,
  lastSuccessfulSyncAt = null,
  lastSyncAttemptAt = null,
  lastSyncError = null,
  onPreviewCloudMerge,
  mergePreview = null,
  onApplyMergeWithResolutions,
  workspace,
  backupHistory = [],
  onRecordBackupHistory,
  onRestoreBackup,
  onDownloadMediaAsset,
  onDeleteMediaAsset,
  onDeleteOwnedCloudWorkspaceData,
  onDeleteFullAccount,
  aiProviderStatus = null,
  aiUsageRecords = [],
  onRefreshAiStatus,
  initialSection = 'account-profile',
}) => {
  const { isRtl, formatNumber, setLocale } = useI18n();
  const normalizedSettings = useMemo(() => normalizeUserSettings(settings), [settings]);
  const [formState, setFormState] = useState<UserSettings>(normalizedSettings);
  const [activeSection, setActiveSection] = useState<SettingsSectionId>(initialSection);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingSectionSwitch, setPendingSectionSwitch] = useState<SettingsSectionId | null>(null);
  const [showBackDiscardModal, setShowBackDiscardModal] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [syncRunning, setSyncRunning] = useState(false);
  const [identities, setIdentities] = useState<AppwriteIdentityInfo[]>([]);

  useEffect(() => {
    setFormState(normalizedSettings);
  }, [normalizedSettings]);

  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);

  useEffect(() => {
    if (!authUser) {
      setIdentities([]);
      return;
    }
    let active = true;
    listLinkedIdentities()
      .then((list) => {
        if (active) setIdentities(list);
      })
      .catch(() => {
        if (active) setIdentities([]);
      });
    return () => {
      active = false;
    };
  }, [authUser?.$id]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(formState) !== JSON.stringify(normalizedSettings),
    [formState, normalizedSettings]
  );

  useUnsavedBackGuard(hasUnsavedChanges, () => {
    setShowBackDiscardModal(true);
  });

  // Warn browser tab unload if user has unsaved Settings Center edits
  useEffect(() => {
    if (!hasUnsavedChanges || typeof window === 'undefined') return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsavedChanges]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SETTINGS_SECTIONS;
    return SETTINGS_SECTIONS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.desc.toLowerCase().includes(q) ||
        s.group.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.includes(q))
    );
  }, [searchQuery]);

  const groupedSections = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      group,
      items: filteredSections.filter((s) => s.group === group),
    })).filter((g) => g.items.length > 0);
  }, [filteredSections]);

  const showStatus = (text: string, tone: 'success' | 'error' = 'success') => {
    setStatusBanner({ text, tone });
  };

  const handleRequestSectionChange = (nextSection: SettingsSectionId) => {
    if (nextSection === activeSection) return;
    if (hasUnsavedChanges) {
      setPendingSectionSwitch(nextSection);
      return;
    }
    setActiveSection(nextSection);
  };

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    onUpdateSettings(formState);
    showStatus(
      authUser
        ? (isRtl ? 'تم حفظ الإعدادات محلياً ومزامنتها مع السحابة.' : 'Settings saved locally and queued for Appwrite user_settings synchronization.')
        : (isRtl ? 'تم حفظ الإعدادات في وضع الضيف المحلي وتطبيقها فوراً.' : 'Settings saved to Guest Mode local workspace (creatorflow_workspace_v2). Changes apply immediately.')
    );
    if (pendingSectionSwitch) {
      setActiveSection(pendingSectionSwitch);
      setPendingSectionSwitch(null);
    }
  };

  const handleCancelChanges = () => {
    setFormState(normalizedSettings);
    setLocale(normalizedSettings.localization.language);
    if (pendingSectionSwitch) {
      setActiveSection(pendingSectionSwitch);
      setPendingSectionSwitch(null);
    } else {
      showStatus(isRtl ? 'تم التراجع عن التغييرات غير المحفوظة.' : 'Unsaved changes discarded.');
    }
  };

  const handleRunHealthCheck = async () => {
    if (!onCheckCloudHealth) return;
    setCheckingHealth(true);
    try {
      await onCheckCloudHealth();
      showStatus('Live Appwrite Cloud health check completed.');
    } catch (err) {
      showStatus(
        err instanceof Error ? err.message : 'Unable to complete Appwrite health check.',
        'error'
      );
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleRunSyncNow = async (): Promise<SyncReport | null> => {
    if (!onSyncWorkspaceToCloud) return null;
    setSyncRunning(true);
    try {
      const report = await onSyncWorkspaceToCloud();
      if (report) {
        showStatus(
          `Appwrite Cloud sync verified: ${report.projectsSynced} projects, ${report.scenesSynced} scenes, ${report.assetsSynced} media records, ${report.ideasSynced} ideas synced. Local workspace preserved.`
        );
      }
      return report;
    } catch (err) {
      showStatus(
        err instanceof Error ? err.message : 'Unable to sync local workspace to Appwrite Cloud.',
        'error'
      );
      return null;
    } finally {
      setSyncRunning(false);
    }
  };

  const handleRunPreviewMerge = async (): Promise<GuestCloudMergePreview | null> => {
    if (!onPreviewCloudMerge) return null;
    setSyncRunning(true);
    try {
      const preview = await onPreviewCloudMerge();
      if (preview) {
        showStatus(
          `Merge preview loaded: ${preview.newFromCloud} cloud-only, ${preview.newFromLocal} local-only, ${preview.conflicts.length} conflict(s).`
        );
      }
      return preview;
    } catch (err) {
      showStatus(
        err instanceof Error ? err.message : 'Unable to preview cloud merge.',
        'error'
      );
      return null;
    } finally {
      setSyncRunning(false);
    }
  };

  const handleRunApplyMerge = async (
    resolutions: Record<string, SyncConflictResolution>
  ) => {
    if (!onApplyMergeWithResolutions) return;
    setSyncRunning(true);
    try {
      await onApplyMergeWithResolutions(resolutions);
      showStatus('Cloud merge and selected conflict resolutions applied safely.');
    } catch (err) {
      showStatus(
        err instanceof Error ? err.message : 'Failed to apply conflict resolutions.',
        'error'
      );
    } finally {
      setSyncRunning(false);
    }
  };

  const effectiveWorkspace: WorkspaceSnapshot = workspace || {
    projects: [],
    activeProjectId: '',
    ideas: [],
    plannerItems: [],
    mediaAssets: [],
    assistantMessages: [],
    settings: normalizedSettings,
  };

  const totalTrackedRecords =
    (effectiveWorkspace.projects?.length || 0) +
    (effectiveWorkspace.ideas?.length || 0) +
    (effectiveWorkspace.plannerItems?.length || 0) +
    (effectiveWorkspace.scripts?.length || 0) +
    (effectiveWorkspace.videoProjects?.length || 0) +
    (effectiveWorkspace.designs?.length || 0) +
    (effectiveWorkspace.reviewItems?.length || 0) +
    (effectiveWorkspace.publishingHistory?.length || 0) +
    (effectiveWorkspace.analyticsSnapshots?.length || 0);

  if (viewState === 'loading') {
    return (
      <div data-cf-ui="true" className="space-y-6 cf-animate-in">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (viewState === 'error') {
    return (
      <div data-cf-ui="true" className="space-y-6 cf-animate-in">
        <ErrorState
          title="Unable to load Account & Cloud Settings Center"
          message="This simulated error state verifies how Settings handles configuration read failures."
          onRetry={onResetViewState}
        />
      </div>
    );
  }

  const currentSectionMeta =
    SETTINGS_SECTIONS.find((s) => s.id === activeSection) || SETTINGS_SECTIONS[0];

  const themeLabel =
    normalizedSettings.appearance.theme === 'light'
      ? (isRtl ? 'فاتح' : 'Light')
      : normalizedSettings.appearance.theme === 'system'
      ? (isRtl ? 'تلقائي (النظام)' : 'System')
      : (isRtl ? 'داكن' : 'Dark');

  const directionLabel =
    normalizedSettings.localization.language === 'ar-SA'
      ? (isRtl ? 'العربية (RTL)' : 'Arabic (RTL)')
      : (isRtl ? 'الإنجليزية (LTR)' : 'English (LTR)');

  const activeCategory =
    SETTINGS_CATEGORIES.find((c) => c.sections.includes(activeSection)) ||
    SETTINGS_CATEGORIES[0];

  const localizedSectionLabel = (id: SettingsSectionId, fallback: string) => {
    if (!isRtl) return fallback;
    const map: Record<SettingsSectionId, string> = {
      'account-profile': 'الملف الشخصي',
      'workspace-preferences': 'المظهر واللغة',
      notifications: 'التنبيهات',
      'auth-security': 'الأمان والحساب',
      'cloud-sync': 'المزامنة السحابية',
      privacy: 'الخصوصية',
      'data-management': 'النسخ الاحتياطي والتصدير',
      'storage-management': 'إدارة التخزين',
      'ai-configuration': 'إعدادات الذكاء',
      about: 'حول التطبيق',
    };
    return map[id] || fallback;
  };

  return (
    <div data-cf-ui="true" className="space-y-5 cf-animate-in">
      {/* Page Header */}
      <PageHeader
        eyebrow={
          <>
            <Sliders className="h-3.5 w-3.5" />
            <span>
              {isRtl ? 'مركز الإعدادات والحساب · ' : 'Account, Cloud Settings & Data Control · '}
              {authUser
                ? (isRtl ? 'حساب سحابي متصل' : 'Appwrite Authenticated')
                : (isRtl ? 'وضع الضيف المحلي' : 'Guest Mode')}
            </span>
          </>
        }
        title={isRtl ? 'الإعدادات والحساب' : 'Settings & Account Center'}
        subtitle={
          isRtl
            ? 'إدارة ملفك الشخصي، المظهر، اللغة العربية، الخصوصية، المزامنة السحابية، والنسخ الاحتياطية.'
            : 'Manage your profile, appearance, language, security, Appwrite Cloud sync, backups, privacy, storage, and AI preferences.'
        }
        actions={
          <div className="w-full sm:w-64">
            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery('')}
              placeholder={isRtl ? 'ابحث في الإعدادات...' : 'Search settings...'}
              aria-label={isRtl ? 'بحث في الإعدادات' : 'Search settings'}
            />
          </div>
        }
      />

      {/* Honest Session & Persistence Status Strip */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--cf-text-secondary)]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--cf-text-primary)]">
            {authUser ? (
              <>
                <Cloud className="h-3.5 w-3.5 text-[var(--cf-success)]" />
                <span>{isRtl ? 'سحابة موثّقة' : 'Authenticated Cloud'}</span>
              </>
            ) : (
              <>
                <CloudOff className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                <span>{isRtl ? 'وضع الضيف (محلي فقط)' : 'Guest Mode (Local Only)'}</span>
              </>
            )}
          </span>
          <span className="text-[var(--cf-text-subtle)]">·</span>
          <span>
            {isRtl ? 'المظهر:' : 'Theme:'}{' '}
            <strong className="font-medium text-[var(--cf-text-primary)]">{themeLabel}</strong>
          </span>
          <span className="text-[var(--cf-text-subtle)]">·</span>
          <span>
            {isRtl ? 'الاتجاه:' : 'Layout:'}{' '}
            <strong className="font-medium text-[var(--cf-text-primary)]">{directionLabel}</strong>
          </span>
          <span className="text-[var(--cf-text-subtle)]">·</span>
          <span className="tabular-nums">
            <strong className="font-medium text-[var(--cf-text-primary)]">{formatNumber(totalTrackedRecords)}</strong>{' '}
            {isRtl ? 'سجلات' : 'records'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasUnsavedChanges ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--cf-warning-text)]">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>{isRtl ? 'تعديلات غير محفوظة' : 'Unsaved changes'}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[var(--cf-text-muted)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cf-success)]" />
              <span>{isRtl ? 'محفوظ' : 'Saved'}</span>
            </span>
          )}
        </div>
      </div>

      {/* Status Feedback Banner */}
      {statusBanner && (
        <div
          role={statusBanner.tone === 'error' ? 'alert' : 'status'}
          className={`rounded-[var(--cf-radius-md)] px-4 py-3 text-xs flex items-center justify-between gap-3 border ${
            statusBanner.tone === 'error'
              ? 'bg-[var(--cf-danger-soft)] border-[var(--cf-danger-border)] text-[var(--cf-danger-text)]'
              : 'bg-[var(--cf-success-soft)] border-[var(--cf-success-border)] text-[var(--cf-success-text)]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {statusBanner.tone === 'error' ? (
              <AlertTriangle className="h-4 w-4 text-[var(--cf-danger)] shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[var(--cf-success)] shrink-0" />
            )}
            <span className="leading-relaxed">{statusBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--cf-radius-xs)] opacity-75 hover:opacity-100 hover:bg-[var(--cf-bg-surface)] cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
            aria-label={isRtl ? 'إغلاق الإشعار' : 'Dismiss notification'}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Unsaved Changes Navigation Guard */}
      {pendingSectionSwitch && (
        <div
          role="alert"
          className="rounded-[var(--cf-radius-md)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--cf-warning-text)]"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[var(--cf-warning)] shrink-0" />
            <span>
              {isRtl
                ? 'لديك تعديلات غير محفوظة. احفظها أو تجاهلها قبل الانتقال.'
                : 'You have unsaved preference changes. Save or discard them before switching sections.'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSave()}
              className={STUDIO_TOKENS.btnPrimary}
            >
              {isRtl ? 'حفظ والانتقال' : 'Save & Switch'}
            </button>
            <button
              type="button"
              onClick={handleCancelChanges}
              className={STUDIO_TOKENS.btnSecondary}
            >
              {isRtl ? 'تجاهل والانتقال' : 'Discard &amp; Switch'}
            </button>
            <button
              type="button"
              onClick={() => setPendingSectionSwitch(null)}
              className={STUDIO_TOKENS.btnGhost}
            >
              {isRtl ? 'البقاء هنا' : 'Stay Here'}
            </button>
          </div>
        </div>
      )}

      {/* 5 Clear Tabbed Settings Categories */}
      {!searchQuery.trim() && (
        <div className="space-y-2.5">
          <nav
            aria-label={isRtl ? 'فئات الإعدادات' : 'Settings categories'}
            className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-1.5"
          >
            {SETTINGS_CATEGORIES.map((cat) => {
              const isCatActive = activeCategory.id === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleRequestSectionChange(cat.sections[0])}
                  className={`px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isCatActive
                      ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-xs'
                      : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]'
                  }`}
                >
                  {isRtl ? cat.arLabel : cat.enLabel}
                </button>
              );
            })}
          </nav>

          {activeCategory.sections.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {activeCategory.sections.map((secId) => {
                const secMeta = SETTINGS_SECTIONS.find((s) => s.id === secId);
                if (!secMeta) return null;
                const active = activeSection === secId;
                return (
                  <button
                    key={secId}
                    type="button"
                    onClick={() => handleRequestSectionChange(secId)}
                    className={`inline-flex items-center gap-2 px-3 py-2 min-h-[38px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                        : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    {secMeta.icon}
                    <span>{localizedSectionLabel(secMeta.id, secMeta.label)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Search Results Sidebar when Filtering, otherwise Clean Categorized View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {searchQuery.trim() && (
          <aside
            aria-label={isRtl ? 'نتائج البحث في الإعدادات' : 'Settings sections'}
            className="lg:col-span-3 space-y-3"
          >
            {groupedSections.length === 0 ? (
              <div className={`${STUDIO_TOKENS.surfacePrimary} p-4 text-xs text-[var(--cf-text-muted)] space-y-2.5`}>
                <p>{isRtl ? `لا توجد إعدادات تطابق "${searchQuery}".` : `No settings match "${searchQuery}".`}</p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  {isRtl ? 'مسح البحث' : 'Clear search'}
                </button>
              </div>
            ) : (
              groupedSections.map(({ group, items }) => (
                <div key={group} className="space-y-1">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)]">
                    {group}
                  </p>
                  {items.map((tab) => {
                    const isActive = activeSection === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => handleRequestSectionChange(tab.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[var(--cf-radius-md)] text-start transition-colors duration-150 cursor-pointer border focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                          isActive
                            ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                            : 'bg-transparent border-transparent text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)]'
                        }`}
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-[var(--cf-radius-sm)] shrink-0 bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)]">
                          {tab.icon}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{localizedSectionLabel(tab.id, tab.label)}</p>
                          <p className="text-[11px] text-[var(--cf-text-muted)] truncate">{tab.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </aside>
        )}

        {/* Active Settings Content Panel */}
        <form
          onSubmit={handleSave}
          className={`${searchQuery.trim() ? 'lg:col-span-9' : 'lg:col-span-12'} ${STUDIO_TOKENS.surfacePrimary} p-5 sm:p-6 space-y-6`}
        >
          {activeSection === 'account-profile' && (
            <AccountProfileSection
              formState={formState}
              onChangeFormState={setFormState}
              authUser={authUser}
              identities={identities}
              onOpenAuthModal={onOpenAuthModal}
              onUpdateAppwriteName={onUpdateAppwriteName}
              onUploadAvatarFile={onUploadAvatarFile}
              onStatusMessage={showStatus}
            />
          )}

          {activeSection === 'auth-security' && (
            <AuthSecuritySection
              authUser={authUser}
              onOpenAuthModal={onOpenAuthModal}
              onSignOut={onSignOut}
              onRefreshSession={onRefreshSession}
              onResetGuestLocalWorkspace={onRestoreSampleData}
              onDeleteOwnedCloudWorkspaceData={onDeleteOwnedCloudWorkspaceData}
              onDeleteFullAccount={onDeleteFullAccount}
              onStatusMessage={showStatus}
            />
          )}

          {activeSection === 'cloud-sync' && (
            <CloudSyncSection
              authUser={authUser}
              cloudHealth={cloudHealth}
              checkingHealth={checkingHealth}
              syncRunning={syncRunning}
              pendingOpsCount={pendingSyncOpsCount}
              lastSuccessfulSyncAt={lastSuccessfulSyncAt}
              lastSyncAttemptAt={lastSyncAttemptAt}
              lastSyncError={lastSyncError}
              syncActivity={syncActivity}
              mergePreview={mergePreview}
              onCheckConnection={handleRunHealthCheck}
              onSyncNow={handleRunSyncNow}
              onPreviewMerge={handleRunPreviewMerge}
              onApplyMergeWithResolutions={handleRunApplyMerge}
              onOpenAuthModal={onOpenAuthModal}
            />
          )}

          {activeSection === 'data-management' && (
            <DataManagementSection
              workspace={effectiveWorkspace}
              sourceMode={authUser ? 'authenticated' : 'guest'}
              accountLabel={authUser ? authUser.email : formState.profile.displayName || 'Guest'}
              backupHistory={backupHistory}
              onRecordBackupHistory={(entry) => onRecordBackupHistory?.(entry)}
              onRestoreBackup={(manifest, mode) => onRestoreBackup?.(manifest, mode)}
              onStatusMessage={showStatus}
            />
          )}

          {activeSection === 'privacy' && (
            <PrivacySection
              formState={formState}
              onChangeFormState={setFormState}
              authUser={authUser}
              aiProviderStatus={aiProviderStatus}
              totalTrackedRecords={totalTrackedRecords}
              mediaAssetCount={effectiveWorkspace.mediaAssets?.length || 0}
              onJumpToSection={(sec) => handleRequestSectionChange(sec)}
            />
          )}

          {activeSection === 'workspace-preferences' && (
            <WorkspacePreferencesSection
              formState={formState}
              onChangeFormState={setFormState}
            />
          )}

          {activeSection === 'ai-configuration' && (
            <AiConfigurationSection
              formState={formState}
              onChangeFormState={setFormState}
              aiProviderStatus={aiProviderStatus}
              aiUsageRecords={aiUsageRecords}
              onRefreshAiStatus={onRefreshAiStatus}
            />
          )}

          {activeSection === 'storage-management' && (
            <StorageManagementSection
              workspace={effectiveWorkspace}
              isAuthenticated={Boolean(authUser)}
              onDownloadMediaAsset={onDownloadMediaAsset}
              onDeleteMediaAsset={onDeleteMediaAsset}
              onStatusMessage={showStatus}
            />
          )}

          {activeSection === 'notifications' && (
            <NotificationsSection
              formState={formState}
              onChangeFormState={setFormState}
              onStatusMessage={showStatus}
            />
          )}

          {activeSection === 'about' && <AboutSection />}

          {/* Save / Cancel Footer for Preference Sections */}
          {(currentSectionMeta.editableForm || hasUnsavedChanges) && (
            <div className="pt-4 border-t border-[var(--cf-border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[var(--cf-text-muted)]">
                {hasUnsavedChanges ? (
                  <span className="text-[var(--cf-warning-text)] font-medium">
                    {isRtl
                      ? 'توجد تغييرات غير محفوظة — اضغط «حفظ التغييرات» لتطبيقها.'
                      : 'Unsaved changes pending — click Save Changes to apply.'}
                  </span>
                ) : (
                  <span>{isRtl ? 'جميع التفضيلات محفوظة.' : 'All preference changes are saved.'}</span>
                )}
              </div>
              <div className="flex items-center gap-2.5 self-end sm:self-auto">
                <button
                  type="button"
                  disabled={!hasUnsavedChanges}
                  onClick={handleCancelChanges}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isRtl ? 'إلغاء' : 'Cancel'}</span>
                </button>
                <button
                  type="submit"
                  disabled={!hasUnsavedChanges}
                  className={STUDIO_TOKENS.btnPrimary}
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isRtl ? 'حفظ التغييرات' : 'Save Changes'}</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>

      <ModalDialog
        isOpen={showBackDiscardModal}
        title="Unsaved Settings Changes"
        subtitle="You have unsaved edits in Settings. Save or discard them before leaving this page."
        onClose={() => setShowBackDiscardModal(false)}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowBackDiscardModal(false)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Keep Editing
            </button>
            <button
              type="button"
              onClick={() => {
                setFormState(normalizedSettings);
                setPendingSectionSwitch(null);
                setShowBackDiscardModal(false);
                void resumeBlockedBackNavigation();
              }}
              className={STUDIO_TOKENS.btnDanger}
            >
              Discard &amp; Go Back
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateSettings(formState);
                setPendingSectionSwitch(null);
                setShowBackDiscardModal(false);
                void resumeBlockedBackNavigation();
              }}
              className={STUDIO_TOKENS.btnPrimary}
            >
              Save &amp; Go Back
            </button>
          </>
        }
      >
        <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
          Changes in <strong>{currentSectionMeta.label}</strong> have not been saved yet.
        </p>
      </ModalDialog>
    </div>
  );
};
