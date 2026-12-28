import React, { useState } from 'react';
import {
  Archive,
  CalendarRange,
  Edit3,
  Filter,
  Flag,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  PlannerCampaign,
  PlannerItem,
  PlannerPlatformId,
} from '../../types/creatorflow';
import { ModalDialog } from '../ui/ModalDialog';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import {
  addDaysIso,
  CAMPAIGN_COLOR_CLASSES,
  computeCampaignProgress,
  PLANNER_PLATFORM_CATALOG,
  PLANNER_PLATFORM_LIST,
} from '../../utils/plannerUtils';
import { getTodayIsoDate } from '../../utils/projectMetrics';

interface CampaignManagerPanelProps {
  campaigns: PlannerCampaign[];
  plannerItems: PlannerItem[];
  activeCampaignFilterId: string;
  onFilterByCampaign: (campaignId: string) => void;
  onCreateCampaign: (campaign: PlannerCampaign) => void;
  onUpdateCampaign: (campaign: PlannerCampaign) => void;
  onDeleteCampaign: (campaignId: string) => void;
  onScheduleInCampaign: (campaignId: string) => void;
}

const COLORS: PlannerCampaign['color'][] = [
  'violet',
  'cyan',
  'emerald',
  'amber',
  'rose',
  'indigo',
];

export const CampaignManagerPanel: React.FC<CampaignManagerPanelProps> = ({
  campaigns,
  plannerItems,
  activeCampaignFilterId,
  onFilterByCampaign,
  onCreateCampaign,
  onUpdateCampaign,
  onDeleteCampaign,
  onScheduleInCampaign,
}) => {
  const [showArchived, setShowArchived] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<PlannerCampaign | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PlannerCampaign | null>(null);

  const [name, setName] = useState('');
  const [objective, setObjective] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState(getTodayIsoDate());
  const [endDate, setEndDate] = useState(addDaysIso(getTodayIsoDate(), 30));
  const [targetPlatforms, setTargetPlatforms] = useState<PlannerPlatformId[]>([
    'YouTube',
    'LinkedIn',
  ]);
  const [color, setColor] = useState<PlannerCampaign['color']>('violet');

  const visibleCampaigns = campaigns.filter((c) =>
    showArchived ? Boolean(c.isArchived) : !c.isArchived
  );

  const openCreate = () => {
    const today = getTodayIsoDate();
    setEditing(null);
    setName('');
    setObjective('');
    setDescription('');
    setStartDate(today);
    setEndDate(addDaysIso(today, 30));
    setTargetPlatforms(['YouTube', 'LinkedIn', 'TikTok']);
    setColor('violet');
    setIsFormOpen(true);
  };

  const openEdit = (camp: PlannerCampaign) => {
    setEditing(camp);
    setName(camp.name);
    setObjective(camp.objective);
    setDescription(camp.description || '');
    setStartDate(camp.startDate);
    setEndDate(camp.endDate);
    setTargetPlatforms(camp.targetPlatforms || ['YouTube']);
    setColor(camp.color || 'violet');
    setIsFormOpen(true);
  };

  const togglePlatform = (pid: PlannerPlatformId) => {
    setTargetPlatforms((prev) =>
      prev.includes(pid) ? (prev.length > 1 ? prev.filter((p) => p !== pid) : prev) : [...prev, pid]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const today = getTodayIsoDate();
    if (editing) {
      onUpdateCampaign({
        ...editing,
        name: name.trim(),
        objective: objective.trim() || 'Coordinated multi-platform campaign',
        description: description.trim(),
        startDate,
        endDate,
        targetPlatforms,
        color,
        updatedAt: today,
      });
    } else {
      onCreateCampaign({
        id: `camp-${Date.now()}`,
        name: name.trim(),
        objective: objective.trim() || 'Coordinated multi-platform campaign',
        description: description.trim(),
        startDate,
        endDate,
        targetPlatforms,
        color,
        isArchived: false,
        createdAt: today,
        updatedAt: today,
      });
    }
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div>
          <h2 className={STUDIO_TOKENS.sectionTitle}>Content Campaigns</h2>
          <p className="text-xs text-[var(--cf-text-muted)] mt-1">
            Group launches, series, and multi-platform sprints with live progress tracking. Deleting
            a campaign safely preserves all linked content as unassigned.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {showArchived
                ? `Active (${campaigns.filter((c) => !c.isArchived).length})`
                : `Archived (${campaigns.filter((c) => c.isArchived).length})`}
            </span>
          </button>
          <button type="button" onClick={openCreate} className={STUDIO_TOKENS.btnPrimary}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Campaign</span>
          </button>
        </div>
      </div>

      {visibleCampaigns.length === 0 ? (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-8 text-center space-y-3`}>
          <Flag className="h-8 w-8 text-[var(--cf-text-muted)] mx-auto" />
          <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
            {showArchived ? 'No Archived Campaigns' : 'No Active Campaigns Yet'}
          </div>
          <p className="text-xs text-[var(--cf-text-muted)] max-w-md mx-auto">
            Create a campaign to group related videos, posts, and newsletters under a shared
            objective and date range.
          </p>
          {!showArchived && (
            <button type="button" onClick={openCreate} className={STUDIO_TOKENS.btnPrimary}>
              <Plus className="h-4 w-4" />
              <span>Create First Campaign</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleCampaigns.map((camp) => {
            const prog = computeCampaignProgress(camp, plannerItems);
            const palette = CAMPAIGN_COLOR_CLASSES[camp.color] || CAMPAIGN_COLOR_CLASSES.violet;
            const isFiltered = activeCampaignFilterId === camp.id;

            return (
              <article
                key={camp.id}
                className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${palette.dot}`} />
                      <h3 className="text-base font-semibold text-[var(--cf-text-primary)] truncate">
                        {camp.name}
                      </h3>
                    </div>
                    <p className="text-xs text-[var(--cf-text-secondary)] mt-1 leading-relaxed">
                      {camp.objective}
                    </p>
                  </div>
                  <span
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono font-semibold shrink-0 tabular-nums ${palette.badge}`}
                  >
                    {prog.percentComplete}%
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--cf-text-muted)] font-mono">
                  <span className="inline-flex items-center gap-1">
                    <CalendarRange className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                    {camp.startDate} → {camp.endDate}
                  </span>
                  <span>
                    {prog.total} planned · {prog.published} published · {prog.ready} ready
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="h-2 w-full rounded-full bg-[var(--cf-bg-surface)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${palette.bar}`}
                      style={{ width: `${prog.percentComplete}%` }}
                    />
                  </div>
                </div>

                {/* Target Platforms */}
                <div className="flex flex-wrap gap-1.5">
                  {camp.targetPlatforms.map((pid) => (
                    <span
                      key={pid}
                      className="rounded-md border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2 py-0.5 text-[11px] font-medium text-[var(--cf-text-secondary)]"
                    >
                      {PLANNER_PLATFORM_CATALOG[pid]?.label || pid}
                    </span>
                  ))}
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-[var(--cf-border-subtle)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onFilterByCampaign(isFiltered ? 'All' : camp.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors ${
                        isFiltered
                          ? 'border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] text-[var(--cf-accent-text)]'
                          : 'border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:border-[var(--cf-border-strong)]'
                      }`}
                    >
                      <Filter className="h-3.5 w-3.5" />
                      <span>{isFiltered ? 'Filtered on Calendar' : 'View on Calendar'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onScheduleInCampaign(camp.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary)] hover:text-[var(--cf-primary-foreground)] border border-[var(--cf-primary-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--cf-primary-text)] transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Content</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(camp)}
                      aria-label={`Edit campaign ${camp.name}`}
                      className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCampaign({
                          ...camp,
                          isArchived: !camp.isArchived,
                          updatedAt: getTodayIsoDate(),
                        })
                      }
                      aria-label={camp.isArchived ? `Restore ${camp.name}` : `Archive ${camp.name}`}
                      className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-warning-text)] transition-colors"
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(camp)}
                      aria-label={`Delete campaign ${camp.name}`}
                      className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:bg-[var(--cf-danger-soft)] hover:text-[var(--cf-danger-text)] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Campaign Modal */}
      <ModalDialog
        isOpen={isFormOpen}
        title={editing ? 'Edit Campaign' : 'Create Content Campaign'}
        subtitle="Organize related deliverables across platforms under a shared goal and timeframe."
        onClose={() => setIsFormOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="camp-name" className={STUDIO_TOKENS.labelField}>
              Campaign Name *
            </label>
            <input
              id="camp-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Q1 Creator Systems Launch"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <label htmlFor="camp-obj" className={STUDIO_TOKENS.labelField}>
              Campaign Objective *
            </label>
            <input
              id="camp-obj"
              type="text"
              required
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="e.g., Publish 8 tutorials and grow newsletter list"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="camp-start" className={STUDIO_TOKENS.labelField}>
                Start Date
              </label>
              <input
                id="camp-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={`${STUDIO_TOKENS.inputField} font-mono`}
              />
            </div>
            <div>
              <label htmlFor="camp-end" className={STUDIO_TOKENS.labelField}>
                End Date
              </label>
              <input
                id="camp-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={`${STUDIO_TOKENS.inputField} font-mono`}
              />
            </div>
          </div>

          <div>
            <div className={STUDIO_TOKENS.labelField}>Target Platforms</div>
            <div className="flex flex-wrap gap-1.5">
              {PLANNER_PLATFORM_LIST.filter((p) => p !== 'Custom').map((pid) => {
                const active = targetPlatforms.includes(pid);
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => togglePlatform(pid)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] text-[var(--cf-accent-text)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    {PLANNER_PLATFORM_CATALOG[pid].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className={STUDIO_TOKENS.labelField}>Accent Color</div>
            <div className="flex items-center gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Color ${c}`}
                  className={`h-7 w-7 rounded-lg border flex items-center justify-center transition-transform ${
                    color === c
                      ? 'border-[var(--cf-text-primary)] ring-2 ring-[var(--cf-primary-border)] scale-105'
                      : 'border-[var(--cf-border-default)]'
                  } bg-[var(--cf-bg-inset)]`}
                >
                  <span className={`h-3.5 w-3.5 rounded-full ${CAMPAIGN_COLOR_CLASSES[c].dot}`} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="camp-desc" className={STUDIO_TOKENS.labelField}>
              Notes / Strategy Description
            </label>
            <textarea
              id="camp-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--cf-border-subtle)]">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Cancel
            </button>
            <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
              {editing ? 'Save Campaign' : 'Create Campaign'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Safe Delete Campaign Confirmation Modal */}
      <ModalDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Campaign Safely"
        subtitle="Your scheduled content items are protected and will NOT be deleted."
        onClose={() => setDeleteTarget(null)}
      >
        {deleteTarget && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] p-3.5 flex items-start gap-2.5 text-[var(--cf-success-text)]">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Deleting <strong>{deleteTarget.name}</strong> will preserve all{' '}
                <strong>
                  {plannerItems.filter((i) => i.campaignId === deleteTarget.id).length}
                </strong>{' '}
                associated scheduled content item(s) as unassigned standalone items.
              </p>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className={STUDIO_TOKENS.btnSecondary}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCampaign(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className={STUDIO_TOKENS.btnDanger}
              >
                Delete Campaign (Keep Content)
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
