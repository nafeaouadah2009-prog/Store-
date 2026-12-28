import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  Plus,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import type {
  AccountGrowthSnapshot,
  ContentAnalyticsSnapshot,
  PlatformAccountProfile,
  PublishingPlatformId,
} from '../../types/creatorflow';
import {
  ANALYTICS_SOURCE_LABELS,
  PLATFORM_UNAVAILABLE_API_INSTRUCTIONS,
  computeSnapshotEngagement,
  formatAnalyticsNumber,
  isValidIsoDate,
  type TrackableContentRecord,
} from '../../utils/analyticsLabUtils';
import { PUBLISHING_PLATFORMS } from '../../utils/reviewPublishUtils';

interface PlatformAnalyticsWorkspaceProps {
  platformAccounts: PlatformAccountProfile[];
  catalog: TrackableContentRecord[];
  snapshotsInRange: ContentAnalyticsSnapshot[];
  growthSnapshots: AccountGrowthSnapshot[];
  onUpdatePlatformAccount: (updated: PlatformAccountProfile) => void;
  onAddGrowthSnapshot: (snapshot: AccountGrowthSnapshot) => void;
  onDeleteGrowthSnapshot: (snapshotId: string) => void;
  onOpenContentInspector: (contentId: string) => void;
  isArabic: boolean;
}

export const PlatformAnalyticsWorkspace: React.FC<PlatformAnalyticsWorkspaceProps> = ({
  platformAccounts,
  catalog,
  snapshotsInRange,
  growthSnapshots,
  onUpdatePlatformAccount,
  onAddGrowthSnapshot,
  onDeleteGrowthSnapshot,
  onOpenContentInspector,
  isArabic,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState<PublishingPlatformId>('YouTube');
  const [editingMeta, setEditingMeta] = useState(false);
  const [handleDraft, setHandleDraft] = useState('');
  const [displayNameDraft, setDisplayNameDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');

  const [showGrowthForm, setShowGrowthForm] = useState(false);
  const [growthDate, setGrowthDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [followersDraft, setFollowersDraft] = useState('');
  const [followingDraft, setFollowingDraft] = useState('');
  const [totalPostsDraft, setTotalPostsDraft] = useState('');
  const [profileVisitsDraft, setProfileVisitsDraft] = useState('');
  const [growthNotes, setGrowthNotes] = useState('');
  const [growthError, setGrowthError] = useState<string | null>(null);

  const account = useMemo(() => {
    return (
      platformAccounts.find((p) => p.platform === selectedPlatform) || {
        id: `acct-${selectedPlatform.toLowerCase().replace(/\s+/g, '-')}`,
        platform: selectedPlatform,
        handle: '',
        displayName: '',
        connectionStatus: 'manual-only' as const,
        officialApiNotice: PLATFORM_UNAVAILABLE_API_INSTRUCTIONS[selectedPlatform],
        updatedAt: new Date().toISOString(),
      }
    );
  }, [platformAccounts, selectedPlatform]);

  const platformCatalog = useMemo(
    () => catalog.filter((c) => c.platform === selectedPlatform),
    [catalog, selectedPlatform]
  );

  const platformSnapshots = useMemo(
    () => snapshotsInRange.filter((s) => s.platform === selectedPlatform),
    [snapshotsInRange, selectedPlatform]
  );

  const platformGrowth = useMemo(
    () =>
      growthSnapshots
        .filter((g) => g.platform === selectedPlatform)
        .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt)),
    [growthSnapshots, selectedPlatform]
  );

  const platformStats = useMemo(() => {
    const latestByContent = new Map<string, ContentAnalyticsSnapshot>();
    for (const snap of platformSnapshots) {
      const existing = latestByContent.get(snap.contentId);
      if (!existing || snap.recordedAt > existing.recordedAt) {
        latestByContent.set(snap.contentId, snap);
      }
    }
    const latestList = Array.from(latestByContent.values());
    let views: number | null = null;
    let reach: number | null = null;
    let engagement: number | null = null;

    for (const snap of latestList) {
      if (snap.metrics.views !== undefined) views = (views ?? 0) + snap.metrics.views;
      if (snap.metrics.reach !== undefined) reach = (reach ?? 0) + snap.metrics.reach;
      const eng = computeSnapshotEngagement(snap.metrics);
      if (eng !== null) engagement = (engagement ?? 0) + eng;
    }

    const withFollowers = platformGrowth.filter((g) => g.followers !== undefined);
    const latestFollowers =
      withFollowers.length > 0 ? withFollowers[withFollowers.length - 1].followers! : null;
    const followerDelta =
      withFollowers.length >= 2
        ? withFollowers[withFollowers.length - 1].followers! - withFollowers[0].followers!
        : null;

    const topItems = [...latestList]
      .filter((s) => s.metrics.views !== undefined || computeSnapshotEngagement(s.metrics) !== null)
      .sort((a, b) => (b.metrics.views ?? -1) - (a.metrics.views ?? -1))
      .slice(0, 5);

    return {
      confirmedPublished: platformCatalog.filter((c) => c.isConfirmedPublished).length,
      trackedCount: platformCatalog.length,
      views,
      reach,
      engagement,
      latestFollowers,
      followerDelta,
      topItems,
    };
  }, [platformCatalog, platformSnapshots, platformGrowth]);

  const startEditAccount = () => {
    setHandleDraft(account.handle);
    setDisplayNameDraft(account.displayName);
    setNotesDraft(account.notes || '');
    setEditingMeta(true);
  };

  const saveAccountMeta = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePlatformAccount({
      ...account,
      handle: handleDraft.trim(),
      displayName: displayNameDraft.trim(),
      notes: notesDraft.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    setEditingMeta(false);
  };

  const handleSaveGrowth = (e: React.FormEvent) => {
    e.preventDefault();
    setGrowthError(null);
    if (!isValidIsoDate(growthDate)) {
      setGrowthError(
        isArabic ? 'أدخل تاريخاً صالحاً (YYYY-MM-DD).' : 'Enter a valid date (YYYY-MM-DD).'
      );
      return;
    }

    const parseOpt = (val: string, fieldLabel: string): number | undefined | 'ERR' => {
      const t = val.trim();
      if (!t) return undefined;
      const n = Number(t);
      if (!Number.isFinite(n) || n < 0) {
        setGrowthError(`${fieldLabel}: must be a non-negative number.`);
        return 'ERR';
      }
      return Math.round(n);
    };

    const followers = parseOpt(followersDraft, 'Followers');
    if (followers === 'ERR') return;
    const following = parseOpt(followingDraft, 'Following');
    if (following === 'ERR') return;
    const totalPostsCount = parseOpt(totalPostsDraft, 'Total Posts');
    if (totalPostsCount === 'ERR') return;
    const profileVisits = parseOpt(profileVisitsDraft, 'Profile Visits');
    if (profileVisits === 'ERR') return;

    if (
      followers === undefined &&
      following === undefined &&
      totalPostsCount === undefined &&
      profileVisits === undefined
    ) {
      setGrowthError(
        isArabic
          ? 'أدخل قيمة متابعين أو مقياس حساب واحد على الأقل.'
          : 'Enter at least followers or one account metric.'
      );
      return;
    }

    onAddGrowthSnapshot({
      id: `agrowth-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      platform: selectedPlatform,
      recordedAt: growthDate,
      followers,
      following,
      totalPostsCount,
      profileVisits,
      source: 'manual',
      notes: growthNotes.trim() || undefined,
      createdAt: new Date().toISOString(),
    });

    setFollowersDraft('');
    setFollowingDraft('');
    setTotalPostsDraft('');
    setProfileVisitsDraft('');
    setGrowthNotes('');
    setShowGrowthForm(false);
  };

  return (
    <div className="space-y-5">
      {/* All 8 Platforms Selector Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {PUBLISHING_PLATFORMS.map((plat) => {
          const isSelected = plat === selectedPlatform;
          const platCount = catalog.filter((c) => c.platform === plat).length;
          return (
            <button
              key={plat}
              type="button"
              onClick={() => {
                setSelectedPlatform(plat);
                setEditingMeta(false);
                setShowGrowthForm(false);
                setGrowthError(null);
              }}
              className={`p-3 rounded-xl border text-start transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] text-[var(--cf-text-primary)]'
                  : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-strong)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              <div className="text-xs font-semibold truncate">{plat}</div>
              <div className="mt-1 text-[11px] font-mono text-[var(--cf-text-muted)]">
                {platCount} {isArabic ? 'عنصر' : 'items'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Platform Account Profile & Honest Connection Status */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-[var(--cf-border-subtle)]">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-editorial text-xl font-medium text-[var(--cf-text-primary)]">
                {selectedPlatform}
              </h3>
              <span className="text-xs font-mono text-[var(--cf-warning-text)]">
                ·{' '}
                {isArabic
                  ? 'إدخال يدوي / استيراد ملفات فقط (API غير متصل)'
                  : 'Manual / File Import Only (Official API Not Connected)'}
              </span>
            </div>
            <div className="text-xs text-[var(--cf-text-secondary)] font-mono">
              {account.displayName || account.handle ? (
                <span>
                  {account.displayName} {account.handle ? `(${account.handle})` : ''}
                </span>
              ) : (
                <span className="text-[var(--cf-text-muted)]">
                  {isArabic
                    ? 'لم يتم تعيين اسم أو معرف الحساب بعد'
                    : 'No account handle or display name set yet'}
                </span>
              )}
              {account.notes && (
                <span className="text-[var(--cf-text-muted)] font-sans"> · {account.notes}</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button type="button" onClick={startEditAccount} className={STUDIO_TOKENS.btnSecondary}>
              <Edit3 className="w-3.5 h-3.5" />
              {isArabic ? 'تعديل بيانات الحساب' : 'Edit Account Info'}
            </button>
            <button
              type="button"
              onClick={() => setShowGrowthForm((v) => !v)}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <Plus className="w-3.5 h-3.5" />
              {isArabic ? 'تسجيل لقطة متابعين' : 'Log Follower Snapshot'}
            </button>
          </div>
        </div>

        {/* Honest Platform API Limitation Instructions */}
        <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3.5 flex items-start gap-2.5 text-xs">
          <AlertCircle className="w-4 h-4 text-[var(--cf-warning-text)] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-[var(--cf-warning-text)]">
              {isArabic
                ? `حالة تكامل ${selectedPlatform} وما البيانات غير المتوفرة تلقائياً`
                : `${selectedPlatform} Integration Status & Unavailable Automated Data`}
            </div>
            <p className="text-[var(--cf-text-primary)] leading-relaxed">
              {PLATFORM_UNAVAILABLE_API_INSTRUCTIONS[selectedPlatform]}
            </p>
          </div>
        </div>

        {/* Account Metadata Edit Form */}
        {editingMeta && (
          <form onSubmit={saveAccountMeta} className={`${STUDIO_TOKENS.surfaceInset} p-4 space-y-3`}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'اسم القناة / الحساب' : 'Account Display Name'}
                </label>
                <input
                  type="text"
                  value={displayNameDraft}
                  onChange={(e) => setDisplayNameDraft(e.target.value)}
                  placeholder="e.g. CreatorFlow Studio"
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'المعرّف (@handle)' : 'Handle (@username)'}
                </label>
                <input
                  type="text"
                  value={handleDraft}
                  onChange={(e) => setHandleDraft(e.target.value)}
                  placeholder="@yourhandle"
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'ملاحظات الحساب' : 'Account Notes'}
                </label>
                <input
                  type="text"
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder={isArabic ? 'الهدف أو وتيرة التحديث' : 'Cadence or export source note'}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingMeta(false)}
                className={STUDIO_TOKENS.btnGhost}
              >
                {isArabic ? 'إلغاء' : 'Cancel'}
              </button>
              <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
                <Check className="w-3.5 h-3.5" />
                {isArabic ? 'حفظ البيانات' : 'Save Account Info'}
              </button>
            </div>
          </form>
        )}

        {/* Log Follower Growth Snapshot Form */}
        {showGrowthForm && (
          <form onSubmit={handleSaveGrowth} className={`${STUDIO_TOKENS.surfaceInset} p-4 space-y-3`}>
            <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">
              {isArabic
                ? `تسجيل لقطة نمو متابعين لـ ${selectedPlatform}`
                : `Log Historical Follower Snapshot for ${selectedPlatform}`}
            </h4>
            {growthError && (
              <div className="rounded-lg border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3 py-2 text-xs text-[var(--cf-danger-text)]">
                {growthError}
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className={STUDIO_TOKENS.labelField}>{isArabic ? 'التاريخ' : 'Date'}</label>
                <input
                  type="date"
                  value={growthDate}
                  onChange={(e) => setGrowthDate(e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                  required
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'المتابعون' : 'Followers'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={followersDraft}
                  onChange={(e) => setFollowersDraft(e.target.value)}
                  placeholder="—"
                  className={`${STUDIO_TOKENS.inputField} font-mono`}
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'المتابَعون' : 'Following'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={followingDraft}
                  onChange={(e) => setFollowingDraft(e.target.value)}
                  placeholder="—"
                  className={`${STUDIO_TOKENS.inputField} font-mono`}
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'إجمالي المنشورات' : 'Total Posts'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={totalPostsDraft}
                  onChange={(e) => setTotalPostsDraft(e.target.value)}
                  placeholder="—"
                  className={`${STUDIO_TOKENS.inputField} font-mono`}
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'زيارات الملف' : 'Profile Visits'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={profileVisitsDraft}
                  onChange={(e) => setProfileVisitsDraft(e.target.value)}
                  placeholder="—"
                  className={`${STUDIO_TOKENS.inputField} font-mono`}
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
              <input
                type="text"
                value={growthNotes}
                onChange={(e) => setGrowthNotes(e.target.value)}
                placeholder={isArabic ? 'ملاحظة اختيارية...' : 'Optional note...'}
                className={`${STUDIO_TOKENS.inputField} sm:max-w-sm`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGrowthForm(false)}
                  className={STUDIO_TOKENS.btnGhost}
                >
                  {isArabic ? 'إلغاء' : 'Cancel'}
                </button>
                <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
                  {isArabic ? 'حفظ لقطة المتابعين' : 'Save Follower Snapshot'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Platform KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className={`${STUDIO_TOKENS.surfaceInset} p-3`}>
            <div className="text-[11px] text-[var(--cf-text-muted)]">
              {isArabic ? 'المحتوى / المنشور' : 'Tracked / Published'}
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[var(--cf-text-primary)]">
              {platformStats.trackedCount} / {platformStats.confirmedPublished}
            </div>
          </div>
          <div className={`${STUDIO_TOKENS.surfaceInset} p-3`}>
            <div className="text-[11px] text-[var(--cf-text-muted)]">
              {isArabic ? 'المشاهدات' : 'Views'}
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[var(--cf-text-primary)]">
              {platformStats.views !== null ? formatAnalyticsNumber(platformStats.views) : 'No data'}
            </div>
          </div>
          <div className={`${STUDIO_TOKENS.surfaceInset} p-3`}>
            <div className="text-[11px] text-[var(--cf-text-muted)]">
              {isArabic ? 'الوصول' : 'Reach'}
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[var(--cf-text-primary)]">
              {platformStats.reach !== null ? formatAnalyticsNumber(platformStats.reach) : 'No data'}
            </div>
          </div>
          <div className={`${STUDIO_TOKENS.surfaceInset} p-3`}>
            <div className="text-[11px] text-[var(--cf-text-muted)]">
              {isArabic ? 'التفاعل' : 'Engagement'}
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[var(--cf-text-primary)]">
              {platformStats.engagement !== null
                ? formatAnalyticsNumber(platformStats.engagement)
                : 'No data'}
            </div>
          </div>
          <div className={`${STUDIO_TOKENS.surfaceInset} p-3`}>
            <div className="text-[11px] text-[var(--cf-text-muted)]">
              {isArabic ? 'المتابعون' : 'Followers'}
            </div>
            <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[var(--cf-info-text)]">
              {platformStats.latestFollowers !== null
                ? formatAnalyticsNumber(platformStats.latestFollowers)
                : 'No data'}
            </div>
            {platformStats.followerDelta !== null && (
              <div
                className={`text-[11px] font-mono ${
                  platformStats.followerDelta >= 0
                    ? 'text-[var(--cf-success-text)]'
                    : 'text-[var(--cf-danger-text)]'
                }`}
              >
                {platformStats.followerDelta >= 0 ? '+' : ''}
                {formatAnalyticsNumber(platformStats.followerDelta)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Follower History & Top Content on This Platform */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Follower Growth History */}
        <div className={`${STUDIO_TOKENS.surfacePrimary} xl:col-span-6 p-5 space-y-4`}>
          <div className="flex items-center justify-between pb-3 border-b border-[var(--cf-border-subtle)]">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--cf-info-text)]" />
              <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                {isArabic ? 'سجل نمو المتابعين' : 'Follower Growth History'}
              </h4>
            </div>
            <span className="text-[11px] font-mono text-[var(--cf-text-muted)]">
              {platformGrowth.length} {isArabic ? 'لقطة' : 'snapshots'}
            </span>
          </div>

          {platformGrowth.length === 0 ? (
            <div
              className={`${STUDIO_TOKENS.surfaceInset} p-6 text-xs text-[var(--cf-text-muted)] text-center`}
            >
              {isArabic
                ? `لا توجد لقطات متابعين مسجلة لحساب ${selectedPlatform} بعد.`
                : `No follower snapshots recorded for ${selectedPlatform} yet.`}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] text-[11px]">
                    <th className="py-2 pe-2 text-start font-medium">
                      {isArabic ? 'التاريخ' : 'Date'}
                    </th>
                    <th className="py-2 px-2 text-end font-medium">
                      {isArabic ? 'المتابعون' : 'Followers'}
                    </th>
                    <th className="py-2 px-2 text-end font-medium">
                      {isArabic ? 'زيارات الملف' : 'Visits'}
                    </th>
                    <th className="py-2 px-2 text-start font-medium">
                      {isArabic ? 'المصدر' : 'Source'}
                    </th>
                    <th className="py-2 ps-2 text-end font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cf-border-subtle)]">
                  {[...platformGrowth].reverse().map((g) => (
                    <tr key={g.id}>
                      <td className="py-2 pe-2 text-[var(--cf-text-primary)]">
                        {g.recordedAt.slice(0, 10)}
                      </td>
                      <td className="py-2 px-2 text-end text-[var(--cf-text-primary)] font-semibold">
                        {g.followers !== undefined ? formatAnalyticsNumber(g.followers) : '—'}
                      </td>
                      <td className="py-2 px-2 text-end text-[var(--cf-text-secondary)]">
                        {g.profileVisits !== undefined
                          ? formatAnalyticsNumber(g.profileVisits)
                          : '—'}
                      </td>
                      <td className="py-2 px-2 text-[var(--cf-info-text)]">
                        {ANALYTICS_SOURCE_LABELS[g.source].shortLabel}
                      </td>
                      <td className="py-2 ps-2 text-end">
                        <button
                          type="button"
                          onClick={() => onDeleteGrowthSnapshot(g.id)}
                          className="p-1 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] cursor-pointer"
                          title={isArabic ? 'حذف' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Content on Selected Platform */}
        <div className={`${STUDIO_TOKENS.surfacePrimary} xl:col-span-6 p-5 space-y-4`}>
          <div className="flex items-center justify-between pb-3 border-b border-[var(--cf-border-subtle)]">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[var(--cf-primary-text)]" />
              <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                {isArabic
                  ? `أفضل محتوى على ${selectedPlatform}`
                  : `Top Content on ${selectedPlatform}`}
              </h4>
            </div>
            <span className="text-[11px] font-mono text-[var(--cf-text-muted)]">
              {isArabic ? 'بيانات مسجلة فقط' : 'Recorded data only'}
            </span>
          </div>

          {platformStats.topItems.length === 0 ? (
            <div
              className={`${STUDIO_TOKENS.surfaceInset} p-6 text-xs text-[var(--cf-text-muted)] text-center`}
            >
              {isArabic
                ? `لا توجد لقطات أداء لمحتوى ${selectedPlatform} في الفترة الحالية.`
                : `No recorded content performance snapshots for ${selectedPlatform} in the active date range.`}
            </div>
          ) : (
            <div className="space-y-2">
              {platformStats.topItems.map((snap, idx) => {
                const eng = computeSnapshotEngagement(snap.metrics);
                return (
                  <button
                    key={snap.id}
                    type="button"
                    onClick={() => onOpenContentInspector(snap.contentId)}
                    className="w-full text-start p-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-border-strong)] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--cf-text-primary)] truncate">
                        <span className="font-mono text-[var(--cf-info-text)] me-2">#{idx + 1}</span>
                        {snap.contentTitle}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--cf-text-muted)] mt-0.5">
                        {snap.contentFormat} · {snap.recordedAt.slice(0, 10)} ·{' '}
                        {ANALYTICS_SOURCE_LABELS[snap.source].shortLabel}
                      </div>
                    </div>
                    <div className="text-end font-mono tabular-nums text-xs shrink-0">
                      <div className="text-[var(--cf-text-primary)] font-semibold">
                        {snap.metrics.views !== undefined
                          ? `${formatAnalyticsNumber(snap.metrics.views)} views`
                          : 'No views'}
                      </div>
                      <div className="text-[11px] text-[var(--cf-text-muted)]">
                        {eng !== null ? `${formatAnalyticsNumber(eng)} eng` : 'No eng'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
