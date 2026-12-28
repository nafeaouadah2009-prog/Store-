import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  LogIn,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import type { AppwriteAuthUser } from '../../lib/appwriteClient';
import type {
  AppwriteIdentityInfo,
  UserSettings,
} from '../../types/creatorflow';
import {
  maskIdentifier,
  validateAvatarImageFile,
} from '../../utils/settingsDataControlUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface AccountProfileSectionProps {
  formState: UserSettings;
  onChangeFormState: (updater: (prev: UserSettings) => UserSettings) => void;
  authUser: AppwriteAuthUser | null;
  identities: AppwriteIdentityInfo[];
  onOpenAuthModal?: () => void;
  onUpdateAppwriteName?: (newName: string) => Promise<void>;
  onUploadAvatarFile?: (file: File) => Promise<{
    assetId?: string;
    storageFileId?: string;
    previewUrl: string;
  }>;
  onStatusMessage: (msg: string, tone?: 'success' | 'error') => void;
}

export const AccountProfileSection: React.FC<AccountProfileSectionProps> = ({
  formState,
  onChangeFormState,
  authUser,
  identities,
  onOpenAuthModal,
  onUpdateAppwriteName,
  onUploadAvatarFile,
  onStatusMessage,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [syncingName, setSyncingName] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const maskIds = Boolean(formState.privacy?.maskIdentifiersInUi);

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLocalError(null);

    const validation = validateAvatarImageFile(file);
    if (!validation.ok) {
      setLocalError(validation.error);
      onStatusMessage(validation.error, 'error');
      return;
    }

    setUploadingAvatar(true);
    try {
      if (onUploadAvatarFile) {
        const result = await onUploadAvatarFile(file);
        onChangeFormState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            avatarAssetId: result.assetId ?? null,
            avatarStorageFileId: result.storageFileId ?? null,
            avatarPreviewUrl: result.previewUrl,
          },
        }));
        onStatusMessage(
          authUser
            ? 'Profile image uploaded to private Appwrite Storage (creatorflow_media). Click Save Changes to persist.'
            : 'Profile image loaded locally for Guest Mode. Click Save Changes to persist.'
        );
      } else {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read selected image file.'));
          reader.readAsDataURL(file);
        });
        onChangeFormState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            avatarPreviewUrl: dataUrl,
          },
        }));
        onStatusMessage('Profile image updated locally. Click Save Changes to apply.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to process profile image.';
      setLocalError(msg);
      onStatusMessage(msg, 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSyncNameToAppwrite = async () => {
    if (!authUser || !onUpdateAppwriteName) return;
    const trimmed = formState.profile.displayName.trim();
    if (!trimmed) {
      setLocalError('Display name cannot be empty.');
      return;
    }
    setLocalError(null);
    setSyncingName(true);
    try {
      await onUpdateAppwriteName(trimmed);
      onStatusMessage('Appwrite account display name updated.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update Appwrite display name.';
      setLocalError(msg);
      onStatusMessage(msg, 'error');
    } finally {
      setSyncingName(false);
    }
  };

  const providerList =
    identities.length > 0
      ? identities.map((i) => i.provider).join(', ')
      : authUser
      ? 'Email / Password (Appwrite Auth)'
      : 'None (Local Guest Session)';

  const registrationDate = authUser?.registration
    ? new Date(authUser.registration).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--cf-border-subtle)] pb-4">
        <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
          Account &amp; Profile
        </h3>
        <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
          Manage your creator identity, workspace profile image, and account details.
        </p>
      </div>

      {/* Account State Banner (Honest Guest vs Authenticated Identity) */}
      <div
        className={`rounded-[var(--cf-radius-md)] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          authUser
            ? 'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)]'
            : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)]'
        }`}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="relative shrink-0">
            {formState.profile.avatarPreviewUrl ? (
              <img
                src={formState.profile.avatarPreviewUrl}
                alt="Creator profile avatar"
                className="h-14 w-14 rounded-[var(--cf-radius-lg)] object-cover border border-[var(--cf-border-default)]"
              />
            ) : (
              <div className="h-14 w-14 rounded-[var(--cf-radius-lg)] bg-[var(--cf-primary-soft)] border border-[var(--cf-primary-border)] flex items-center justify-center text-[var(--cf-primary-text)]">
                <User className="h-6 w-6" />
              </div>
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[var(--cf-text-primary)]">
                {authUser
                  ? authUser.name || formState.profile.displayName || 'Authenticated Creator'
                  : 'Guest Mode Profile'}
              </span>
              <span
                className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-[var(--cf-radius-xs)] border ${
                  authUser
                    ? 'border-[var(--cf-success-border)] bg-[var(--cf-bg-elevated)] text-[var(--cf-success-text)]'
                    : 'border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] text-[var(--cf-info-text)]'
                }`}
              >
                {authUser ? 'Appwrite Account' : 'Local Guest Mode'}
              </span>
            </div>
            <p className="text-xs text-[var(--cf-text-secondary)] truncate">
              {authUser
                ? maskIdentifier(authUser.email, maskIds)
                : 'No cloud account signed in. Workspace stored locally in creatorflow_workspace_v2.'}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--cf-text-muted)]">
              <span>
                Provider:{' '}
                <strong className="font-medium text-[var(--cf-text-secondary)]">{providerList}</strong>
              </span>
              {registrationDate && (
                <span>
                  Created:{' '}
                  <strong className="font-medium text-[var(--cf-text-secondary)]">{registrationDate}</strong>
                </span>
              )}
              {authUser && (
                <span>
                  Email verification:{' '}
                  <strong
                    className={
                      authUser.emailVerification
                        ? 'text-[var(--cf-success-text)]'
                        : 'text-[var(--cf-warning-text)]'
                    }
                  >
                    {authUser.emailVerification ? 'Verified' : 'Unverified'}
                  </strong>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleAvatarSelected(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingAvatar}
            onClick={() => fileInputRef.current?.click()}
            className={STUDIO_TOKENS.btnSecondary}
          >
            {uploadingAvatar ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--cf-accent-text)]" />
            ) : (
              <Camera className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
            )}
            <span>{formState.profile.avatarPreviewUrl ? 'Change Photo' : 'Upload Photo'}</span>
          </button>
          {formState.profile.avatarPreviewUrl && (
            <button
              type="button"
              onClick={() =>
                onChangeFormState((prev) => ({
                  ...prev,
                  profile: {
                    ...prev.profile,
                    avatarAssetId: null,
                    avatarStorageFileId: null,
                    avatarPreviewUrl: null,
                  },
                }))
              }
              className={STUDIO_TOKENS.btnIcon}
              title="Remove profile image"
              aria-label="Remove profile image"
            >
              <Trash2 className="h-4 w-4 text-[var(--cf-danger)]" />
            </button>
          )}
          {!authUser && onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In / Register</span>
            </button>
          )}
        </div>
      </div>

      {localError && (
        <div
          role="alert"
          className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-danger-text)] flex items-center gap-2"
        >
          <AlertTriangle className="h-4 w-4 text-[var(--cf-danger)] shrink-0" />
          <span>{localError}</span>
        </div>
      )}

      {/* Editable Profile Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="profile-display-name" className={STUDIO_TOKENS.labelField}>
            Display Name
          </label>
          <div className="flex gap-2">
            <input
              id="profile-display-name"
              type="text"
              maxLength={128}
              value={formState.profile.displayName}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, displayName: e.target.value },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            />
            {authUser && onUpdateAppwriteName && (
              <button
                type="button"
                disabled={syncingName}
                onClick={() => void handleSyncNameToAppwrite()}
                className={STUDIO_TOKENS.btnTertiary}
                title="Update Appwrite Auth account name directly"
              >
                {syncingName ? 'Syncing...' : 'Sync Name'}
              </button>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="profile-handle" className={STUDIO_TOKENS.labelField}>
            Creator Handle
          </label>
          <input
            id="profile-handle"
            type="text"
            value={formState.profile.handle}
            onChange={(e) =>
              onChangeFormState((prev) => ({
                ...prev,
                profile: { ...prev.profile, handle: e.target.value },
              }))
            }
            className={STUDIO_TOKENS.inputField}
          />
        </div>

        <div>
          <label htmlFor="profile-role" className={STUDIO_TOKENS.labelField}>
            Role / Title
          </label>
          <input
            id="profile-role"
            type="text"
            value={formState.profile.roleTitle}
            onChange={(e) =>
              onChangeFormState((prev) => ({
                ...prev,
                profile: { ...prev.profile, roleTitle: e.target.value },
              }))
            }
            className={STUDIO_TOKENS.inputField}
          />
        </div>

        <div>
          <label htmlFor="profile-email" className={STUDIO_TOKENS.labelField}>
            {authUser ? 'Account Email (Managed by Appwrite Auth)' : 'Local Studio Contact Reference'}
          </label>
          {authUser ? (
            <div className="space-y-1">
              <div className="w-full min-h-[40px] rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3.5 py-2.5 text-sm text-[var(--cf-text-secondary)] flex items-center justify-between gap-2">
                <span className="truncate">{maskIdentifier(authUser.email, maskIds)}</span>
                {authUser.emailVerification ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--cf-success-text)] shrink-0">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-[var(--cf-warning-text)] shrink-0">
                    Unverified
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--cf-text-muted)]">
                Verified account email cannot be overwritten locally without completing Appwrite verification.
              </p>
            </div>
          ) : (
            <input
              id="profile-email"
              type="email"
              value={formState.profile.contactEmail}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, contactEmail: e.target.value },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            />
          )}
        </div>

        <div>
          <label htmlFor="account-workspace-name" className={STUDIO_TOKENS.labelField}>
            Workspace Studio Name
          </label>
          <input
            id="account-workspace-name"
            type="text"
            value={formState.account.workspaceName}
            onChange={(e) =>
              onChangeFormState((prev) => ({
                ...prev,
                account: { ...prev.account, workspaceName: e.target.value },
              }))
            }
            className={STUDIO_TOKENS.inputField}
          />
        </div>

        <div>
          <label htmlFor="profile-niche" className={STUDIO_TOKENS.labelField}>
            Primary Content Niche
          </label>
          <input
            id="profile-niche"
            type="text"
            value={formState.profile.primaryNiche}
            onChange={(e) =>
              onChangeFormState((prev) => ({
                ...prev,
                profile: { ...prev.profile, primaryNiche: e.target.value },
              }))
            }
            className={STUDIO_TOKENS.inputField}
          />
        </div>
      </div>

      <div>
        <label htmlFor="profile-bio" className={STUDIO_TOKENS.labelField}>
          Creator Editorial Bio
        </label>
        <textarea
          id="profile-bio"
          rows={3}
          value={formState.profile.bio}
          onChange={(e) =>
            onChangeFormState((prev) => ({
              ...prev,
              profile: { ...prev.profile, bio: e.target.value },
            }))
          }
          className={STUDIO_TOKENS.inputField}
        />
      </div>

      <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] p-3.5 text-xs text-[var(--cf-text-muted)] flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 text-[var(--cf-accent-text)] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {authUser
            ? 'Authenticated profile edits synchronize to Appwrite user_settings when saved, and your display name can be pushed directly to Appwrite Auth. Profile photo uploads are validated (PNG/JPEG/WebP under 5 MB) and stored privately.'
            : 'In Guest Mode, profile fields remain strictly on this browser in creatorflow_workspace_v2 until you choose to sign in and sync.'}
        </p>
      </div>
    </div>
  );
};
