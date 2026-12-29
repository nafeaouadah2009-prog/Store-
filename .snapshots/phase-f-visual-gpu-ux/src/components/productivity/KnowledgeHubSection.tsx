import React, { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  CalendarPlus,
  CheckSquare,
  FileText,
  FolderPlus,
  Lightbulb,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  KnowledgeFolder,
  KnowledgeNote,
  KnowledgeNoteCategory,
  KnowledgeVerificationStatus,
  Project,
} from '../../types/creatorflow';
import {
  KNOWLEDGE_NOTE_CATEGORIES,
  createProductivityId,
} from '../../utils/productivityUtils';
import { StatusBadge } from '../ui/DataDisplay';
import { Alert } from '../ui/FeedbackPrimitives';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';

interface KnowledgeHubSectionProps {
  notes: KnowledgeNote[];
  folders: KnowledgeFolder[];
  projects: Project[];
  onUpsertNote: (note: KnowledgeNote) => void;
  onDeleteNote: (noteId: string) => void;
  onAddFolder: (name: string) => void;
  onConvertNote: (
    note: KnowledgeNote,
    target: 'idea' | 'project' | 'script-brief' | 'planner' | 'task'
  ) => void;
}

export const KnowledgeHubSection: React.FC<KnowledgeHubSectionProps> = ({
  notes,
  folders,
  projects,
  onUpsertNote,
  onDeleteNote,
  onAddFolder,
  onConvertNote,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<KnowledgeNoteCategory | 'All'>(
    'All'
  );
  const [folderFilter, setFolderFilter] = useState<string>('All');
  const [viewFilter, setViewFilter] = useState<
    'active' | 'favorites' | 'recent' | 'archived'
  >('active');
  const [selectedNoteId, setSelectedNoteId] = useState<string>(notes[0]?.id || '');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<KnowledgeNote | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [conversionNotice, setConversionNotice] = useState<string | null>(null);

  // Editor fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<KnowledgeNoteCategory>('Notes');
  const [content, setContent] = useState('');
  const [folderId, setFolderId] = useState<string>('');
  const [tagsText, setTagsText] = useState('');
  const [verificationStatus, setVerificationStatus] =
    useState<KnowledgeVerificationStatus>('personal-note');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceReferenceNote, setSourceReferenceNote] = useState('');
  const [linkedProjectIds, setLinkedProjectIds] = useState<string[]>([]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = notes.filter((n) => {
      if (viewFilter === 'archived') {
        if (!n.isArchived) return false;
      } else {
        if (n.isArchived) return false;
        if (viewFilter === 'favorites' && !n.isFavorite) return false;
      }
      if (categoryFilter !== 'All' && n.category !== categoryFilter) return false;
      if (folderFilter !== 'All' && n.folderId !== folderFilter) return false;
      if (q) {
        const hay =
          `${n.title} ${n.content} ${n.category} ${n.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) =>
      viewFilter === 'recent'
        ? (b.lastAccessedAt || b.updatedAt).localeCompare(
            a.lastAccessedAt || a.updatedAt
          )
        : b.updatedAt.localeCompare(a.updatedAt)
    );
  }, [notes, search, categoryFilter, folderFilter, viewFilter]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || filteredNotes[0] || null,
    [notes, selectedNoteId, filteredNotes]
  );

  const openNewNote = () => {
    setEditingNote(null);
    setTitle('');
    setCategory('Notes');
    setContent('');
    setFolderId(folderFilter !== 'All' ? folderFilter : '');
    setTagsText('');
    setVerificationStatus('personal-note');
    setSourceUrl('');
    setSourceReferenceNote('');
    setLinkedProjectIds([]);
    setIsEditorOpen(true);
  };

  const openEditNote = (note: KnowledgeNote) => {
    setEditingNote(note);
    setTitle(note.title);
    setCategory(note.category);
    setContent(note.content);
    setFolderId(note.folderId || '');
    setTagsText(note.tags.join(', '));
    setVerificationStatus(note.verificationStatus);
    setSourceUrl(note.sourceUrl || '');
    setSourceReferenceNote(note.sourceReferenceNote || '');
    setLinkedProjectIds(note.linkedProjectIds || []);
    setIsEditorOpen(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const nowIso = new Date().toISOString();
    const next: KnowledgeNote = {
      id: editingNote?.id || createProductivityId('kn'),
      title: title.trim(),
      category,
      content: content.trim(),
      folderId: folderId || null,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      isFavorite: editingNote?.isFavorite || false,
      isArchived: editingNote?.isArchived || false,
      verificationStatus,
      sourceUrl: sourceUrl.trim() || undefined,
      sourceReferenceNote: sourceReferenceNote.trim() || undefined,
      linkedProjectIds,
      linkedCampaignIds: editingNote?.linkedCampaignIds || [],
      linkedContentIds: editingNote?.linkedContentIds || [],
      lastAccessedAt: nowIso,
      createdAt: editingNote?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    onUpsertNote(next);
    setSelectedNoteId(next.id);
    setIsEditorOpen(false);
    setEditingNote(null);
  };

  const handleTriggerConvert = (
    note: KnowledgeNote,
    target: 'idea' | 'project' | 'script-brief' | 'planner' | 'task'
  ) => {
    onConvertNote(note, target);
    const labelMap = {
      idea: 'Idea Lab entry',
      project: 'Creator Project',
      'script-brief': 'Script Studio brief',
      planner: 'Content Planner item',
      task: 'Productivity Task',
    };
    setConversionNotice(`Converted "${note.title}" into a new ${labelMap[target]}.`);
  };

  return (
    <div data-cf-ui="true" className="space-y-5">
      {/* Controls & Search */}
      <div className={`${SURFACE_TOKENS.card} p-4 sm:p-5 space-y-3.5`}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openNewNote}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
              <span>New Knowledge Note</span>
            </button>
            <div
              role="group"
              aria-label="Filter knowledge notes view"
              className="inline-flex flex-wrap rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-1 gap-1"
            >
              {(
                [
                  { id: 'active', label: 'All Active' },
                  { id: 'favorites', label: 'Favorites' },
                  { id: 'recent', label: 'Recent' },
                  { id: 'archived', label: 'Archived' },
                ] as const
              ).map((tab) => {
                const active = viewFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewFilter(tab.id)}
                    className={`rounded-[var(--cf-radius-sm)] px-2.5 py-1 text-xs font-medium cursor-pointer min-h-[32px] transition-colors ${
                      active
                        ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] shadow-[var(--cf-shadow-xs)] border border-[var(--cf-border-subtle)]'
                        : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newFolderName.trim()) return;
              onAddFolder(newFolderName.trim());
              setNewFolderName('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="New folder name..."
              className={`${STUDIO_TOKENS.inputField} w-44 py-2 text-xs`}
            />
            <button type="submit" className={STUDIO_TOKENS.btnSecondary}>
              <FolderPlus className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
              <span>Add</span>
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search
              className="h-3.5 w-3.5 text-[var(--cf-text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={ICON_STROKE_WIDTH}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes, hooks, guidelines, tags..."
              className={`${STUDIO_TOKENS.inputField} ps-9 py-2 text-xs`}
            />
          </div>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as KnowledgeNoteCategory | 'All')
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="All">All 12 Categories</option>
            {KNOWLEDGE_NOTE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by folder"
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className={STUDIO_TOKENS.selectField}
          >
            <option value="All">All Folders</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        {conversionNotice && (
          <Alert
            tone="success"
            description={conversionNotice}
            onDismiss={() => setConversionNotice(null)}
          />
        )}
      </div>

      {/* Create / Edit Drawer */}
      {isEditorOpen && (
        <form
          onSubmit={handleSaveNote}
          className={`${SURFACE_TOKENS.cardElevated} border-[var(--cf-primary-border)] p-5 space-y-4`}
        >
          <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-3">
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              {editingNote ? 'Edit Knowledge Entry' : 'New Knowledge Entry'}
            </h3>
            <button
              type="button"
              aria-label="Close knowledge editor"
              onClick={() => setIsEditorOpen(false)}
              className={STUDIO_TOKENS.btnIcon}
            >
              <X className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="md:col-span-2">
              <label className={STUDIO_TOKENS.labelField}>Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., High-Retention Hook Formulas"
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className={STUDIO_TOKENS.labelField}>
                Category (12 types)
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as KnowledgeNoteCategory)
                }
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                {KNOWLEDGE_NOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={STUDIO_TOKENS.labelField}>Folder</label>
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                <option value="">No Folder</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={STUDIO_TOKENS.labelField}>
                Verification Provenance
              </label>
              <select
                value={verificationStatus}
                onChange={(e) =>
                  setVerificationStatus(
                    e.target.value as KnowledgeVerificationStatus
                  )
                }
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                <option value="personal-note">
                  Personal Note / Unverified Draft
                </option>
                <option value="externally-verified">
                  Externally Verified Research (Source Provided)
                </option>
              </select>
            </div>
            <div>
              <label className={STUDIO_TOKENS.labelField}>
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="hooks, brand-voice, retention"
                className={`${STUDIO_TOKENS.inputField} text-xs`}
              />
            </div>

            {verificationStatus === 'externally-verified' && (
              <>
                <div className="md:col-span-2">
                  <label className={STUDIO_TOKENS.labelField}>
                    Verified Reference URL (user-supplied)
                  </label>
                  <input
                    type="url"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://..."
                    className={`${STUDIO_TOKENS.inputField} text-xs`}
                  />
                </div>
                <div>
                  <label className={STUDIO_TOKENS.labelField}>
                    Source Context Note
                  </label>
                  <input
                    type="text"
                    value={sourceReferenceNote}
                    onChange={(e) => setSourceReferenceNote(e.target.value)}
                    placeholder="e.g., Official report Q1"
                    className={`${STUDIO_TOKENS.inputField} text-xs`}
                  />
                </div>
              </>
            )}

            <div className="md:col-span-3">
              <label className={STUDIO_TOKENS.labelField}>Content *</label>
              <textarea
                rows={6}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write reusable hooks, guidelines, CTA formulas, or research findings..."
                className={`${STUDIO_TOKENS.inputField} min-h-[140px] text-xs`}
              />
            </div>

            <div className="md:col-span-3">
              <label className={STUDIO_TOKENS.labelField}>Link to Projects</label>
              <div className="flex flex-wrap gap-1.5">
                {projects.map((p) => {
                  const linked = linkedProjectIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setLinkedProjectIds((prev) =>
                          linked
                            ? prev.filter((id) => id !== p.id)
                            : [...prev, p.id]
                        )
                      }
                      className={`rounded-[var(--cf-radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                        linked
                          ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] font-semibold'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)]'
                      }`}
                    >
                      {p.title}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
            <button
              type="button"
              onClick={() => setIsEditorOpen(false)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Cancel
            </button>
            <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
              Save Knowledge Entry
            </button>
          </div>
        </form>
      )}

      {/* List + Reader & 1-Click Converters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className={`lg:col-span-5 ${SURFACE_TOKENS.card} divide-y divide-[var(--cf-border-subtle)] max-h-[560px] overflow-y-auto`}
        >
          {filteredNotes.length === 0 ? (
            <div className="p-8 text-center">
              <BookOpen
                className="h-7 w-7 text-[var(--cf-text-muted)] mx-auto mb-2"
                strokeWidth={ICON_STROKE_WIDTH}
              />
              <p className="text-xs text-[var(--cf-text-muted)]">
                No knowledge entries match this view. Add hooks, guidelines, CTA libraries, or verified research notes.
              </p>
            </div>
          ) : (
            filteredNotes.map((note) => (
              <div
                key={note.id}
                onClick={() => {
                  setSelectedNoteId(note.id);
                  onUpsertNote({
                    ...note,
                    lastAccessedAt: new Date().toISOString(),
                  });
                }}
                className={`p-3.5 cursor-pointer transition-colors ${
                  selectedNote?.id === note.id
                    ? 'bg-[var(--cf-primary-soft)]'
                    : 'hover:bg-[var(--cf-bg-surface)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                      {note.title}
                    </div>
                    <div className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                      {note.category} ·{' '}
                      <span
                        className={
                          note.verificationStatus === 'externally-verified'
                            ? 'text-[var(--cf-success-text)] font-medium'
                            : 'text-[var(--cf-text-muted)]'
                        }
                      >
                        {note.verificationStatus === 'externally-verified'
                          ? 'Externally Verified'
                          : 'Personal Note'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Toggle favorite"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpsertNote({
                        ...note,
                        isFavorite: !note.isFavorite,
                        updatedAt: new Date().toISOString(),
                      });
                    }}
                    className={`p-1 cursor-pointer ${
                      note.isFavorite
                        ? 'text-[var(--cf-warning)]'
                        : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                  </button>
                </div>
                <p className="text-xs text-[var(--cf-text-muted)] mt-1.5 line-clamp-2">
                  {note.content}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {!selectedNote ? (
            <div className={`${SURFACE_TOKENS.card} p-10 text-center text-xs text-[var(--cf-text-muted)]`}>
              Select a knowledge entry to read, edit, or convert into a CreatorFlow workflow item.
            </div>
          ) : (
            <div className={`${SURFACE_TOKENS.card} p-5 space-y-4`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <h3 className="text-base font-bold text-[var(--cf-text-primary)]">
                    {selectedNote.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--cf-text-muted)]">
                    <span className="font-medium text-[var(--cf-text-secondary)]">
                      {selectedNote.category}
                    </span>
                    <StatusBadge
                      label={
                        selectedNote.verificationStatus === 'externally-verified'
                          ? 'Externally Verified Research'
                          : 'Personal Note (Unverified)'
                      }
                      tone={
                        selectedNote.verificationStatus === 'externally-verified'
                          ? 'success'
                          : 'warning'
                      }
                      icon={
                        <ShieldCheck
                          className="h-3 w-3"
                          strokeWidth={ICON_STROKE_WIDTH}
                        />
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditNote(selectedNote)}
                    className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-3 py-1`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpsertNote({
                        ...selectedNote,
                        isArchived: !selectedNote.isArchived,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-3 py-1`}
                  >
                    {selectedNote.isArchived ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                        <span>Restore</span>
                      </>
                    ) : (
                      <>
                        <Archive className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                        <span>Archive</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Delete note"
                    onClick={() => onDeleteNote(selectedNote.id)}
                    className="p-2 rounded-[var(--cf-radius-md)] text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
                  </button>
                </div>
              </div>

              {selectedNote.sourceUrl && (
                <Alert
                  tone="success"
                  title="Reference Source"
                  description={
                    <>
                      <span className="underline break-all">
                        {selectedNote.sourceUrl}
                      </span>
                      {selectedNote.sourceReferenceNote
                        ? ` — ${selectedNote.sourceReferenceNote}`
                        : ''}
                    </>
                  }
                />
              )}

              <div className={`${SURFACE_TOKENS.cardInset} p-4 text-xs text-[var(--cf-text-primary)] whitespace-pre-wrap leading-relaxed min-h-[160px]`}>
                {selectedNote.content}
              </div>

              {selectedNote.tags.length > 0 && (
                <div className="text-xs text-[var(--cf-text-muted)]">
                  Tags:{' '}
                  <span className="text-[var(--cf-primary-text)] font-medium">
                    {selectedNote.tags.join(', ')}
                  </span>
                </div>
              )}

              {/* 1-Click Workflow Conversions */}
              <div className="pt-3 border-t border-[var(--cf-border-subtle)] space-y-2.5">
                <div className="text-xs font-semibold text-[var(--cf-text-secondary)]">
                  Convert Directly Into CreatorFlow Modules
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleTriggerConvert(selectedNote, 'idea')}
                    className={`${STUDIO_TOKENS.btnSecondary} min-h-[36px] px-3 py-1.5`}
                  >
                    <Lightbulb
                      className="h-3.5 w-3.5 text-[var(--cf-warning)]"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                    <span>Send to Idea Lab</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTriggerConvert(selectedNote, 'project')}
                    className={`${STUDIO_TOKENS.btnSecondary} min-h-[36px] px-3 py-1.5`}
                  >
                    <FolderPlus
                      className="h-3.5 w-3.5 text-[var(--cf-primary)]"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                    <span>Create Project</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleTriggerConvert(selectedNote, 'script-brief')
                    }
                    className={`${STUDIO_TOKENS.btnSecondary} min-h-[36px] px-3 py-1.5`}
                  >
                    <FileText
                      className="h-3.5 w-3.5 text-[var(--cf-info)]"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                    <span>Create Script Brief</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTriggerConvert(selectedNote, 'planner')}
                    className={`${STUDIO_TOKENS.btnSecondary} min-h-[36px] px-3 py-1.5`}
                  >
                    <CalendarPlus
                      className="h-3.5 w-3.5 text-[var(--cf-success)]"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                    <span>Add Planner Item</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTriggerConvert(selectedNote, 'task')}
                    className={`${STUDIO_TOKENS.btnSecondary} min-h-[36px] px-3 py-1.5`}
                  >
                    <CheckSquare
                      className="h-3.5 w-3.5 text-[var(--cf-primary)]"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                    <span>Create Task</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
