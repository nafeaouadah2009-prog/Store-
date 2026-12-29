import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Chrome,
  CloudUpload,
  Copy,
  DownloadCloud,
  Globe,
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
import { useI18n } from '../../i18n';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'signin' | 'signup' | 'recovery';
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
  initialMode = 'signin',
  onClose,
  currentUser,
  onAuthSuccess,
  onSignOut,
  onSyncWorkspaceToCloud,
  onLoadCloudWorkspace,
  onPreviewCloudMerge,
  onOpenCloudSyncSettings,
}) => {
  const { locale, isRtl, dict, setLocale } = useI18n();
  const [mode, setMode] = useState<'signin' | 'signup' | 'recovery' | 'complete-recovery'>(initialMode);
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
    if (isOpen && mode !== 'complete-recovery') {
      setMode(initialMode);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen, initialMode]);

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
        isRtl
          ? 'لم يكتمل تسجيل الدخول عبر Google. يمكنك المحاولة مجدداً أو استخدام البريد وكلمة المرور.'
          : 'Google sign-in did not complete. Please try again or use Email & Password.'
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
            isRtl
              ? 'تم توثيق بريدك الإلكتروني بنجاح.'
              : 'Your email address has been verified successfully.'
          );
        })
        .catch((err) => {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : isRtl
              ? 'تعذر إكمال توثيق البريد الإلكتروني. قد يكون الرابط منتهي الصلاحية.'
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
  }, [isOpen, isRtl]);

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
      setErrorMsg(configStatus.redirectUrl);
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
      setErrorMsg(dict.auth.errorMissingFields);
      return;
    }

    if (mode === 'signup' && password.length < 8) {
      setErrorMsg(dict.auth.errorPasswordMin);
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
        isRtl
          ? mode === 'signin'
            ? `تم تسجيل الدخول بنجاح (${user.email}). تبقى مشاريعك المحلية محفوظة بالكامل.`
            : `تم إنشاء الحساب وتسجيل الدخول (${user.email}). تم الحفاظ على بيانات جهازك المحلية.`
          : mode === 'signin'
          ? `Signed in as ${user.email}. Your local workspace projects remain preserved.`
          : `Account created and signed in as ${user.email}. Your local workspace data was preserved.`
      );
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isRtl
          ? 'حدث خطأ غير متوقع أثناء المصادقة.'
          : 'An unexpected authentication error occurred.'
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
        isRtl
          ? 'تم إرسال طلب استعادة كلمة المرور إلى خادم الحسابات. إذا كان البريد مسجلاً وخدمة البريد مفعّلة في Appwrite، فسيصل رابط التعيين قريباً.'
          : 'Password recovery requested. If the account exists and email delivery (SMTP) is configured in Appwrite Console, a reset link will be sent.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isRtl
          ? 'تعذر إرسال رابط استعادة كلمة المرور.'
          : 'Unable to send password recovery email.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!recoveryParams) {
      setErrorMsg(isRtl ? 'بيانات الاستعادة مفقودة.' : 'Recovery verification parameters are missing.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg(dict.auth.errorPasswordMin);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(dict.auth.errorPasswordMismatch);
      return;
    }
    setLoading(true);
    try {
      await completePasswordRecovery(recoveryParams.userId, recoveryParams.secret, password);
      setRecoveryParams(null);
      setPassword('');
      setConfirmPassword('');
      setMode('signin');
      setSuccessMsg(
        isRtl
          ? 'تم تحديث كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.'
          : 'Password updated successfully. You can now sign in with your new password.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isRtl
          ? 'تعذر تحديث كلمة المرور.'
          : 'Unable to complete password recovery.'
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
        err instanceof Error
          ? err.message
          : isRtl
          ? 'تعذر بدء تسجيل الدخول عبر Google.'
          : 'Unable to start Google OAuth flow.'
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
          isRtl
            ? `المعاينة جاهزة: ${preview.newFromCloud} من السحابة، ${preview.newFromLocal} من الجهاز، ${preview.conflicts.length} تعارض.`
            : `Merge preview ready: ${preview.newFromCloud} cloud-only, ${preview.newFromLocal} local-only, ${preview.conflicts.length} conflict(s).`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isRtl
          ? 'تعذر معاينة الدمج السحابي.'
          : 'Unable to preview cloud merge.'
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
          isRtl
            ? `تمت مزامنة ${report.projectsSynced} مشاريع و${report.ideasSynced} أفكار و${report.assetsSynced} وسائط مع السحابة بنجاح.`
            : `Synced ${report.projectsSynced} projects, ${report.ideasSynced} ideas, and ${report.assetsSynced} media records to Cloud.`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isRtl
          ? 'تعذر رفع البيانات إلى السحابة.'
          : 'Failed to sync workspace to Cloud.'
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
        setSuccessMsg(
          isRtl
            ? 'تم جلب بياناتك المحفوظة من السحابة ودمجها بأمان.'
            : 'Loaded and safely merged your saved workspace from Cloud.'
        );
      } else {
        setSuccessMsg(
          isRtl
            ? 'لا توجد بيانات سحابية لهذا الحساب بعد. يمكنك مزامنة بيانات جهازك الآن.'
            : 'No cloud projects found for this account yet. Sync your device workspace to back it up.'
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isRtl
          ? 'تعذر جلب البيانات من السحابة.'
          : 'Failed to load workspace from Cloud.'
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
        isRtl
          ? 'تم تسجيل الخروج. تبقى أعمالك المحلية متاحة في وضع الضيف.'
          : 'Signed out cleanly. Guest Mode and your local workspace remain active.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isRtl
          ? 'تعذر تسجيل الخروج.'
          : 'Failed to sign out.'
      );
    } finally {
      setLoading(false);
    }
  };

  const modalTitle = currentUser
    ? dict.auth.cloudSessionTitle
    : mode === 'signup'
    ? dict.auth.signUpTitle
    : mode === 'recovery'
    ? dict.auth.recoveryTitle
    : mode === 'complete-recovery'
    ? dict.auth.completeRecoveryTitle
    : dict.auth.signInTitle;

  return (
    <ModalDialog
      isOpen={effectiveIsOpen}
      onClose={handleModalClose}
      title={modalTitle}
      subtitle={
        currentUser
          ? isRtl
            ? 'أدر جلستك السحابية ومزامنة مشاريعك بأمان.'
            : 'Manage your active cloud session and project sync safely.'
          : isRtl
          ? 'سجّل الدخول لمزامنة أعمالك، أو واصل العمل محلياً كضيف.'
          : 'Sign in to sync across devices, or keep working locally in Guest Mode.'
      }
    >
      <div data-cf-ui="true" className="space-y-4">
        {/* Visible Language Switcher inside Auth flow */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--cf-border-subtle)]">
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--cf-text-muted)]">
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isRtl ? 'لغة الواجهة' : 'Interface Language'}</span>
          </span>
          <div className="inline-flex items-center rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-0.5">
            <button
              type="button"
              onClick={() => setLocale('ar-SA')}
              className={`px-2.5 py-1 rounded-[var(--cf-radius-xs)] text-xs font-semibold cursor-pointer transition-colors ${
                locale === 'ar-SA'
                  ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)]'
                  : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              العربية
            </button>
            <button
              type="button"
              onClick={() => setLocale('en-US')}
              className={`px-2.5 py-1 rounded-[var(--cf-radius-xs)] text-xs font-semibold cursor-pointer transition-colors ${
                locale === 'en-US'
                  ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)]'
                  : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {!configStatus.isConfigured && (
          <div
            role="alert"
            className="rounded-[var(--cf-radius-md)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3.5 space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-warning-text)]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                {isRtl ? 'خدمة السحابة غير مهيأة حالياً' : 'Cloud Auth Not Configured'}
              </span>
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
                  {dict.auth.sessionActiveBadge}
                </p>
                <p className="text-sm font-semibold text-[var(--cf-text-primary)] truncate">
                  {currentUser.name ? `${currentUser.name} (${currentUser.email})` : currentUser.email}
                </p>
                <p className="text-xs text-[var(--cf-text-secondary)]">
                  <span
                    className={
                      currentUser.emailVerification
                        ? 'text-[var(--cf-success-text)] font-medium'
                        : 'text-[var(--cf-warning-text)] font-medium'
                    }
                  >
                    {currentUser.emailVerification
                      ? dict.auth.emailVerified
                      : dict.auth.emailNotVerified}
                  </span>
                </p>
              </div>
            </div>

            <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] p-4 text-xs text-[var(--cf-text-secondary)] space-y-3">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--cf-info-text)]">
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>{dict.auth.guestPreservedNote}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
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
                    <span>{dict.auth.syncToCloud}</span>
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
                    <span>{dict.auth.loadFromCloud}</span>
                  </button>
                )}

                {onPreviewCloudMerge && (
                  <button
                    type="button"
                    disabled={syncLoading || loading}
                    onClick={() => void handlePreviewMerge()}
                    className={STUDIO_TOKENS.btnSecondary}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncLoading ? 'animate-spin' : ''}`} />
                    <span>{dict.auth.checkMerge}</span>
                  </button>
                )}
              </div>

              {mergePreview && (
                <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-2 text-xs">
                  <div className="font-semibold text-[var(--cf-text-primary)]">
                    {dict.auth.mergeSummaryTitle}
                  </div>
                  <div className="flex flex-wrap gap-3 text-[var(--cf-text-secondary)]">
                    <span>
                      {dict.auth.mergeProjects}:{' '}
                      <strong className="font-mono tabular-nums text-[var(--cf-text-primary)]">
                        {mergePreview.localCounts.projects ?? 0} / {mergePreview.cloudCounts.projects ?? 0}
                      </strong>
                    </span>
                    <span>
                      {dict.auth.mergeIdeas}:{' '}
                      <strong className="font-mono tabular-nums text-[var(--cf-text-primary)]">
                        {mergePreview.localCounts.ideas ?? 0} / {mergePreview.cloudCounts.ideas ?? 0}
                      </strong>
                    </span>
                    <span>
                      <strong
                        className={`font-mono tabular-nums ${
                          mergePreview.conflicts.length > 0
                            ? 'text-[var(--cf-warning-text)]'
                            : 'text-[var(--cf-success-text)]'
                        }`}
                      >
                        {mergePreview.conflicts.length}
                      </strong>{' '}
                      {dict.auth.conflictsDetected}
                    </span>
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
                      {dict.auth.openSyncSettings}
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
                {dict.common.continueText}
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
                <span>{dict.common.signOut}</span>
              </button>
            </div>
          </div>
        ) : mode === 'complete-recovery' ? (
          <form onSubmit={handleCompleteRecovery} className="space-y-4">
            <div>
              <label htmlFor="auth-recovery-new-pw" className={STUDIO_TOKENS.labelField}>
                {dict.auth.passwordLabel}
              </label>
              <input
                id="auth-recovery-new-pw"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={dict.auth.passwordMinHint}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label htmlFor="auth-recovery-confirm-pw" className={STUDIO_TOKENS.labelField}>
                {dict.auth.confirmPasswordLabel}
              </label>
              <input
                id="auth-recovery-confirm-pw"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={dict.auth.passwordMinHint}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            {errorMsg && (
              <div
                role="alert"
                className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-danger-text)]"
              >
                {errorMsg}
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleModeSwitch('signin')}
                className={STUDIO_TOKENS.btnGhost}
              >
                {dict.auth.backToSignIn}
              </button>
              <button type="submit" disabled={loading} className={STUDIO_TOKENS.btnPrimary}>
                {loading ? dict.common.loading : dict.auth.updatePasswordButton}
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
                className={`flex items-center justify-center gap-1.5 rounded-[var(--cf-radius-sm)] py-2 min-h-[40px] text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                  mode === 'signin'
                    ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] border border-[var(--cf-border-subtle)] shadow-[var(--cf-shadow-xs)]'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] border border-transparent'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{dict.auth.signInTab}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => handleModeSwitch('signup')}
                className={`flex items-center justify-center gap-1.5 rounded-[var(--cf-radius-sm)] py-2 min-h-[40px] text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                  mode === 'signup'
                    ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] border border-[var(--cf-border-subtle)] shadow-[var(--cf-shadow-xs)]'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] border border-transparent'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{dict.auth.signUpTab}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'recovery'}
                onClick={() => handleModeSwitch('recovery')}
                className={`flex items-center justify-center gap-1.5 rounded-[var(--cf-radius-sm)] py-2 min-h-[40px] text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                  mode === 'recovery'
                    ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] border border-[var(--cf-border-subtle)] shadow-[var(--cf-shadow-xs)]'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] border border-transparent'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>{dict.auth.recoveryTab}</span>
              </button>
            </div>

            {mode === 'recovery' ? (
              <form onSubmit={handleRequestRecovery} className="space-y-3.5">
                <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                  {dict.auth.recoveryHint}
                </p>
                <div>
                  <label htmlFor="auth-recovery-email" className={STUDIO_TOKENS.labelField}>
                    {dict.auth.emailLabel}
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
                      placeholder={dict.auth.emailPlaceholder}
                      className={`${STUDIO_TOKENS.inputField} ps-10`}
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-danger-text)] flex items-start gap-2"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {successMsg && (
                  <div
                    role="status"
                    className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-success-text)] flex items-start gap-2"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !configStatus.isConfigured}
                  className={`${STUDIO_TOKENS.btnPrimary} w-full min-h-[44px]`}
                >
                  {loading ? dict.common.loading : dict.auth.sendRecoveryButton}
                </button>
              </form>
            ) : (
              <>
                <form onSubmit={handleEmailAuth} className="space-y-3.5">
                  {mode === 'signup' && (
                    <div>
                      <label htmlFor="auth-name-input" className={STUDIO_TOKENS.labelField}>
                        {dict.auth.fullNameLabel}
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none h-4 w-4 text-[var(--cf-text-muted)] absolute start-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="auth-name-input"
                          type="text"
                          autoComplete="name"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder={dict.auth.fullNamePlaceholder}
                          className={`${STUDIO_TOKENS.inputField} ps-10`}
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email-input" className={STUDIO_TOKENS.labelField}>
                      {dict.auth.emailLabel}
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
                        placeholder={dict.auth.emailPlaceholder}
                        className={`${STUDIO_TOKENS.inputField} ps-10`}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="auth-password-input" className="text-xs font-medium text-[var(--cf-text-secondary)]">
                        {dict.auth.passwordLabel}
                      </label>
                      {mode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => handleModeSwitch('recovery')}
                          className="text-xs font-medium text-[var(--cf-primary-text)] hover:underline cursor-pointer"
                        >
                          {dict.auth.forgotPasswordLink}
                        </button>
                      )}
                    </div>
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
                        placeholder={dict.auth.passwordMinHint}
                        className={`${STUDIO_TOKENS.inputField} ps-10`}
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-danger-text)] flex items-start gap-2"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {successMsg && (
                    <div
                      role="status"
                      className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-success-text)] flex items-start gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{successMsg}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || oauthLoading || !configStatus.isConfigured}
                    className={`${STUDIO_TOKENS.btnPrimary} w-full min-h-[44px]`}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{dict.common.loading}</span>
                      </>
                    ) : (
                      <span>
                        {mode === 'signin'
                          ? dict.auth.signInButton
                          : dict.auth.createAccountButton}
                      </span>
                    )}
                  </button>
                </form>

                <div className="relative flex py-1 items-center">
                  <div className="grow border-t border-[var(--cf-border-subtle)]" />
                  <span className="shrink mx-3 text-[11px] font-medium text-[var(--cf-text-muted)]">
                    {dict.auth.orDivider}
                  </span>
                  <div className="grow border-t border-[var(--cf-border-subtle)]" />
                </div>

                <button
                  type="button"
                  disabled={loading || oauthLoading || !configStatus.isConfigured || inEmbeddedIframe}
                  onClick={handleGoogleSignIn}
                  className={`${STUDIO_TOKENS.btnSecondary} w-full min-h-[44px]`}
                >
                  {oauthLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--cf-accent-text)]" />
                  ) : (
                    <Chrome className="h-4 w-4 text-[var(--cf-accent-text)]" />
                  )}
                  <span>{dict.auth.googleButton}</span>
                </button>

                {inEmbeddedIframe && (
                  <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] p-3 text-xs text-[var(--cf-text-muted)] space-y-2">
                    <p className="leading-relaxed">{dict.auth.googleIframeNotice}</p>
                    {configStatus.redirectUrl && (
                      <button
                        type="button"
                        onClick={handleCopyStandaloneUrl}
                        className="inline-flex items-center gap-1.5 text-[var(--cf-primary-text)] hover:underline font-semibold cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>
                          {copiedUrl ? dict.auth.copiedLink : dict.auth.openStandaloneTab}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] p-3 text-xs text-[var(--cf-text-muted)] leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span>{dict.auth.guestPreservedNote}</span>
              <button
                type="button"
                onClick={handleModalClose}
                className="shrink-0 text-xs font-semibold text-[var(--cf-primary-text)] hover:underline cursor-pointer self-start sm:self-auto"
              >
                {dict.auth.continueAsGuest}
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
