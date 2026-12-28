import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Chrome,
  CloudUpload,
  Copy,
  DownloadCloud,
  Info,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { ModalDialog } from '../ui/ModalDialog';
import {
  getAppwriteConfigStatus,
  isRunningInEmbeddedIframe,
  type AppwriteAuthUser,
} from '../../lib/appwriteClient';
import {
  completeEmailVerification,
  completePasswordRecovery,
  requestPasswordRecovery,
  signInWithEmail,
  signUpWithEmail,
  startGoogleOAuthFlow,
} from '../../services/appwriteAuthService';
import type { SyncReport } from '../../services/workspaceSyncService';
import type { GuestCloudMergePreview } from '../../types/creatorflow';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AppwriteAuthUser | null;
  onAuthSuccess: (user: AppwriteAuthUser) => void;
  onSignOut: () => Promise<void>;
  onSyncWorkspaceToCloud?: () => Promise<SyncReport | null>;
  onLoadCloudWorkspace?: () => Promise<boolean>;
  onPreviewCloudMerge?: () => Promise<GuestCloudMergePreview | null>;
  onOpenCloudSyncSettings?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onAuthSuccess,
  onSignOut,
  onSyncWorkspaceToCloud,
  onLoadCloudWorkspace,
  onPreviewCloudMerge,
  onOpenCloudSyncSettings,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup' | 'recovery' | 'complete-recovery'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryParams, setRecoveryParams] = useState<{ userId: string; secret: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [mergePreview, setMergePreview] = useState<GuestCloudMergePreview | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [autoOpenedForCallback, setAutoOpenedForCallback] = useState(false);

  const configStatus = getAppwriteConfigStatus();
  const inEmbeddedIframe = isRunningInEmbeddedIframe();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const authError = params.get('auth_error');
    const authAction = params.get('auth_action');
    const userId = params.get('userId');
    const secret = params.get('secret');

    let shouldScrub = false;

    if (authError) {
      setErrorMsg(
        'Appwrite OAuth sign-in did not complete. Please try again or use Email/Password.'
      );
      setAutoOpenedForCallback(true);
      params.delete('auth_error');
      shouldScrub = true;
    }

    if (authAction === 'recovery' && userId && secret) {
      setRecoveryParams({ userId, secret });
      setMode('complete-recovery');
      setAutoOpenedForCallback(true);
      params.delete('auth_action');
      params.delete('userId');
      params.delete('secret');
      shouldScrub = true;
    } else if (authAction === 'verify' && userId && secret) {
      setAutoOpenedForCallback(true);
      params.delete('auth_action');
      params.delete('userId');
      params.delete('secret');
      shouldScrub = true;
      void completeEmailVerification(userId, secret)
        .then(() => {
          setSuccessMsg(
            'Your email address has been verified with Appwrite Authentication.'
          );
        })
        .catch((err) => {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Unable to complete email verification. The link may have expired.'
          );
        });
    }

    if (shouldScrub) {
      const cleanedSearch = params.toString();
      const nextUrl =
        window.location.pathname +
        (cleanedSearch ? `?${cleanedSearch}` : '') +
        window.location.hash;
      window.history.replaceState(null, '', nextUrl);
    }
  }, [isOpen]);

  const effectiveIsOpen = isOpen || autoOpenedForCallback;

  const handleModalClose = () => {
    setAutoOpenedForCallback(false);
    setPassword('');
    setConfirmPassword('');
    onClose();
  };

  const resetMessages = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleModeSwitch = (nextMode: 'signin' | 'signup' | 'recovery') => {
    setMode(nextMode);
    setPassword('');
    setConfirmPassword('');
    resetMessages();
  };

  const handleCopyStandaloneUrl = async () => {
    if (!configStatus.redirectUrl) return;
    try {
      await navigator.clipboard.writeText(configStatus.redirectUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 3000);
    } catch {
      setErrorMsg(`Copy this URL to open in a standalone tab: ${configStatus.redirectUrl}`);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!configStatus.isConfigured) {
      setErrorMsg(configStatus.diagnosticMessage);
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Please enter both an email address and password.');
      return;
    }

    if (mode === 'signup' && password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long for Appwrite Auth.');
      return;
    }

    setLoading(true);
    try {
      const user =
        mode === 'signin'
          ? await signInWithEmail(trimmedEmail, password)
          : await signUpWithEmail(trimmedEmail, password, displayName);

      onAuthSuccess(user);
      setSuccessMsg(
        mode === 'signin'
          ? `Signed in as ${user.email}. Your local guest workspace (creatorflow_workspace_v2) remains untouched.`
          : `Account created and signed in as ${user.email}. Your local workspace data in creatorflow_workspace_v2 was preserved.`
      );
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'An unexpected authentication error occurred.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRequestRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!configStatus.isConfigured) {
      setErrorMsg(configStatus.diagnosticMessage);
      return;
    }
    setLoading(true);
    try {
      await requestPasswordRecovery(email);
      setSuccessMsg(
        'Password recovery request submitted to Appwrite Auth. If an account exists and SMTP email delivery is configured in your Appwrite Console, a reset link will be sent to that address.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to send password recovery email.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!recoveryParams) {
      setErrorMsg('Recovery verification parameters are missing.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('New password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await completePasswordRecovery(recoveryParams.userId, recoveryParams.secret, password);
      setRecoveryParams(null);
      setPassword('');
      setConfirmPassword('');
      setMode('signin');
      setSuccessMsg('Password updated successfully. You can now sign in with your new password.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete password recovery.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    resetMessages();
    setOauthLoading(true);
    try {
      startGoogleOAuthFlow();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to start Google OAuth flow.'
      );
      setOauthLoading(false);
    }
  };

  const handlePreviewMerge = async () => {
    if (!onPreviewCloudMerge) return;
    resetMessages();
    setSyncLoading(true);
    try {
      const preview = await onPreviewCloudMerge();
      setMergePreview(preview);
      if (preview) {
        setSuccessMsg(
          `Merge preview ready: ${preview.newFromCloud} cloud-only item(s), ${preview.newFromLocal} local-only item(s), ${preview.matchedDuplicatesPrevented} duplicate(s) prevented, ${preview.conflicts.length} conflict(s) detected.`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to preview cloud merge.'
      );
    } finally {
      setSyncLoading(false);
    }
  };

  const handleSyncToCloud = async () => {
    if (!onSyncWorkspaceToCloud) return;
    resetMessages();
    setSyncLoading(true);
    try {
      const report = await onSyncWorkspaceToCloud();
      if (report) {
        setSuccessMsg(
          `Synced ${report.projectsSynced} projects, ${report.scenesSynced} scenes, ${report.assetsSynced} media records, ${report.ideasSynced} ideas, and settings to Appwrite Cloud. Local storage remains preserved.`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to sync workspace to Appwrite Cloud.'
      );
    } finally {
      setSyncLoading(false);
    }
  };

  const handleLoadFromCloud = async () => {
    if (!onLoadCloudWorkspace) return;
    resetMessages();
    setSyncLoading(true);
    try {
      const loaded = await onLoadCloudWorkspace();
      if (loaded) {
        setSuccessMsg('Loaded and merged your saved projects and preferences from Appwrite Cloud.');
      } else {
        setSuccessMsg(
          'No cloud projects found yet for this account. Click "Sync Local Workspace to Cloud" to upload your current workspace safely.'
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to load workspace from Appwrite Cloud.'
      );
    } finally {
      setSyncLoading(false);
    }
  };

  const handleSignOutClick = async () => {
    resetMessages();
    setLoading(true);
    try {
      await onSignOut();
      setMergePreview(null);
      setSuccessMsg(
        'Signed out of Appwrite session. Guest mode and your local workspace data remain active.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to sign out.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalDialog
      isOpen={effectiveIsOpen}
      onClose={handleModalClose}
      title={currentUser ? 'CreatorFlow Account Session' : 'Sign In to CreatorFlow'}
      subtitle={
        currentUser
          ? 'Manage your authenticated Appwrite Cloud session. Local browser workspace data remains intact.'
          : 'Authenticate with Appwrite Auth or continue working in Local Guest Mode at any time.'
      }
    >
      <div data-cf-ui="true" className="space-y-5">
        {!configStatus.isConfigured && (
          <div
            role="alert"
            className="rounded-[var(--cf-radius-md)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-4 space-y-2"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-warning-text)]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Appwrite Environment Not Configured</span>
            </div>
            <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
              {configStatus.diagnosticMessage}
            </p>
          </div>
        )}

        {currentUser ? (
          <div className="space-y-4">
            <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] p-4 flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[var(--cf-success-text)] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-semibold text-[var(--cf-success-text)]">
                  Authenticated Appwrite Session Active
                </p>
                <p className="text-sm font-semibold text-[var(--cf-text-primary)] truncate">
                  {currentUser.name ? `${currentUser.name} (${currentUser.email})` : currentUser.email}
                </p>
                <p className="text-[11px] text-[var(--cf-text-secondary)]">
                  Email status:{' '}
                  <span
                    className={
                      currentUser.emailVerification
                        ? 'text-[var(--cf-success-text)] font-medium'
                        : 'text-[var(--cf-warning-text)] font-medium'
                    }
                  >
                    {currentUser.emailVerification ? 'Verified' : 'Unverified'}
                  </span>
                </p>
              </div>
            </div>

            <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] p-4 text-xs text-[var(--cf-text-secondary)] space-y-2.5">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--cf-info-text)]">
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>Appwrite Cloud Sync &amp; Guest Data Protection</span>
              </div>
              <p className="text-[var(--cf-text-muted)] leading-relaxed">
                Your local workspace (<code className="font-mono text-[var(--cf-text-primary)]">creatorflow_workspace_v2</code>) is never deleted on sign-in, sign-out, or sync failure. Preview local vs. cloud differences or run idempotent sync below.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {onPreviewCloudMerge && (
                  <button
                    type="button"
                    disabled={syncLoading || loading}
                    onClick={() => void handlePreviewMerge()}
                    className={STUDIO_TOKENS.btnSecondary}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncLoading ? 'animate-spin' : ''}`} />
                    <span>Preview Cloud Merge</span>
                  </button>
                )}

                {onSyncWorkspaceToCloud && (
                  <button
                    type="button"
                    disabled={syncLoading || loading}
                    onClick={() => void handleSyncToCloud()}
                    className={STUDIO_TOKENS.btnPrimary}
                  >
                    {syncLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CloudUpload className="h-3.5 w-3.5" />
                    )}
                    <span>Sync Local Workspace to Cloud</span>
                  </button>
                )}

                {onLoadCloudWorkspace && (
                  <button
                    type="button"
                    disabled={syncLoading || loading}
                    onClick={() => void handleLoadFromCloud()}
                    className={STUDIO_TOKENS.btnSecondary}
                  >
                    <DownloadCloud className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                    <span>Load &amp; Merge Cloud</span>
                  </button>
                )}
              </div>

              {mergePreview && (
                <div className="mt-2 rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-1.5 text-[11px]">
                  <div className="flex flex-wrap gap-3 text-[var(--cf-text-secondary)]">
                    <span>Local projects: <strong className="font-mono tabular-nums text-[var(--cf-text-primary)]">{mergePreview.localCounts.projects ?? 0}</strong></span>
                    <span>Cloud projects: <strong className="font-mono tabular-nums text-[var(--cf-text-primary)]">{mergePreview.cloudCounts.projects ?? 0}</strong></span>
                    <span>Duplicates prevented: <strong className="font-mono tabular-nums text-[var(--cf-success-text)]">{mergePreview.matchedDuplicatesPrevented}</strong></span>
                    <span>Conflicts: <strong className={`font-mono tabular-nums ${mergePreview.conflicts.length > 0 ? 'text-[var(--cf-warning-text)]' : 'text-[var(--cf-success-text)]'}`}>{mergePreview.conflicts.length}</strong></span>
                  </div>
                  {mergePreview.conflicts.length > 0 && onOpenCloudSyncSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        handleModalClose();
                        onOpenCloudSyncSettings();
                      }}
                      className="text-[var(--cf-primary-text)] hover:underline font-semibold cursor-pointer"
                    >
                      Review &amp; Resolve Conflicts in Cloud &amp; Sync Settings
                    </button>
                  )}
                </div>
              )}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-danger-text)]"
              >
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-success-text)]"
              >
                {successMsg}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--cf-border-subtle)]">
              <button
                type="button"
                onClick={handleModalClose}
                className={STUDIO_TOKENS.btnGhost}
              >
                Continue to Studio
              </button>
              <button
                type="button"
                disabled={loading || syncLoading}
                onClick={handleSignOutClick}
                className="inline-flex items-center justify-center gap-2 rounded-[var(--cf-radius-md)] bg-[var(--cf-danger-soft)] hover:bg-[var(--cf-danger)] border border-[var(--cf-danger-border)] px-4 py-2 text-xs font-semibold text-[var(--cf-danger-text)] hover:text-white transition-colors min-h-[40px] cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" />
                )}
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : mode === 'complete-recovery' ? (
          <form onSubmit={handleCompleteRecovery} className="space-y-4">
            <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] p-3.5 text-xs text-[var(--cf-info-text)]">
              Enter a new password to complete your Appwrite password recovery request.
            </div>
            <div>
              <label htmlFor="auth-recovery-new-pw" className={STUDIO_TOKENS.labelField}>
                New Password
              </label>
              <input
                id="auth-recovery-new-pw"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label htmlFor="auth-recovery-confirm-pw" className={STUDIO_TOKENS.labelField}>
                Confirm New Password
              </label>
              <input
                id="auth-recovery-confirm-pw"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            {errorMsg && (
              <div role="alert" className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-danger-text)]">
                {errorMsg}
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleModeSwitch('signin')}
                className={STUDIO_TOKENS.btnGhost}
              >
                Back to Sign In
              </button>
              <button
                type="submit"
                disabled={loading}
                className={STUDIO_TOKENS.btnPrimary}
              >
                {loading ? 'Updating Password...' : 'Set New Password'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div
              className="grid grid-cols-3 gap-1 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] p-1 border border-[var(--cf-border-subtle)]"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => handleModeSwitch('signin')}
                className={`flex items-center justify-center gap-1.5 rounded-[var(--cf-radius-sm)] py-2 min-h-[36px] text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                  mode === 'signin'
                    ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] border border-[var(--cf-border-subtle)] shadow-[var(--cf-shadow-xs)]'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] border border-transparent'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => handleModeSwitch('signup')}
                className={`flex items-center justify-center gap-1.5 rounded-[var(--cf-radius-sm)] py-2 min-h-[36px] text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                  mode === 'signup'
                    ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] border border-[var(--cf-border-subtle)] shadow-[var(--cf-shadow-xs)]'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] border border-transparent'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Create</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'recovery'}
                onClick={() => handleModeSwitch('recovery')}
                className={`flex items-center justify-center gap-1.5 rounded-[var(--cf-radius-sm)] py-2 min-h-[36px] text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                  mode === 'recovery'
                    ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] border border-[var(--cf-border-subtle)] shadow-[var(--cf-shadow-xs)]'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] border border-transparent'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {mode === 'recovery' ? (
              <form onSubmit={handleRequestRecovery} className="space-y-3.5">
                <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                  Request a password reset email through Appwrite Authentication. Delivery requires an active SMTP or Messaging email provider configured in your Appwrite Console.
                </p>
                <div>
                  <label htmlFor="auth-recovery-email" className={STUDIO_TOKENS.labelField}>
                    Account Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none h-4 w-4 text-[var(--cf-text-muted)] absolute start-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-recovery-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="creator@studio.example"
                      className={`${STUDIO_TOKENS.inputField} ps-10`}
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div role="alert" className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-danger-text)] flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {successMsg && (
                  <div role="status" className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-success-text)] flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !configStatus.isConfigured}
                  className={`${STUDIO_TOKENS.btnPrimary} w-full`}
                >
                  {loading ? 'Sending Reset Link...' : 'Send Password Recovery Email'}
                </button>
              </form>
            ) : (
              <>
                <form onSubmit={handleEmailAuth} className="space-y-3.5">
                  {mode === 'signup' && (
                    <div>
                      <label htmlFor="auth-name-input" className={STUDIO_TOKENS.labelField}>
                        Display Name
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none h-4 w-4 text-[var(--cf-text-muted)] absolute start-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="auth-name-input"
                          type="text"
                          autoComplete="name"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Your creator or studio name"
                          className={`${STUDIO_TOKENS.inputField} ps-10`}
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email-input" className={STUDIO_TOKENS.labelField}>
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none h-4 w-4 text-[var(--cf-text-muted)] absolute start-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-email-input"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="creator@studio.example"
                        className={`${STUDIO_TOKENS.inputField} ps-10`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="auth-password-input" className={STUDIO_TOKENS.labelField}>
                      Password
                    </label>
                    <div className="relative">
                      <KeyRound className="pointer-events-none h-4 w-4 text-[var(--cf-text-muted)] absolute start-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="auth-password-input"
                        type="password"
                        required
                        minLength={8}
                        autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className={`${STUDIO_TOKENS.inputField} ps-10`}
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <div role="alert" className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-danger-text)] flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {successMsg && (
                    <div role="status" className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-success-text)] flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || oauthLoading || !configStatus.isConfigured}
                    className={`${STUDIO_TOKENS.btnPrimary} w-full`}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{mode === 'signin' ? 'Signing In...' : 'Creating Account...'}</span>
                      </>
                    ) : (
                      <span>
                        {mode === 'signin' ? 'Sign In with Email' : 'Create Studio Account'}
                      </span>
                    )}
                  </button>
                </form>

                <div className="relative flex py-1 items-center">
                  <div className="grow border-t border-[var(--cf-border-subtle)]" />
                  <span className="shrink mx-3 text-[11px] font-medium text-[var(--cf-text-muted)]">
                    Or OAuth Provider
                  </span>
                  <div className="grow border-t border-[var(--cf-border-subtle)]" />
                </div>

                <button
                  type="button"
                  disabled={loading || oauthLoading || !configStatus.isConfigured}
                  onClick={handleGoogleSignIn}
                  className={`${STUDIO_TOKENS.btnSecondary} w-full`}
                >
                  {oauthLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--cf-accent-text)]" />
                  ) : (
                    <Chrome className="h-4 w-4 text-[var(--cf-accent-text)]" />
                  )}
                  <span>Continue with Google (Appwrite OAuth2)</span>
                </button>

                {inEmbeddedIframe && (
                  <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] p-3 text-[11px] text-[var(--cf-text-muted)] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--cf-text-primary)]">
                        Embedded Preview Iframe Notice
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyStandaloneUrl}
                        className="inline-flex items-center gap-1 text-[var(--cf-primary-text)] hover:underline font-semibold cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedUrl ? 'Copied Redirect URL' : 'Copy Standalone URL'}</span>
                      </button>
                    </div>
                    <p className="leading-relaxed">
                      Email/Password sign-in works directly inside this preview. For Google OAuth redirect testing, open the standalone app URL (<code className="font-mono text-[var(--cf-text-secondary)]">{configStatus.redirectUrl || 'current origin'}</code>) in a top-level browser tab.
                    </p>
                  </div>
                )}
              </>
            )}

            <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] p-3 text-[11px] text-[var(--cf-text-muted)] leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span>
                Signing in does not overwrite or auto-delete your local <code className="font-mono text-[var(--cf-text-primary)]">creatorflow_workspace_v2</code> projects.
              </span>
              <button
                type="button"
                onClick={handleModalClose}
                className="shrink-0 text-xs font-semibold text-[var(--cf-primary-text)] hover:underline cursor-pointer self-start sm:self-auto"
              >
                Stay in Guest Mode
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
