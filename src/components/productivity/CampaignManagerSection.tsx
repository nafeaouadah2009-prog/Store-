import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Copy,
  FolderKanban,
  Megaphone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ContentAnalyticsSnapshot,
  CreatorCampaign,
  CreatorCampaignStatus,
  CreatorTask,
  CrossPlatformTarget,
  DesignProject,
  MediaAsset,
  PlannerItem,
  Project,
  ReviewContentItem,
} from '../../types/creatorflow';
import {
  CAMPAIGN_STATUSES,
  CROSS_PLATFORM_TARGETS,
  addDaysToIsoDate,
  computeCampaignAnalyticsSummary,
  computeCampaignProgress,
  createProductivityId,
  duplicateCampaignSafely,
  getTodayIsoDate,
} from '../../utils/productivityUtils';
import { ProgressBar, StatusBadge } from '../ui/DataDisplay';
import { Alert } from '../ui/FeedbackPrimitives';
import { MetadataRow, SectionPanel } from '../ui/WorkspacePrimitives';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
  type SemanticTone,
} from '../../styles/designTokens';

interface CampaignManagerSectionProps {
  campaigns: CreatorCampaign[];
  projects: Project[];
  tasks: CreatorTask[];
  reviewItems: ReviewContentItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  designs: DesignProject[];
  analyticsSnapshots: ContentAnalyticsSnapshot[];
  onUpsertCampaign: (campaign: CreatorCampaign) => void;
  onDeleteCampaign: (campaignId: string) => void;
}

function mapCampaignStatusTone(status: CreatorCampaignStatus): SemanticTone {
  switch (status) {
    case 'Completed':
      return 'success';
    case 'Active':
      return 'primary';
    case 'Paused':
      return 'warning';
    case 'Archived':
      return 'neutral';
    default:
      return 'info';
  }
}

export const CampaignManagerSection: React.FC<CampaignManagerSectionProps> = ({
  campaigns,
  projects,
  tasks,
  reviewItems,
  plannerItems,
  mediaAssets,
  designs,
  analyticsSnapshots,
  onUpsertCampaign,
  onDeleteCampaign,
}) => {
  const todayIso = getTodayIsoDate();
  const [selectedId, setSelectedId] = useState<string>(campaigns[0]?.id || '');
  const [statusFilter, setStatusFilter] = useState<CreatorCampaignStatus | 'All'>('All');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<CreatorCampaign | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [goal, setGoal] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState(addDaysToIsoDate(todayIso, 30));
  const [status, setStatus] = useState<CreatorCampaignStatus>('Planning');
  const [platforms, setPlatforms] = useState<CrossPlatformTarget[]>([
    'YouTube',
    'Instagram',
  ]);
  const [projectIds, setProjectIds] = useState<string[]>([]);
  const [mediaAssetIds, setMediaAssetIds] = useState<string[]>([]);
  const [budgetPlanned, setBudgetPlanned] = useState('');
  const [actualSpend, setActualSpend] = useState('');
  const [verifiedRevenue, setVerifiedRevenue] = useState('');
  const [notes, setNotes] = useState('');

  const filteredCampaigns = useMemo(
    () =>
      campaigns.filter((c) =>
        statusFilter === 'All' ? true : c.status === statusFilter
      ),
    [campaigns, statusFilter]
  );

  const selectedCampaign = useMemo(
    () =>
      campaigns.find((c) => c.id === selectedId) || filteredCampaigns[0] || null,
    [campaigns, selectedId, filteredCampaigns]
  );

  const openNewForm = () => {
    setEditingCampaign(null);
    setName('');
    setDescription('');
    setGoal('');
    setTargetAudience('');
    setStartDate(todayIso);
    setEndDate(addDaysToIsoDate(todayIso, 30));
    setStatus('Planning');
    setPlatforms(['YouTube', 'Instagram']);
    setProjectIds([]);
    setMediaAssetIds([]);
    setBudgetPlanned('');
    setActualSpend('');
    setVerifiedRevenue('');
    setNotes('');
    setIsFormOpen(true);
  };

  const openEditForm = (camp: CreatorCampaign) => {
    setEditingCampaign(camp);
    setName(camp.name);
    setDescription(camp.description);
    setGoal(camp.goal);
    setTargetAudience(camp.targetAudience);
    setStartDate(camp.startDate);
    setEndDate(camp.endDate);
    setStatus(camp.status);
    setPlatforms(camp.platforms);
    setProjectIds(camp.projectIds);
    setMediaAssetIds(camp.mediaAssetIds);
    setBudgetPlanned(
      camp.budgetPlanned !== undefined ? String(camp.budgetPlanned) : ''
    );
    setActualSpend(
      camp.actualSpend !== undefined ? String(camp.actualSpend) : ''
    );
    setVerifiedRevenue(
      camp.verifiedRevenue !== undefined ? String(camp.verifiedRevenue) : ''
    );
    setNotes(camp.notes);
    setIsFormOpen(true);
  };

  const handleSaveCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const nowIso = new Date().toISOString();
    const parseOptNum = (v: string) => {
      if (v.trim() === '') return undefined;
      const n = Number(v);
      return Number.isNaN(n) || n < 0 ? undefined : n;
    };

    const next: CreatorCampaign = {
      id: editingCampaign?.id || createProductivityId('camp'),
      name: name.trim(),
      description: description.trim(),
      goal: goal.trim(),
      targetAudience: targetAudience.trim(),
      startDate: startDate || todayIso,
      endDate: endDate || addDaysToIsoDate(todayIso, 30),
      platforms,
      status,
      projectIds,
      reviewItemIds: editingCampaign?.reviewItemIds || [],
      plannerItemIds: editingCampaign?.plannerItemIds || [],
      mediaAssetIds,
      designIds: editingCampaign?.designIds || [],
      repurposedItemIds: editingCampaign?.repurposedItemIds || [],
      budgetPlanned: parseOptNum(budgetPlanned),
      budgetCurrency: 'USD',
      actualSpend: parseOptNum(actualSpend),
      verifiedRevenue: parseOptNum(verifiedRevenue),
      notes: notes.trim(),
      tags: editingCampaign?.tags || [],
      createdAt: editingCampaign?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    onUpsertCampaign(next);
    setSelectedId(next.id);
    setIsFormOpen(false);
    setEditingCampaign(null);
  };

  const toggleArr = <T,>(list: T[], val: T): T[] =>
    list.includes(val) ? list.filter((i) => i !== val) : [...list, val];

  const selectedProgress = selectedCampaign
    ? computeCampaignProgress({
        campaign: selectedCampaign,
        tasks,
        reviewItems,
        todayIso,
      })
    : null;
  const selectedAnalytics = selectedCampaign
    ? computeCampaignAnalyticsSummary(selectedCampaign, analyticsSnapshots)
    : null;

  const campaignTasks = useMemo(() => {
    if (!selectedCampaign) return [];
    const projSet = new Set(selectedCampaign.projectIds);
    return tasks.filter(
      (t) =>
        t.campaignId === selectedCampaign.id ||
        (t.projectId && projSet.has(t.projectId))
    );
  }, [selectedCampaign, tasks]);

  const campaignCalendarItems = useMemo(() => {
    if (!selectedCampaign) return [];
    const projSet = new Set(selectedCampaign.projectIds);
    return plannerItems.filter((p) => p.projectId && projSet.has(p.projectId));
  }, [selectedCampaign, plannerItems]);

  return (
    <div data-cf-ui="true" className="space-y-5">
      {/* Header Bar */}
      <div
        className={`${SURFACE_TOKENS.card} p-4 flex flex-wrap items-center justify-between gap-3`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openNewForm}
            className={STUDIO_TOKENS.btnPrimary}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
            <span>New Campaign</span>
          </button>
          <select
            aria-label="Filter campaigns by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as CreatorCampaignStatus | 'All')
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="All">All Statuses ({campaigns.length})</option>
            {CAMPAIGN_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
        <span className="text-xs text-[var(--cf-text-muted)]">
          Links directly to existing Projects, Assets &amp; Analytics Lab without duplicating records
        </span>
      </div>

      {/* Create / Edit Campaign Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSaveCampaign}
          className={`${SURFACE_TOKENS.cardElevated} border-[var(--cf-primary-border)] p-5 space-y-4`}
        >
          <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-3">
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              {editingCampaign ? 'Edit Campaign' : 'Create Creator Campaign'}
            </h3>
            <button
              type="button"
              aria-label="Close campaign form"
              onClick={() => setIsFormOpen(false)}
              className={STUDIO_TOKENS.btnIcon}
            >
              <X className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className={STUDIO_TOKENS.labelField}>Campaign Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Q3 Creator Course Launch"
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className={STUDIO_TOKENS.labelField}>Status</label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as CreatorCampaignStatus)
                }
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                {CAMPAIGN_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={STUDIO_TOKENS.labelField}>Goal / Objective</label>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g., Ship 6 educational videos + 12 short clips"
                className={`${STUDIO_TOKENS.inputField} text-xs`}
              />
            </div>
            <div>
              <label className={STUDIO_TOKENS.labelField}>Target Audience</label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., Independent video creators & founders"
                className={`${STUDIO_TOKENS.inputField} text-xs`}
              />
            </div>
            <div>
              <label className={STUDIO_TOKENS.labelField}>Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={`${STUDIO_TOKENS.inputField} text-xs`}
              />
            </div>
            <div>
              <label className={STUDIO_TOKENS.labelField}>End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={`${STUDIO_TOKENS.inputField} text-xs`}
              />
            </div>

            <div className="md:col-span-2">
              <label className={STUDIO_TOKENS.labelField}>Target Platforms</label>
              <div className="flex flex-wrap gap-1.5">
                {CROSS_PLATFORM_TARGETS.map((p) => {
                  const selected = platforms.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlatforms((prev) => toggleArr(prev, p))}
                      className={`rounded-[var(--cf-radius-sm)] border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                        selected
                          ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] font-semibold'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)]'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className={STUDIO_TOKENS.labelField}>
                Associate Existing Projects (references existing records, zero duplication)
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5">
                {projects.length === 0 ? (
                  <span className="text-xs text-[var(--cf-text-muted)]">
                    No projects in workspace yet.
                  </span>
                ) : (
                  projects.map((p) => {
                    const selected = projectIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          setProjectIds((prev) => toggleArr(prev, p.id))
                        }
                        className={`rounded-[var(--cf-radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                          selected
                            ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] font-semibold'
                            : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] text-[var(--cf-text-secondary)]'
                        }`}
                      >
                        {p.title}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className={STUDIO_TOKENS.labelField}>
                Optional User-Entered Budget &amp; Revenue (USD — ROI only calculated if actual spend and verified revenue are both entered)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={budgetPlanned}
                  onChange={(e) => setBudgetPlanned(e.target.value)}
                  placeholder="Planned Budget (optional)"
                  className={`${STUDIO_TOKENS.inputField} text-xs`}
                />
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={actualSpend}
                  onChange={(e) => setActualSpend(e.target.value)}
                  placeholder="Actual Spend (optional)"
                  className={`${STUDIO_TOKENS.inputField} text-xs`}
                />
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={verifiedRevenue}
                  onChange={(e) => setVerifiedRevenue(e.target.value)}
                  placeholder="Verified Revenue (optional)"
                  className={`${STUDIO_TOKENS.inputField} text-xs`}
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className={STUDIO_TOKENS.labelField}>
                Campaign Description &amp; Notes
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Key messaging, launch milestones, deliverables..."
                className={`${STUDIO_TOKENS.inputField} min-h-[72px] text-xs`}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Cancel
            </button>
            <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
              Save Campaign
            </button>
          </div>
        </form>
      )}

      {/* Master-Detail Campaign Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-2.5">
          {filteredCampaigns.length === 0 ? (
            <div className={`${SURFACE_TOKENS.card} p-8 text-center`}>
              <Megaphone
                className="h-7 w-7 text-[var(--cf-text-muted)] mx-auto mb-2"
                strokeWidth={ICON_STROKE_WIDTH}
              />
              <p className="text-xs text-[var(--cf-text-muted)]">
                No campaigns found. Create a campaign to organize linked projects, schedules, assets, and real analytics.
              </p>
            </div>
          ) : (
            filteredCampaigns.map((camp) => {
              const prog = computeCampaignProgress({
                campaign: camp,
                tasks,
                reviewItems,
                todayIso,
              });
              const active = selectedCampaign?.id === camp.id;
              return (
                <button
                  key={camp.id}
                  type="button"
                  onClick={() => setSelectedId(camp.id)}
                  className={`w-full text-start rounded-[var(--cf-radius-lg)] border p-4 cursor-pointer transition-colors space-y-2.5 ${
                    active
                      ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)]/50'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--cf-text-primary)] truncate">
                        {camp.name}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)] mt-0.5">
                        {camp.startDate} → {camp.endDate}
                      </div>
                    </div>
                    <StatusBadge
                      label={camp.status}
                      tone={mapCampaignStatusTone(camp.status)}
                      showDefaultIcon={false}
                    />
                  </div>
                  <ProgressBar
                    value={prog.progressPct ?? 0}
                    size="sm"
                    tone={prog.progressPct === 100 ? 'success' : 'primary'}
                  />
                  <div className="flex items-center justify-between text-[11px] text-[var(--cf-text-muted)]">
                    <span>{camp.projectIds.length} project(s)</span>
                    <span className="font-mono tabular-nums">
                      {prog.completedTasks}/{prog.totalTasks} tasks done
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Campaign Detail View */}
        <div className="lg:col-span-8 space-y-5">
          {!selectedCampaign || !selectedProgress || !selectedAnalytics ? (
            <div className={`${SURFACE_TOKENS.card} p-10 text-center text-xs text-[var(--cf-text-muted)]`}>
              Select a campaign to inspect its timeline, tasks, assets, and real Analytics Lab performance.
            </div>
          ) : (
            <>
              <div className={`${SURFACE_TOKENS.card} p-5 space-y-4`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[var(--cf-text-primary)]">
                        {selectedCampaign.name}
                      </h3>
                      <StatusBadge
                        label={selectedCampaign.status}
                        tone={mapCampaignStatusTone(selectedCampaign.status)}
                      />
                    </div>
                    <p className="text-xs text-[var(--cf-text-secondary)]">
                      {selectedCampaign.goal ||
                        selectedCampaign.description ||
                        'No goal set yet'}
                    </p>
                    <MetadataRow
                      items={[
                        `${selectedCampaign.startDate} → ${selectedCampaign.endDate}`,
                        selectedCampaign.platforms.join(', ') ||
                          'No platforms selected',
                      ]}
                    />
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(selectedCampaign)}
                      className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-3 py-1`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const dup = duplicateCampaignSafely(selectedCampaign);
                        onUpsertCampaign(dup);
                        setSelectedId(dup.id);
                      }}
                      className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-3 py-1`}
                    >
                      <Copy className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                      <span>Duplicate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCampaign(selectedCampaign.id)}
                      className="p-2 rounded-[var(--cf-radius-md)] text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)] cursor-pointer"
                      aria-label={`Delete ${selectedCampaign.name}`}
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
                    </button>
                  </div>
                </div>

                {/* Real Progress Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className={`${SURFACE_TOKENS.cardInset} p-3`}>
                    <div className="text-[11px] text-[var(--cf-text-muted)]">
                      Task Progress
                    </div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[var(--cf-text-primary)] mt-0.5">
                      {selectedProgress.progressPct !== null
                        ? `${selectedProgress.progressPct}%`
                        : 'No tasks'}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)]">
                      {selectedProgress.completedTasks}/{selectedProgress.totalTasks}{' '}
                      completed
                    </div>
                  </div>
                  <div className={`${SURFACE_TOKENS.cardInset} p-3`}>
                    <div className="text-[11px] text-[var(--cf-text-muted)]">
                      Linked Projects
                    </div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[var(--cf-text-primary)] mt-0.5">
                      {selectedProgress.linkedProjectsCount}
                    </div>
                    <div className="text-[11px] text-[var(--cf-text-muted)]">
                      {selectedProgress.publishedCount} published
                    </div>
                  </div>
                  <div className={`${SURFACE_TOKENS.cardInset} p-3`}>
                    <div className="text-[11px] text-[var(--cf-text-muted)]">
                      Tracked Views
                    </div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[var(--cf-primary-text)] mt-0.5">
                      {selectedAnalytics.totalViews !== null
                        ? selectedAnalytics.totalViews.toLocaleString()
                        : 'No data'}
                    </div>
                    <div className="text-[11px] text-[var(--cf-text-muted)]">
                      {selectedAnalytics.matchedSnapshotsCount} Analytics record(s)
                    </div>
                  </div>
                  <div className={`${SURFACE_TOKENS.cardInset} p-3`}>
                    <div className="text-[11px] text-[var(--cf-text-muted)]">
                      Campaign ROI
                    </div>
                    <div className="text-lg font-bold font-mono tabular-nums text-[var(--cf-success-text)] mt-0.5">
                      {selectedAnalytics.roiAvailable &&
                      selectedAnalytics.roiPct !== null
                        ? `${selectedAnalytics.roiPct}%`
                        : 'N/A'}
                    </div>
                    <div
                      className="text-[11px] text-[var(--cf-text-muted)] truncate"
                      title={selectedAnalytics.roiNote}
                    >
                      {selectedAnalytics.roiAvailable
                        ? 'From user cost & revenue'
                        : 'Needs spend & revenue'}
                    </div>
                  </div>
                </div>

                {/* Honest Analytics & ROI Note */}
                <Alert
                  tone="info"
                  title="Analytics Basis"
                  description={
                    <>
                      {selectedAnalytics.matchedSnapshotsCount > 0
                        ? `Aggregated from ${selectedAnalytics.matchedSnapshotsCount} real Analytics Lab snapshot(s) (${selectedAnalytics.sourcesUsed.join(', ')}). `
                        : 'No Analytics Lab metric snapshots are linked to this campaign yet. '}
                      {selectedAnalytics.roiNote}
                    </>
                  }
                />
              </div>

              {/* Linked Projects, Tasks & Schedule */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SectionPanel
                  title={`Associated Tasks (${campaignTasks.length})`}
                  padding="sm"
                  headerAction={
                    <FolderKanban
                      className="h-4 w-4 text-[var(--cf-primary)]"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                  }
                >
                  {campaignTasks.length === 0 ? (
                    <p className="text-xs text-[var(--cf-text-muted)]">
                      No tasks linked to this campaign or its projects yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto">
                      {campaignTasks.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between gap-2 rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs"
                        >
                          <span className="text-[var(--cf-text-primary)] truncate">
                            {t.title}
                          </span>
                          <span className="text-[11px] text-[var(--cf-text-muted)] shrink-0">
                            {t.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                <SectionPanel
                  title={`Campaign Content Schedule (${campaignCalendarItems.length})`}
                  padding="sm"
                  headerAction={
                    <Calendar
                      className="h-4 w-4 text-[var(--cf-info)]"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                  }
                >
                  {campaignCalendarItems.length === 0 ? (
                    <p className="text-xs text-[var(--cf-text-muted)]">
                      No Content Planner entries linked to this campaign&apos;s projects yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto">
                      {campaignCalendarItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs"
                        >
                          <span className="text-[var(--cf-text-primary)] truncate">
                            {item.title}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-[var(--cf-primary-text)] shrink-0">
                            {item.plannedDate}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="pt-3 mt-3 border-t border-[var(--cf-border-subtle)] text-[11px] text-[var(--cf-text-muted)] flex items-center gap-1.5">
                    <BarChart3 className="h-3.5 w-3.5 shrink-0" strokeWidth={ICON_STROKE_WIDTH} />
                    <span>
                      Assets referenced: {selectedCampaign.mediaAssetIds.length} media ·{' '}
                      {designs.filter((d) => d.campaignId === selectedCampaign.id).length}{' '}
                      designs ({mediaAssets.length} total in Media Library)
                    </span>
                  </div>
                </SectionPanel>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
