import React from 'react';
import {
  Cloud,
  Download,
  EyeOff,
  HardDrive,
  Info,
  Lock,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AppwriteAuthUser } from '../../lib/appwriteClient';
import type {
  SettingsSectionId,
  UserSettings,
} from '../../types/creatorflow';
import type { AiProviderStatus } from '../../types/ai';
import { DEFAULT_PRIVACY_SETTINGS } from '../../utils/settingsDataControlUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface PrivacySectionProps {
  formState: UserSettings;
  onChangeFormState: (updater: (prev: UserSettings) => UserSettings) => void;
  authUser: AppwriteAuthUser | null;
  aiProviderStatus: AiProviderStatus | null;
  totalTrackedRecords: number;
  mediaAssetCount: number;
  onJumpToSection: (section: SettingsSectionId) => void;
}

export const PrivacySection: React.FC<PrivacySectionProps> = ({
  formState,
  onChangeFormState,
  authUser,
  aiProviderStatus,
  totalTrackedRecords,
  mediaAssetCount,
  onJumpToSection,
}) => {
  const privacy = formState.privacy || DEFAULT_PRIVACY_SETTINGS;

  const updatePrivacy = (patch: Partial<typeof privacy>) => {
    onChangeFormState((prev) => ({
      ...prev,
      privacy: {
        ...(prev.privacy || DEFAULT_PRIVACY_SETTINGS),
        ...patch,
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--cf-border-subtle)] pb-4">
        <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
          Privacy &amp; Data Transparency
        </h3>
        <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
          Understand where your workspace data is stored, what connected services receive, and control your privacy preferences.
        </p>
      </div>

      {/* Local vs Remote Storage Transparency */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
            <HardDrive className="h-4 w-4 text-[var(--cf-accent-text)]" />
            <span>Stored Locally in Your Browser</span>
          </div>
          <ul className="text-[11px] text-[var(--cf-text-muted)] space-y-1.5 list-disc ps-4 leading-relaxed">
            <li>
              Structured workspace snapshot in{' '}
              <code className="font-mono text-[var(--cf-text-primary)]">localStorage</code> key{' '}
              <code className="font-mono text-[var(--cf-accent-text)]">creatorflow_workspace_v2</code> ({totalTrackedRecords} structured records across active modules).
            </li>
            <li>
              Guest Mode media binaries (if uploaded without signing in) stored in browser IndexedDB on this device only.
            </li>
            <li>
              Sync ID mapping per Appwrite user ID for duplicate prevention. Passwords and server secrets are never stored in browser storage.
            </li>
          </ul>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
            <Cloud className="h-4 w-4 text-[var(--cf-primary)]" />
            <span>Stored Remotely (When Signed In)</span>
          </div>
          <ul className="text-[11px] text-[var(--cf-text-muted)] space-y-1.5 list-disc ps-4 leading-relaxed">
            <li>
              Appwrite Authentication manages your email, display name, password hash, and active sessions. Status:{' '}
              <strong className="font-medium text-[var(--cf-text-primary)]">
                {authUser ? `Signed in (${authUser.email})` : 'Not signed in (Guest Mode)'}
              </strong>.
            </li>
            <li>
              Appwrite TablesDB (<code className="font-mono text-[var(--cf-text-primary)]">creatorflow_db</code>) stores owner-scoped workspace rows across tables with Row Security restricted to your verified user ID.
            </li>
            <li>
              Appwrite Storage (<code className="font-mono text-[var(--cf-text-primary)]">creatorflow_media</code>) stores private uploaded media files ({mediaAssetCount} tracked assets in workspace) with owner-only file permissions.
            </li>
          </ul>
        </div>
      </div>

      {/* Connected Services & AI Data Handling */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
          <Sparkles className="h-4 w-4 text-[var(--cf-accent-text)]" />
          <span>Connected Services &amp; AI Data Handling</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
          <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3 space-y-1">
            <div className="font-semibold text-[var(--cf-text-primary)]">Appwrite Cloud (Backend)</div>
            <p className="text-[var(--cf-text-muted)] leading-relaxed">
              Receives workspace records and files only when you are authenticated and trigger saves, uploads, or synchronization.
            </p>
          </div>
          <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3 space-y-1">
            <div className="font-semibold text-[var(--cf-text-primary)]">
              Google Gemini API ({aiProviderStatus?.configured ? 'Server Configured' : 'Unconfigured'})
            </div>
            <p className="text-[var(--cf-text-muted)] leading-relaxed">
              When you invoke an AI assistant or studio tool, only the prompt and explicitly selected context scope are forwarded through CreatorFlow&apos;s server route to Gemini. CreatorFlow cannot directly delete prompts already processed by external AI providers.
            </p>
          </div>
        </div>
        <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-[11px] text-[var(--cf-text-muted)] flex items-start gap-2">
          <Info className="h-3.5 w-3.5 text-[var(--cf-accent-text)] shrink-0 mt-0.5" />
          <span>
            CreatorFlow does not claim external compliance certifications (such as SOC 2, ISO 27001, or HIPAA). No third-party social media APIs or ad trackers are connected.
          </span>
        </div>
      </div>

      {/* Privacy Preferences */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
          <span>Privacy Preferences</span>
        </h4>
        {[
          {
            key: 'includeProjectContextInAiByDefault' as const,
            title: 'Include Active Project Context in AI Requests by Default',
            desc: 'When disabled, AI tools omit linked scripts, scenes, and project details unless you explicitly enable them per request.',
          },
          {
            key: 'recordLocalAiUsageHistory' as const,
            title: 'Record Local AI Request Usage History',
            desc: 'Tracks request counts and token usage locally in your browser for transparent usage reporting.',
          },
          {
            key: 'autoSyncWhenAuthenticated' as const,
            title: 'Allow Background Cloud Sync of Settings While Signed In',
            desc: 'When enabled, saving workspace settings automatically synchronizes preferences to Appwrite user_settings.',
          },
          {
            key: 'maskIdentifiersInUi' as const,
            title: 'Mask Account Email & Identifiers in Settings Views',
            desc: 'Helpful when recording tutorials or sharing your screen inside CreatorFlow.',
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex items-center justify-between gap-4 p-3.5 min-h-[52px] rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] hover:border-[var(--cf-border-default)] transition-colors cursor-pointer"
          >
            <div>
              <p className="text-xs font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
                {item.key === 'maskIdentifiersInUi' && (
                  <EyeOff className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                )}
                <span>{item.title}</span>
              </p>
              <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5 leading-relaxed">
                {item.desc}
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(privacy[item.key])}
              onChange={(e) => updatePrivacy({ [item.key]: e.target.checked })}
              className="h-4 w-4 accent-[var(--cf-primary)] rounded cursor-pointer shrink-0"
            />
          </label>
        ))}
      </div>

      {/* Quick Data Control Actions */}
      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--cf-border-subtle)]">
        <button
          type="button"
          onClick={() => onJumpToSection('data-management')}
          className={STUDIO_TOKENS.btnSecondary}
        >
          <Download className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
          <span>Go to Data Export &amp; Backups</span>
        </button>
        <button
          type="button"
          onClick={() => onJumpToSection('auth-security')}
          className="inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] hover:opacity-90 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[var(--cf-danger-text)] cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Account &amp; Data Deletion Controls</span>
        </button>
      </div>
    </div>
  );
};
