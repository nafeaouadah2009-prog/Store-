import React, { useMemo, useState } from 'react';
import {
  BookTemplate,
  Clock,
  Copy,
  Edit3,
  FilePlus2,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { ScriptFormatType, ScriptTemplate } from '../../types/creatorflow';
import {
  formatDurationLabel,
  SCRIPT_FORMAT_TYPES,
} from '../../utils/scriptStudioUtils';

interface ScriptTemplatesPanelProps {
  templates: ScriptTemplate[];
  onUseTemplate: (template: ScriptTemplate) => void;
  onDuplicateTemplate: (template: ScriptTemplate) => void;
  onUpdateTemplate: (template: ScriptTemplate) => void;
  onDeleteTemplate: (templateId: string) => void;
}

export const ScriptTemplatesPanel: React.FC<ScriptTemplatesPanelProps> = ({
  templates,
  onUseTemplate,
  onDuplicateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
}) => {
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'built-in' | 'custom'>('all');
  const [categoryFilter, setCategoryFilter] = useState<ScriptFormatType | 'all'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editTone, setEditTone] = useState('');
  const [editCategory, setEditCategory] = useState<ScriptFormatType>('Custom');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (sourceFilter === 'built-in' && !t.isBuiltIn) return false;
      if (sourceFilter === 'custom' && t.isBuiltIn) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (q) {
        const hay = `${t.name} ${t.description} ${t.category} ${t.platform} ${t.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [templates, search, sourceFilter, categoryFilter]);

  const startEdit = (tpl: ScriptTemplate) => {
    setEditingId(tpl.id);
    setEditName(tpl.name);
    setEditDesc(tpl.description);
    setEditTone(tpl.tone);
    setEditCategory(tpl.category);
  };

  const saveEdit = (tpl: ScriptTemplate) => {
    onUpdateTemplate({
      ...tpl,
      name: editName.trim() || tpl.name,
      description: editDesc.trim(),
      tone: editTone.trim(),
      category: editCategory,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-4 min-w-0">
      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-100">
        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
        <span>
          Create new scripts from any built-in or custom template, or save your own scripts as reusable templates. Deleting a custom template never affects scripts already created from it.
        </span>
      </div>

      <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3 flex flex-col sm:flex-row gap-2 shadow-sm">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-[var(--cf-text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search script templates..."
            className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] ps-9 pe-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
          />
        </div>
        <select
          aria-label="Filter template source"
          value={sourceFilter}
          onChange={(e) =>
            setSourceFilter(e.target.value as 'all' | 'built-in' | 'custom')
          }
          className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)]"
        >
          <option value="all">All Templates ({templates.length})</option>
          <option value="built-in">
            Built-in ({templates.filter((t) => t.isBuiltIn).length})
          </option>
          <option value="custom">
            Custom ({templates.filter((t) => !t.isBuiltIn).length})
          </option>
        </select>
        <select
          aria-label="Filter template format"
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value as ScriptFormatType | 'all')
          }
          className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)]"
        >
          <option value="all">All Formats</option>
          {SCRIPT_FORMAT_TYPES.map((ft) => (
            <option key={ft} value={ft}>
              {ft}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filtered.map((tpl) => {
          const isEditing = editingId === tpl.id;
          return (
            <div
              key={tpl.id}
              className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 flex flex-col justify-between gap-3 shadow-sm"
            >
              {isEditing ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                  <textarea
                    rows={2}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={editCategory}
                      onChange={(e) =>
                        setEditCategory(e.target.value as ScriptFormatType)
                      }
                      className="rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2 py-1.5 text-xs text-[var(--cf-text-primary)]"
                    >
                      {SCRIPT_FORMAT_TYPES.map((ft) => (
                        <option key={ft} value={ft}>
                          {ft}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={editTone}
                      onChange={(e) => setEditTone(e.target.value)}
                      placeholder="Tone"
                      className="rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2 py-1.5 text-xs text-[var(--cf-text-primary)]"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-secondary)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEdit(tpl)}
                      className="px-3 py-1 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                            tpl.isBuiltIn
                              ? 'bg-violet-500/10 text-violet-700 dark:text-violet-200 border-violet-500/25'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200 border-emerald-500/25'
                          }`}
                        >
                          {tpl.isBuiltIn ? 'Built-in' : 'Custom'}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] border border-[var(--cf-border-subtle)]">
                          {tpl.category}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] border border-[var(--cf-border-subtle)]">
                          {tpl.language}
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--cf-text-muted)] inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />~
                        {formatDurationLabel(tpl.estimatedDurationSec)}
                      </span>
                    </div>

                    <h3
                      dir={tpl.language === 'Arabic' ? 'rtl' : 'ltr'}
                      className="text-sm font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5"
                    >
                      <BookTemplate className="w-3.5 h-3.5 text-[var(--cf-primary)] shrink-0" />
                      <span>{tpl.name}</span>
                    </h3>
                    <p
                      dir={tpl.language === 'Arabic' ? 'rtl' : 'ltr'}
                      className="text-xs text-[var(--cf-text-muted)] leading-relaxed"
                    >
                      {tpl.description}
                    </p>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {tpl.sections.map((sec, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-2 py-0.5 rounded bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)]"
                        >
                          {idx + 1}. {sec.title}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--cf-border-subtle)]">
                    <button
                      type="button"
                      onClick={() => onUseTemplate(tpl)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary)] hover:text-white border border-[var(--cf-primary)]/30 text-xs font-semibold text-[var(--cf-primary)] transition cursor-pointer"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      Use Template
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateTemplate(tpl)}
                      title="Duplicate as custom template"
                      className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {!tpl.isBuiltIn && (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(tpl)}
                          title="Edit custom template"
                          className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-primary)] hover:bg-[var(--cf-primary-soft)] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTemplate(tpl.id)}
                          title="Delete custom template (never deletes scripts)"
                          className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
