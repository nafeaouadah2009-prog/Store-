import React, { useMemo, useState } from 'react';
import {
  Archive,
  Bookmark,
  Clock,
  Edit3,
  FileEdit,
  Folder,
  FolderPlus,
  Layers,
  Trash2,
} from 'lucide-react';
import type { IdeaCollection, IdeaItem } from '../../types/creatorflow';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import { Alert, ModalDialog } from '../ui';
import {
  COLLECTION_COLOR_CLASSES,
  getIdeaStatus,
  IdeaWorkspaceView,
} from '../../utils/ideaLabUtils';
import { getTodayIsoDate } from '../../utils/projectMetrics';

interface IdeaCollectionsBarProps {
  ideas: IdeaItem[];
  collections: IdeaCollection[];
  activeView: IdeaWorkspaceView;
  activeCollectionId: string | null;
  onSelectView: (view: IdeaWorkspaceView, collectionId?: string | null) => void;
  onCreateCollection: (collection: IdeaCollection) => void;
  onUpdateCollection: (collection: IdeaCollection) => void;
  onDeleteCollection: (collectionId: string) => void;
}

const COLOR_OPTIONS: Array<{ value: IdeaCollection['color']; label: string }> = [
  { value: 'cyan', label: 'Cyan' },
  { value: 'violet', label: 'Indigo' },
  { value: 'emerald', label: 'Emerald' },
  { value: 'amber', label: 'Amber' },
  { value: 'rose', label: 'Rose' },
  { value: 'slate', label: 'Slate' },
];

export const IdeaCollectionsBar: React.FC<IdeaCollectionsBarProps> = ({
  ideas,
  collections,
  activeView,
  activeCollectionId,
  onSelectView,
  onCreateCollection,
  onUpdateCollection,
  onDeleteCollection,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<IdeaCollection | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<IdeaCollection['color']>('cyan');

  const [pendingDelete, setPendingDelete] = useState<IdeaCollection | null>(null);

  const counts = useMemo(() => {
    let allActive = 0;
    let saved = 0;
    let recent = 0;
    let draft = 0;
    let archived = 0;
    const byCollection: Record<string, number> = {};

    for (const idea of ideas) {
      const st = getIdeaStatus(idea);
      if (st === 'archived') {
        archived += 1;
        continue;
      }
      allActive += 1;
      if (idea.isSaved) saved += 1;
      if (st === 'draft') draft += 1;
      const hasDev =
        st !== 'draft' ||
        Boolean(idea.evaluation) ||
        Boolean(idea.aiSuggestions && idea.aiSuggestions.length > 0) ||
        Boolean(
          idea.research &&
            (idea.research.sources.length > 0 ||
              idea.research.questions.length > 0 ||
              idea.research.notes.trim().length > 0)
        );
      if (hasDev) recent += 1;
      if (idea.collectionId) {
        byCollection[idea.collectionId] = (byCollection[idea.collectionId] || 0) + 1;
      }
    }

    return { allActive, saved, recent, draft, archived, byCollection };
  }, [ideas]);

  const openCreateModal = () => {
    setEditingCollection(null);
    setName('');
    setDescription('');
    setColor('cyan');
    setModalOpen(true);
  };

  const openEditModal = (col: IdeaCollection) => {
    setEditingCollection(col);
    setName(col.name);
    setDescription(col.description || '');
    setColor(col.color);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const today = getTodayIsoDate();

    if (editingCollection) {
      onUpdateCollection({
        ...editingCollection,
        name: cleanName,
        description: description.trim(),
        color,
        updatedAt: today,
      });
    } else {
      const created: IdeaCollection = {
        id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        description: description.trim(),
        color,
        createdAt: today,
        updatedAt: today,
      };
      onCreateCollection(created);
    }
    setModalOpen(false);
  };

  const viewItems: Array<{
    id: IdeaWorkspaceView;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'all',
      label: 'All Ideas',
      count: counts.allActive,
      icon: <Layers className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: 'saved',
      label: 'Saved',
      count: counts.saved,
      icon: <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: 'recent',
      label: 'Developed',
      count: counts.recent,
      icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: 'draft',
      label: 'Drafts',
      count: counts.draft,
      icon: <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: 'archived',
      label: 'Archived',
      count: counts.archived,
      icon: <Archive className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ];

  const pendingDeleteCount = pendingDelete
    ? ideas.filter((i) => i.collectionId === pendingDelete.id).length
    : 0;

  return (
    <div className="rounded-[14px] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-4 shadow-[var(--cf-shadow-xs)]">
      {/* Workspace Views */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Idea workspace views"
          className="flex flex-wrap items-center gap-1.5"
        >
          {viewItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectView(item.id, null)}
                className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap min-h-[38px] ${
                  isActive
                    ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                    : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-default)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <span
                  className={
                    isActive
                      ? 'text-[var(--cf-primary-text)]'
                      : 'text-[var(--cf-text-muted)]'
                  }
                >
                  {item.icon}
                </span>
                <span>{item.label}</span>
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                    isActive
                      ? 'bg-[var(--cf-primary)]/15 text-[var(--cf-primary-text)]'
                      : 'bg-[var(--cf-bg-surface)] text-[var(--cf-text-muted)]'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className={STUDIO_TOKENS.btnSecondary}
        >
          <FolderPlus
            className="h-3.5 w-3.5 text-[var(--cf-primary-text)]"
            aria-hidden="true"
          />
          <span>New Collection</span>
        </button>
      </div>

      {/* Collections Row */}
      <div className="pt-3 border-t border-[var(--cf-border-subtle)]">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)]">
            <Folder className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Collections ({collections.length})</span>
          </div>
          {activeView === 'collection' && (
            <button
              type="button"
              onClick={() => onSelectView('all', null)}
              className="text-[11px] font-semibold text-[var(--cf-primary-text)] hover:underline cursor-pointer"
            >
              Show all ideas
            </button>
          )}
        </div>

        {collections.length === 0 ? (
          <p className="text-xs text-[var(--cf-text-muted)]">
            No collections yet. Group ideas by series, campaign, or channel pillar.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {collections.map((col) => {
              const isSelected =
                activeView === 'collection' && activeCollectionId === col.id;
              const palette =
                COLLECTION_COLOR_CLASSES[col.color] || COLLECTION_COLOR_CLASSES.cyan;
              const count = counts.byCollection[col.id] || 0;

              return (
                <div
                  key={col.id}
                  className={`group inline-flex items-center rounded-[10px] border transition-colors ${
                    isSelected
                      ? palette.activeBg
                      : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-default)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectView('collection', col.id)}
                    className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium cursor-pointer min-h-[34px]"
                    title={col.description || col.name}
                  >
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${palette.dot}`}
                      aria-hidden="true"
                    />
                    <span className="truncate max-w-[160px]">{col.name}</span>
                    <span className="font-mono text-[11px] opacity-75 tabular-nums">
                      {count}
                    </span>
                  </button>

                  <div className="flex items-center pe-1 gap-0.5 border-s border-[var(--cf-border-subtle)] ps-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(col)}
                      className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] rounded-md cursor-pointer transition-colors"
                      aria-label={`Edit collection ${col.name}`}
                      title={`Edit ${col.name}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(col)}
                      className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] rounded-md cursor-pointer transition-colors"
                      aria-label={`Delete collection ${col.name}`}
                      title={`Delete ${col.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Collection Modal */}
      <ModalDialog
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCollection ? 'Edit Collection' : 'Create Idea Collection'}
        subtitle="Organize concepts into series, campaigns, or research themes."
        size="sm"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="idea-col-name"
              className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
            >
              Collection Name <span className="text-[var(--cf-danger-text)]">*</span>
            </label>
            <input
              id="idea-col-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Q4 YouTube Series"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <label
              htmlFor="idea-col-desc"
              className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
            >
              Description (optional)
            </label>
            <textarea
              id="idea-col-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What kind of ideas belong here?"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5">
              Color Accent
            </span>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((opt) => {
                const palette = COLLECTION_COLOR_CLASSES[opt.value];
                const selected = color === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setColor(opt.value)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                      selected
                        ? palette.activeBg
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-default)]'
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${palette.dot}`}
                      aria-hidden="true"
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--cf-border-subtle)]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Cancel
            </button>
            <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
              {editingCollection ? 'Save Collection' : 'Create Collection'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Safe Delete Collection Modal */}
      <ModalDialog
        isOpen={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Delete Collection?"
        subtitle="Your ideas are safe — only the collection folder will be removed."
        size="sm"
      >
        {pendingDelete && (
          <div className="space-y-4">
            <Alert
              tone="info"
              title="Ideas inside remain preserved"
              description={
                <>
                  Deleting{' '}
                  <strong className="font-semibold text-[var(--cf-text-primary)]">
                    {pendingDelete.name}
                  </strong>{' '}
                  will <strong>never delete any ideas</strong>.{' '}
                  {pendingDeleteCount > 0 ? (
                    <>
                      All <span className="font-mono font-semibold">{pendingDeleteCount}</span>{' '}
                      assigned idea{pendingDeleteCount === 1 ? '' : 's'} will remain in your Idea Lab
                      as <strong>Unassigned</strong>.
                    </>
                  ) : (
                    <>This collection currently has no assigned ideas.</>
                  )}
                </>
              }
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className={STUDIO_TOKENS.btnSecondary}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const idToDelete = pendingDelete.id;
                  setPendingDelete(null);
                  if (activeView === 'collection' && activeCollectionId === idToDelete) {
                    onSelectView('all', null);
                  }
                  onDeleteCollection(idToDelete);
                }}
                className={STUDIO_TOKENS.btnDanger}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete Collection</span>
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
