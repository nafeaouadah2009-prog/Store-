import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Laptop,
  Loader2,
  LogIn,
  LogOut,
  MailCheck,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { AppwriteAuthUser } from '../../lib/appwriteClient';
import type {
  AccountDeletionCapability,
  AccountDeletionResult,
  AppwriteSessionInfo,
} from '../../types/creatorflow';
import {
  changeAppwritePassword,
  listActiveSessions,
  requestEmailVerification,
  requestPasswordRecovery,
  terminateAllSessions,
  terminateSessionById,
} from '../../services/appwriteAuthService';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import {
  STANDALONE_BACKEND_UNCONFIGURED_MESSAGE,
  isNativeBackendUnconfigured,
  parseJsonApiResponse,
  resolveApiUrl,
} from '../../lib/apiUrl';
import { isDeviceOnline } from '../../lib/networkStatus';

interface AuthSecuritySectionProps {
  authUser: AppwriteAuthUser | null;
  onOpenAuthModal?: () => void;
  onSignOut?: () => Promise<void>;
  onRefreshSession?: () => Promise<void>;
  onResetGuestLocalWorkspace?: () => void;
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
  onStatusMessage: (msg: string, tone?: 'success' | 'error') => void;
}

export const AuthSecuritySection: React.FC<AuthSecuritySectionProps> = ({
  authUser,
  onOpenAuthModal,
  onSignOut,
  onRefreshSession,
  onResetGuestLocalWorkspace,
  onDeleteOwnedCloudWorkspaceData,
  onDeleteFullAccount,
  onStatusMessage,
}) => {
  const [sessions, setSessions] = useState<AppwriteSessionInfo[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const [verifyLoading, setVerifyLoading] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [confirmTerminateSessionId, setConfirmTerminateSessionId] = useState<string | null>(null);
  const [confirmSignOutAll, setConfirmSignOutAll] = useState(false);

  // Account deletion & local reset states
  const [deletionCapability, setDeletionCapability] =
    useState<AccountDeletionCapability | null>(null);
  const [deleteScope, setDeleteScope] = useState<'cloud-data' | 'full-account' | null>(null);
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState('');
  const [deleteConfirmPhrase, setDeleteConfirmPhrase] = useState('');
  const [deleteStorageFilesToo, setDeleteStorageFilesToo] = useState(true);
  const [deleteLocalToo, setDeleteLocalToo] = useState(false);
  const [deleteRunning, setDeleteRunning] = useState(false);
  const [lastDeletionResult, setLastDeletionResult] = useState<AccountDeletionResult | null>(null);
  const [confirmGuestReset, setConfirmGuestReset] = useState(false);

  const loadSessions = async () => {
    if (!authUser) {
      setSessions([]);
      return;
    }
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const list = await listActiveSessions();
      setSessions(list);
    } catch (err) {
      setSessionsError(
        err instanceof Error ? err.message : 'Unable to retrieve active Appwrite sessions.'
      );
    } finally {
      setSessionsLoading(false);
    }
  };

  useEffect(() => {
    void loadSessions();
  }, [authUser?.$id]);

  useEffect(() => {
    let active = true;
    if (isNativeBackendUnconfigured()) {
      setDeletionCapability({
        serverAccountDeletionConfigured: false,
        canDeleteOwnedCloudData: Boolean(authUser),
        canDisableAccountClientSide: Boolean(authUser),
        requiredEnvVars: ['VITE_API_BASE_URL', 'APPWRITE_API_KEY'],
        note: STANDALONE_BACKEND_UNCONFIGURED_MESSAGE,
      });
      return () => {
        active = false;
      };
    }
    if (!isDeviceOnline()) {
      return () => {
        active = false;
      };
    }
    fetch(resolveApiUrl('/api/account/deletion-capability'))
      .then((res) =>
        res.ok ? parseJsonApiResponse<AccountDeletionCapability>(res) : null
      )
      .then((data: AccountDeletionCapability | null) => {
        if (active && data) setDeletionCapability(data);
      })
      .catch(() => {
        // Leave null if offline or endpoint returned HTML fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (newPassword.length < 8) {
      setPasswordFeedback({
        tone: 'error',
        text: 'New password must be at least 8 characters.',
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordFeedback({
        tone: 'error',
        text: 'New password and confirmation do not match.',
      });
      return;
    }
    setPasswordLoading(true);
    try {
      await changeAppwritePassword(newPassword, currentPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordFeedback({
        tone: 'success',
        text: 'Password updated securely via Appwrite Authentication.',
      });
      onStatusMessage('Account password updated.');
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Failed to change password.';
      setPasswordFeedback({ tone: 'error', text });
      onStatusMessage(text, 'error');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSendVerification = async () => {
    setVerifyLoading(true);
    try {
      await requestEmailVerification();
      onStatusMessage(
        'Email verification request sent to Appwrite Auth. Ensure SMTP/Messaging email delivery is enabled in your Appwrite Console.'
      );
    } catch (err) {
      onStatusMessage(
        err instanceof Error ? err.message : 'Failed to request email verification.',
        'error'
      );
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleSendRecovery = async () => {
    if (!authUser?.email) return;
    setRecoveryLoading(true);
    try {
      await requestPasswordRecovery(authUser.email);
      onStatusMessage(
        `Password recovery email requested for ${authUser.email}. Requires SMTP configured in Appwrite Console.`
      );
    } catch (err) {
      onStatusMessage(
        err instanceof Error ? err.message : 'Failed to send password reset email.',
        'error'
      );
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleTerminateSession = async (sessionId: string, isCurrent: boolean) => {
    try {
      await terminateSessionById(sessionId);
      setConfirmTerminateSessionId(null);
      if (isCurrent && onSignOut) {
        await onSignOut();
      } else {
        await loadSessions();
      }
      onStatusMessage(
        isCurrent
          ? 'Current session terminated. Switched to Guest Mode safely.'
          : 'Selected Appwrite session terminated.'
      );
    } catch (err) {
      onStatusMessage(
        err instanceof Error ? err.message : 'Failed to terminate session.',
        'error'
      );
    }
  };

  const handleSignOutAll = async () => {
    try {
      await terminateAllSessions();
      setConfirmSignOutAll(false);
      if (onSignOut) await onSignOut();
      setSessions([]);
      onStatusMessage('Signed out from all active Appwrite sessions. Local guest workspace preserved.');
    } catch (err) {
      onStatusMessage(
        err instanceof Error ? err.message : 'Failed to sign out from all sessions.',
        'error'
      );
    }
  };

  const handleExecuteDeletion = async () => {
    if (!authUser || !deleteScope) return;
    if (deleteConfirmPhrase.trim() !== 'DELETE MY ACCOUNT') {
      onStatusMessage('Type "DELETE MY ACCOUNT" exactly to confirm.', 'error');
      return;
    }
    if (deleteConfirmEmail.trim().toLowerCase() !== authUser.email.trim().toLowerCase()) {
      onStatusMessage('Entered email must match your signed-in account email.', 'error');
      return;
    }

    setDeleteRunning(true);
    try {
      let result: AccountDeletionResult;
      if (deleteScope === 'cloud-data' && onDeleteOwnedCloudWorkspaceData) {
        result = await onDeleteOwnedCloudWorkspaceData({
          alsoDeleteStorageFiles: deleteStorageFilesToo,
          alsoClearLocal: deleteLocalToo,
        });
      } else if (deleteScope === 'full-account' && onDeleteFullAccount) {
        result = await onDeleteFullAccount({
          confirmEmail: deleteConfirmEmail,
          confirmPhrase: deleteConfirmPhrase,
          alsoDeleteCloudData: true,
          alsoClearLocal: deleteLocalToo,
          fallbackDisableIfServerUnconfigured: false,
        });
      } else {
        throw new Error('Deletion handler is not available.');
      }
      setLastDeletionResult(result);
      setDeleteScope(null);
      setDeleteConfirmEmail('');
      setDeleteConfirmPhrase('');
      onStatusMessage('Confirmed data removal operation completed.');
    } catch (err) {
      onStatusMessage(
        err instanceof Error ? err.message : 'Deletion operation failed.',
        'error'
      );
    } finally {
      setDeleteRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--cf-border-subtle)] pb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
            Authentication &amp; Security Center
          </h3>
          <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
            Manage Appwrite Authentication, password security, email verification, active sessions, and safe data removal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {authUser && onRefreshSession && (
            <button
              type="button"
              onClick={() => {
                void onRefreshSession();
                void loadSessions();
              }}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <RefreshCw className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
              <span>Refresh Session</span>
            </button>
          )}
          {authUser && onSignOut ? (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center justify-center gap-1.5 rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] hover:opacity-90 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[var(--cf-danger-text)] transition-opacity cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          ) : (
            onOpenAuthModal && (
              <button type="button" onClick={onOpenAuthModal} className={STUDIO_TOKENS.btnPrimary}>
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In / Create Account</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Auth Status Summary */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck
              className={`h-5 w-5 shrink-0 mt-0.5 ${
                authUser ? 'text-[var(--cf-success)]' : 'text-[var(--cf-accent-text)]'
              }`}
            />
            <div>
              <p className="text-xs font-semibold text-[var(--cf-text-primary)]">
                {authUser ? 'Authenticated Appwrite Session' : 'Guest Mode (No Cloud Session)'}
              </p>
              <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5 leading-relaxed">
                {authUser
                  ? `Signed in as ${authUser.email}. Passwords and session tokens are never stored in browser localStorage.`
                  : 'Sign in with Appwrite Auth to manage passwords, email verification, and multi-device sessions.'}
              </p>
            </div>
          </div>

          {authUser && (
            <div className="flex flex-wrap items-center gap-2">
              {!authUser.emailVerification && (
                <button
                  type="button"
                  disabled={verifyLoading}
                  onClick={() => void handleSendVerification()}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  {verifyLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <MailCheck className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                  )}
                  <span>Send Verification Email</span>
                </button>
              )}
              <button
                type="button"
                disabled={recoveryLoading}
                onClick={() => void handleSendRecovery()}
                className={STUDIO_TOKENS.btnSecondary}
              >
                {recoveryLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <KeyRound className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                )}
                <span>Send Password Reset Link</span>
              </button>
            </div>
          )}
        </div>

        <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
          <strong className="text-[var(--cf-text-secondary)]">External setup note:</strong> Password recovery and email verification links are dispatched by Appwrite Auth and require an SMTP or Messaging email provider configured in your Appwrite Console. Two-factor authentication (2FA / MFA) is not enabled in this workspace build and is intentionally not mocked.
        </div>
      </div>

      {/* Password Change (Authenticated only) */}
      {authUser && (
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-4">
          <div>
            <h4 className="text-xs font-semibold text-[var(--cf-text-primary)]">
              Change Account Password
            </h4>
            <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
              Requires your current password. Verified directly by Appwrite Authentication.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="sec-current-pw" className={STUDIO_TOKENS.labelField}>
                Current Password
              </label>
              <input
                id="sec-current-pw"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={STUDIO_TOKENS.inputField}
                placeholder="Current password"
              />
            </div>
            <div>
              <label htmlFor="sec-new-pw" className={STUDIO_TOKENS.labelField}>
                New Password
              </label>
              <input
                id="sec-new-pw"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={STUDIO_TOKENS.inputField}
                placeholder="Min 8 characters"
              />
            </div>
            <div>
              <label htmlFor="sec-confirm-pw" className={STUDIO_TOKENS.labelField}>
                Confirm New Password
              </label>
              <input
                id="sec-confirm-pw"
                type="password"
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className={STUDIO_TOKENS.inputField}
                placeholder="Repeat new password"
              />
            </div>
          </div>

          {passwordFeedback && (
            <div
              role={passwordFeedback.tone === 'error' ? 'alert' : 'status'}
              className={`rounded-[var(--cf-radius-md)] px-3 py-2 text-xs border ${
                passwordFeedback.tone === 'error'
                  ? 'border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)]'
                  : 'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] text-[var(--cf-success-text)]'
              }`}
            >
              {passwordFeedback.text}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={passwordLoading || !currentPassword || !newPassword}
              onClick={(e) => void handlePasswordChange(e)}
              className={STUDIO_TOKENS.btnPrimary}
            >
              {passwordLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <KeyRound className="h-3.5 w-3.5" />
              )}
              <span>Update Password</span>
            </button>
          </div>
        </div>
      )}

      {/* Active Appwrite Sessions */}
      {authUser && (
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold text-[var(--cf-text-primary)]">
                Active Appwrite Sessions
              </h4>
              <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                Devices signed into your account. Session tokens and raw secrets are never displayed.
              </p>
            </div>
            {sessions.length > 0 && (
              <div>
                {confirmSignOutAll ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[var(--cf-danger-text)] font-medium">
                      End all sessions?
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleSignOutAll()}
                      className={STUDIO_TOKENS.btnDanger}
                    >
                      Confirm Sign Out All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmSignOutAll(false)}
                      className={STUDIO_TOKENS.btnSecondary}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSignOutAll(true)}
                    className="inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] hover:opacity-90 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-[var(--cf-danger-text)] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out All Devices</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {sessionsLoading ? (
            <div className="flex items-center gap-2 text-xs text-[var(--cf-text-muted)] py-3">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--cf-accent-text)]" />
              <span>Loading active Appwrite sessions...</span>
            </div>
          ) : sessionsError ? (
            <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3 text-xs text-[var(--cf-warning-text)]">
              {sessionsError}
            </div>
          ) : sessions.length === 0 ? (
            <p className="text-xs text-[var(--cf-text-muted)] py-2">
              No active session records returned.
            </p>
          ) : (
            <div className="space-y-2">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <Laptop className="h-4 w-4 text-[var(--cf-accent-text)] shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                          {s.clientName} on {s.osName} {s.osVersion}
                        </span>
                        {s.current && (
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-success-soft)] border border-[var(--cf-success-border)] text-[var(--cf-success-text)]">
                            Current Session
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--cf-text-muted)]">
                        Provider: {s.provider} · Region: {s.countryName} · Created:{' '}
                        {s.createdAt ? new Date(s.createdAt).toLocaleString() : 'Unknown'}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {confirmTerminateSessionId === s.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleTerminateSession(s.id, s.current)}
                          className={STUDIO_TOKENS.btnDanger}
                        >
                          Terminate
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTerminateSessionId(null)}
                          className={STUDIO_TOKENS.btnSecondary}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmTerminateSessionId(s.id)}
                        className={STUDIO_TOKENS.btnSecondary}
                      >
                        {s.current ? 'End Current' : 'Revoke'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Safe Account Deletion & Local Guest Reset */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-4 space-y-4">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="h-5 w-5 text-[var(--cf-danger)] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-[var(--cf-danger-text)]">
              {authUser
                ? 'Account Deletion & Cloud Data Removal'
                : 'Guest Mode Local Workspace Reset'}
            </h4>
            <p className="text-[11px] text-[var(--cf-text-secondary)] leading-relaxed">
              {authUser
                ? 'Local browser data (creatorflow_workspace_v2) and Appwrite Cloud data are stored separately. You can remove only your verified user-owned cloud records and files, or request permanent account removal.'
                : 'In Guest Mode, all data exists solely in this browser (localStorage key creatorflow_workspace_v2). Resetting restores default sample data locally without affecting any cloud account.'}
            </p>
          </div>
        </div>

        {authUser ? (
          <div className="space-y-3">
            {deletionCapability && (
              <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3 text-[11px] text-[var(--cf-text-secondary)] space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--cf-text-primary)]">
                  {deletionCapability.serverAccountDeletionConfigured ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cf-success)]" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-[var(--cf-warning)]" />
                  )}
                  <span>
                    Permanent Auth User Deletion:{' '}
                    {deletionCapability.serverAccountDeletionConfigured
                      ? 'Configured on Server'
                      : 'Requires Server APPWRITE_API_KEY (users.write)'}
                  </span>
                </div>
                <p className="text-[var(--cf-text-muted)]">{deletionCapability.note}</p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDeleteScope('cloud-data')}
                className="inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)] px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[var(--cf-danger-text)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete My Cloud Workspace Data</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteScope('full-account')}
                className={STUDIO_TOKENS.btnDanger}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>
                  {deletionCapability?.serverAccountDeletionConfigured
                    ? 'Permanently Delete Account & Data'
                    : 'Remove Cloud Data & Deactivate Account'}
                </span>
              </button>
            </div>

            {deleteScope && (
              <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-bg-elevated)] p-4 space-y-3">
                <p className="text-xs font-semibold text-[var(--cf-danger-text)]">
                  {deleteScope === 'cloud-data'
                    ? 'Confirm Permanent Deletion of Owned Cloud Workspace Records'
                    : 'Confirm Account & Cloud Data Removal'}
                </p>
                <p className="text-[11px] text-[var(--cf-text-muted)]">
                  Only records and files verified to belong to{' '}
                  <strong className="text-[var(--cf-text-primary)]">{authUser.email}</strong> will be deleted. No other account is ever affected.
                </p>

                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 min-h-[36px] text-xs text-[var(--cf-text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={deleteStorageFilesToo}
                      onChange={(e) => setDeleteStorageFilesToo(e.target.checked)}
                      className="h-4 w-4 accent-[var(--cf-danger)]"
                    />
                    <span>Also delete my owned binary files in Appwrite Storage (creatorflow_media)</span>
                  </label>
                  <label className="flex items-center gap-2.5 min-h-[36px] text-xs text-[var(--cf-text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={deleteLocalToo}
                      onChange={(e) => setDeleteLocalToo(e.target.checked)}
                      className="h-4 w-4 accent-[var(--cf-danger)]"
                    />
                    <span>Also clear local browser workspace (creatorflow_workspace_v2)</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={STUDIO_TOKENS.labelField}>
                      Confirm Account Email ({authUser.email})
                    </label>
                    <input
                      type="email"
                      value={deleteConfirmEmail}
                      onChange={(e) => setDeleteConfirmEmail(e.target.value)}
                      placeholder={authUser.email}
                      className={STUDIO_TOKENS.inputField}
                    />
                  </div>
                  <div>
                    <label className={STUDIO_TOKENS.labelField}>
                      Type <code className="text-[var(--cf-danger-text)]">DELETE MY ACCOUNT</code>
                    </label>
                    <input
                      type="text"
                      value={deleteConfirmPhrase}
                      onChange={(e) => setDeleteConfirmPhrase(e.target.value)}
                      placeholder="DELETE MY ACCOUNT"
                      className={STUDIO_TOKENS.inputField}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteScope(null);
                      setDeleteConfirmEmail('');
                      setDeleteConfirmPhrase('');
                    }}
                    className={STUDIO_TOKENS.btnGhost}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteRunning}
                    onClick={() => void handleExecuteDeletion()}
                    className={STUDIO_TOKENS.btnDanger}
                  >
                    {deleteRunning && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Confirm Permanent Removal</span>
                  </button>
                </div>
              </div>
            )}

            {lastDeletionResult && (
              <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] p-3 text-xs text-[var(--cf-success-text)] space-y-1">
                <p className="font-semibold">
                  Removal Summary ({new Date(lastDeletionResult.completedAt).toLocaleTimeString()})
                </p>
                <p className="tabular-nums">
                  Deleted cloud rows:{' '}
                  {Object.values(lastDeletionResult.deletedTablesSummary).reduce((a, b) => a + b, 0)}{' '}
                  · Deleted storage files: {lastDeletionResult.deletedStorageFiles} · Auth account removed:{' '}
                  {lastDeletionResult.authAccountDeleted
                    ? 'Yes'
                    : lastDeletionResult.authAccountDisabled
                    ? 'Deactivated'
                    : 'No'}
                </p>
                {lastDeletionResult.warnings.length > 0 && (
                  <p className="text-[11px] text-[var(--cf-warning-text)]">
                    Notes: {lastDeletionResult.warnings.join('; ')}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <div>
            {confirmGuestReset ? (
              <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-bg-elevated)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-[var(--cf-danger-text)] leading-relaxed">
                  Resetting local Guest Mode replaces current browser data with default sample projects. Export a JSON backup first if needed.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onResetGuestLocalWorkspace?.();
                      setConfirmGuestReset(false);
                    }}
                    className={STUDIO_TOKENS.btnDanger}
                  >
                    Confirm Local Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmGuestReset(false)}
                    className={STUDIO_TOKENS.btnSecondary}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmGuestReset(true)}
                className="inline-flex items-center gap-2 rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)] px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[var(--cf-danger-text)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Local Guest Workspace</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
