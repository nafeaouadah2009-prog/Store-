import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  History,
  Info,
  Link2,
  Loader2,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BrandKit,
  DesignFontFamily,
  DesignProject,
  DesignSnapshot,
  PlannerCampaign,
  PlannerItem,
  Project,
  StudioScript,
  VideoProductionProject,
} from '../../types/creatorflow';
import type {
  AiDesignActionId,
  AiDesignActionResponse,
  AiDesignConceptResponse,
} from '../../types/ai';
import {
  createDesignId,
  DESIGN_FONT_OPTIONS,
  serializeDesignToJson,
} from '../../utils/designStudioUtils';
import {
  exportDesignToJpgBlob,
  exportDesignToPdfBlob,
  exportDesignToPngBlob,
  renderDesignThumbnailDataUrl,
  renderDesignToSanitizedSvg,
  triggerBlobDownload,
} from '../../utils/designCanvasRenderer';
import {
  generateAiDesignConcept,
  runAiDesignAction,
} from '../../services/aiClientService';
import { ModalDialog } from '../ui/ModalDialog';

// ==================== 1. BRAND KIT MANAGER MODAL ====================

interface DesignBrandKitModalProps {
  isOpen: boolean;
  onClose: () => void;
  brandKits: BrandKit[];
  onSaveBrandKit: (kit: BrandKit) => void;
  onDeleteBrandKit: (kitId: string) => void;
  onApplyBrandKit?: (kit: BrandKit) => void;
}

export const DesignBrandKitModal: React.FC<DesignBrandKitModalProps> = ({
  isOpen,
  onClose,
  brandKits,
  onSaveBrandKit,
  onDeleteBrandKit,
  onApplyBrandKit,
}) => {
  const [selectedId, setSelectedId] = useState<string>(brandKits[0]?.id || '');
  const activeKit = brandKits.find((k) => k.id === selectedId) || brandKits[0] || null;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [primaryFont, setPrimaryFont] = useState<DesignFontFamily>('Outfit');
  const [secondaryFont, setSecondaryFont] = useState<DesignFontFamily>('Plus Jakarta Sans');
  const [logoLabel, setLogoLabel] = useState('');
  const [colors, setColors] = useState<BrandKit['colors']>([]);

  useEffect(() => {
    if (activeKit) {
      setName(activeKit.name);
      setDescription(activeKit.description);
      setPrimaryFont(activeKit.primaryFont);
      setSecondaryFont(activeKit.secondaryFont);
      setLogoLabel(activeKit.logoLabel || '');
      setColors(activeKit.colors);
    }
  }, [activeKit?.id, isOpen]);

  const handleCreateNewKit = () => {
    const now = new Date().toISOString().slice(0, 10);
    const created: BrandKit = {
      id: createDesignId('bkit'),
      name: `Brand Kit ${brandKits.length + 1}`,
      description: 'Custom creator visual identity.',
      colors: [
        { id: createDesignId('col'), name: 'Background', hex: '#090E1B' },
        { id: createDesignId('col'), name: 'Surface', hex: '#1E293B' },
        { id: createDesignId('col'), name: 'Accent', hex: '#22D3EE' },
        { id: createDesignId('col'), name: 'Text', hex: '#F8FAFC' },
      ],
      primaryFont: 'Outfit',
      secondaryFont: 'Plus Jakarta Sans',
      monoFont: 'JetBrains Mono',
      typographyStyles: [],
      logoLabel: 'BRAND',
      designPreferences: '',
      reusableElements: [],
      createdAt: now,
      updatedAt: now,
    };
    onSaveBrandKit(created);
    setSelectedId(created.id);
  };

  const handleSaveCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeKit || !name.trim()) return;
    onSaveBrandKit({
      ...activeKit,
      name: name.trim(),
      description: description.trim(),
      primaryFont,
      secondaryFont,
      logoLabel: logoLabel.trim(),
      colors,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      title="Brand Kits"
      subtitle="Manage reusable palettes, typography pairings, and logo marks across your designs."
      onClose={onClose}
      size="xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-2 border-b md:border-b-0 md:border-e border-[var(--cf-border-subtle)] pb-4 md:pb-0 md:pe-4">
          <button
            type="button"
            onClick={handleCreateNewKit}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            New Brand Kit
          </button>

          <div className="space-y-1.5">
            {brandKits.map((kit) => (
              <button
                key={kit.id}
                type="button"
                onClick={() => setSelectedId(kit.id)}
                className={`w-full text-start p-3 rounded-xl border transition-colors cursor-pointer ${
                  activeKit?.id === kit.id
                    ? 'border-cyan-500/60 bg-cyan-500/10'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-border-strong)] hover:bg-[var(--cf-bg-hover)]'
                }`}
              >
                <p className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">{kit.name}</p>
                <div className="flex gap-1 mt-1.5">
                  {kit.colors.slice(0, 5).map((c) => (
                    <span
                      key={c.id}
                      className="w-4 h-4 rounded-xs border border-[var(--cf-border-strong)]"
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        {activeKit && (
          <form onSubmit={handleSaveCurrent} className="md:col-span-2 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Brand Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-sm text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Logo / Watermark Text</label>
                <input
                  type="text"
                  value={logoLabel}
                  onChange={(e) => setLogoLabel(e.target.value)}
                  placeholder="e.g. CREATORFLOW"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-sm text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Description & Guidelines</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Primary Display Font</label>
                <select
                  value={primaryFont}
                  onChange={(e) => setPrimaryFont(e.target.value as DesignFontFamily)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                >
                  {DESIGN_FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Secondary Body Font</label>
                <select
                  value={secondaryFont}
                  onChange={(e) => setSecondaryFont(e.target.value as DesignFontFamily)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                >
                  {DESIGN_FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Brand Palette Colors</span>
                <button
                  type="button"
                  onClick={() =>
                    setColors((prev) => [
                      ...prev,
                      { id: createDesignId('col'), name: `Color ${prev.length + 1}`, hex: '#22D3EE' },
                    ])
                  }
                  className="text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
                >
                  + Add Color
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {colors.map((c, idx) => (
                  <div
                    key={c.id}
                    className="flex items-center gap-2 p-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]"
                  >
                    <input
                      type="color"
                      value={c.hex}
                      onChange={(e) =>
                        setColors((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, hex: e.target.value.toUpperCase() } : item
                          )
                        )
                      }
                      className="w-8 h-8 rounded cursor-pointer bg-transparent border border-[var(--cf-border-strong)]"
                    />
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) =>
                        setColors((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                        )
                      }
                      className="flex-1 bg-transparent text-xs text-[var(--cf-text-primary)] focus:outline-none min-w-0"
                    />
                    <span className="font-mono text-[10px] text-[var(--cf-text-muted)]">{c.hex}</span>
                    {colors.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setColors((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove color ${c.name}`}
                        className="text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--cf-border-subtle)]">
              {brandKits.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteBrandKit(activeKit.id);
                    const next = brandKits.find((k) => k.id !== activeKit.id);
                    setSelectedId(next?.id || '');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/40 text-xs font-medium text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Kit
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                {onApplyBrandKit && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyBrandKit({
                        ...activeKit,
                        name: name.trim() || activeKit.name,
                        primaryFont,
                        secondaryFont,
                        logoLabel,
                        colors,
                      });
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 cursor-pointer transition-colors"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    Apply to Canvas
                  </button>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Brand Kit
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </ModalDialog>
  );
};

// ==================== 2. AI DESIGN ASSISTANT MODAL ====================

interface DesignAiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  design: DesignProject;
  onApplyPalette: (bgHex: string, accentHex: string, textHex: string) => void;
  onApplyTypography: (headlineFont: DesignFontFamily, bodyFont: DesignFontFamily) => void;
  onApplyHeadlineCopy: (headline: string, subheadline?: string, cta?: string) => void;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const DESIGN_QUICK_ACTIONS: Array<{ id: AiDesignActionId; label: string }> = [
  { id: 'suggest-layout', label: 'Suggest Layout' },
  { id: 'improve-hierarchy', label: 'Visual Hierarchy' },
  { id: 'suggest-colors', label: 'Color Palette' },
  { id: 'improve-text', label: 'Improve Copy' },
  { id: 'headline-alternatives', label: 'Headline Ideas' },
  { id: 'suggest-typography', label: 'Typography Pair' },
  { id: 'adapt-platform', label: 'Adapt Platform' },
  { id: 'alternative-compositions', label: 'Alt Compositions' },
  { id: 'review-consistency', label: 'Consistency Review' },
];

export const DesignAiAssistantModal: React.FC<DesignAiAssistantModalProps> = ({
  isOpen,
  onClose,
  design,
  onApplyPalette,
  onApplyTypography,
  onApplyHeadlineCopy,
  onNotify,
}) => {
  const [mode, setMode] = useState<'actions' | 'concept'>('actions');
  const [topic, setTopic] = useState(design.title);
  const [audience, setAudience] = useState('Content creators & viewers');
  const [tone, setTone] = useState('Bold & Editorial');
  const [objective, setObjective] = useState('Maximize visual clarity and click-through');
  const [customInstruction, setCustomInstruction] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [conceptResult, setConceptResult] = useState<AiDesignConceptResponse | null>(null);
  const [actionResult, setActionResult] = useState<AiDesignActionResponse | null>(null);

  const buildCanvasSummary = () => ({
    title: design.title,
    category: design.category,
    platform: design.platform,
    width: design.width,
    height: design.height,
    language: design.language,
    backgroundKind: design.background.kind,
    backgroundColor: design.background.color || design.background.gradientFrom || '#0B1120',
    textElements: design.elements
      .filter((e) => (e.type === 'text' || e.type === 'sticker') && e.visible)
      .map((e) => ({
        id: e.id,
        name: e.name,
        text: (e.text || e.stickerText || '').trim(),
        fontFamily: e.fontFamily || 'Plus Jakarta Sans',
        fontSize: e.fontSize || 32,
        color: e.color || '#FFFFFF',
      }))
      .filter((t) => Boolean(t.text))
      .slice(0, 12),
    elementCount: design.elements.length,
  });

  const handleRunAction = async (action: AiDesignActionId) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await runAiDesignAction({
        action,
        canvas: buildCanvasSummary(),
        extraInstruction: customInstruction.trim() || undefined,
      });
      setActionResult(res);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'AI Design Assistant is unavailable. Verify GEMINI_API_KEY on the server.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateConcept = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const combinedBrief = [topic.trim() || design.title, objective.trim()]
        .filter(Boolean)
        .join(' — Objective: ');
      const res = await generateAiDesignConcept({
        brief: combinedBrief,
        designCategory: design.category,
        platform: design.platform,
        language: design.language,
        targetAudience: audience,
        tone,
        width: design.width,
        height: design.height,
      });
      setConceptResult(res);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'AI Design Concept Generator is unavailable. Verify GEMINI_API_KEY on the server.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      title="AI Design Assistant"
      subtitle="Structured creative direction powered by CreatorFlow's centralized Gemini backend. Suggestions are never applied without your approval."
      onClose={onClose}
      size="xl"
    >
      <div className="space-y-4">
        {/* Explicit Honest Capability Disclosure */}
        <div className="flex items-start gap-2.5 p-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-xs text-[var(--cf-text-secondary)]">
          <Info className="w-4 h-4 text-cyan-700 dark:text-cyan-300 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-[var(--cf-text-primary)]">Design Blueprints & Guidance Only:</strong> This assistant generates structured layout recommendations, color palettes, typography pairings, and copy alternatives you can apply to your editable canvas. It does <strong className="text-[var(--cf-text-primary)]">not</strong> synthesize raster AI images.
          </p>
        </div>

        <div className="flex items-center gap-2 border-b border-[var(--cf-border-subtle)] pb-2">
          <button
            type="button"
            onClick={() => setMode('actions')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'actions'
                ? 'bg-[var(--cf-primary)] text-white shadow-xs'
                : 'text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            Canvas Actions (9)
          </button>
          <button
            type="button"
            onClick={() => setMode('concept')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              mode === 'concept'
                ? 'bg-[var(--cf-primary)] text-white shadow-xs'
                : 'text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            Design Concept Generator
          </button>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {mode === 'actions' ? (
          <div className="space-y-4">
            <input
              type="text"
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              placeholder="Optional direction (e.g. Make it punchier for mobile viewers or Arabic RTL)..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
            />

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DESIGN_QUICK_ACTIONS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  disabled={loading}
                  onClick={() => handleRunAction(a.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-cyan-500/50 hover:bg-[var(--cf-bg-hover)] text-xs font-medium text-[var(--cf-text-primary)] disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />}
                  {a.label}
                </button>
              ))}
            </div>

            {actionResult && (
              <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">{actionResult.summary}</h4>
                  <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                    Provider: {actionResult.provider} · {actionResult.model}
                  </p>
                </div>

                {actionResult.recommendations.length > 0 && (
                  <ul className="space-y-1.5 text-xs text-[var(--cf-text-secondary)] list-disc ps-4">
                    {actionResult.recommendations.map((rec, i) => (
                      <li key={i}>
                        <strong className="text-[var(--cf-text-primary)]">{rec.title}:</strong> {rec.detail}
                      </li>
                    ))}
                  </ul>
                )}

                {actionResult.headlineAlternatives && actionResult.headlineAlternatives.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-mono uppercase text-cyan-700 dark:text-cyan-400">
                      Headline Alternatives (Click to Apply)
                    </p>
                    <div className="space-y-1.5">
                      {actionResult.headlineAlternatives.map((hl, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)]"
                        >
                          <span className="text-xs text-[var(--cf-text-primary)]">{hl}</span>
                          <button
                            type="button"
                            onClick={() => {
                              onApplyHeadlineCopy(hl);
                              onNotify('Headline applied', 'Updated primary canvas text.', 'success');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-[11px] font-semibold text-white shrink-0 cursor-pointer transition-colors"
                          >
                            Apply
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {actionResult.suggestedPalette && (
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)]">
                    <div className="flex items-center gap-2">
                      {[
                        actionResult.suggestedPalette.backgroundHex,
                        actionResult.suggestedPalette.surfaceHex,
                        actionResult.suggestedPalette.accentHex,
                        actionResult.suggestedPalette.primaryTextHex,
                      ].map((hex, i) => (
                        <span
                          key={i}
                          title={hex}
                          className="w-6 h-6 rounded border border-[var(--cf-border-strong)]"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      <span className="text-xs text-[var(--cf-text-primary)]">{actionResult.suggestedPalette.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onApplyPalette(
                          actionResult.suggestedPalette!.backgroundHex,
                          actionResult.suggestedPalette!.accentHex,
                          actionResult.suggestedPalette!.primaryTextHex
                        );
                        onNotify('Palette applied', 'Updated canvas background and accent colors.', 'success');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 cursor-pointer transition-colors"
                    >
                      Apply Palette
                    </button>
                  </div>
                )}

                {actionResult.suggestedTypography && (
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)]">
                    <div className="text-xs text-[var(--cf-text-primary)]">
                      <strong>{actionResult.suggestedTypography.headingFont}</strong> +{' '}
                      {actionResult.suggestedTypography.bodyFont}
                      <p className="text-[11px] text-[var(--cf-text-muted)]">{actionResult.suggestedTypography.rationale}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onApplyTypography(
                          actionResult.suggestedTypography!.headingFont as DesignFontFamily,
                          actionResult.suggestedTypography!.bodyFont as DesignFontFamily
                        );
                        onNotify('Typography applied', 'Updated canvas text fonts.', 'success');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 cursor-pointer transition-colors"
                    >
                      Apply Fonts
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleGenerateConcept} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Design Topic / Brief</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Target Audience</label>
                <input
                  type="text"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Visual Tone</label>
                <input
                  type="text"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Goal / Objective</label>
                <input
                  type="text"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Generate Structured Concept
                </button>
              </div>
            </form>

            {conceptResult && (
              <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3">
                <div>
                  <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">{conceptResult.conceptTitle}</h4>
                  <p className="text-xs text-[var(--cf-text-secondary)] mt-1">{conceptResult.visualDirection}</p>
                  {conceptResult.compositionNotes && (
                    <p className="text-[11px] text-[var(--cf-text-muted)] mt-1">{conceptResult.compositionNotes}</p>
                  )}
                </div>
                <div className="p-3 rounded-xl bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] space-y-1 text-xs">
                  <p className="text-[var(--cf-text-primary)] font-semibold">
                    {conceptResult.headlineOptions[0] || conceptResult.conceptTitle}
                  </p>
                  <p className="text-[var(--cf-text-secondary)]">{conceptResult.subheadline}</p>
                  <p className="text-cyan-700 dark:text-cyan-300 font-mono">CTA: {conceptResult.ctaLabel}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyHeadlineCopy(
                        conceptResult.headlineOptions[0] || conceptResult.conceptTitle,
                        conceptResult.subheadline,
                        conceptResult.ctaLabel
                      );
                      onNotify('Copy applied', 'Applied AI headline, subhead, and CTA.', 'success');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
                  >
                    Apply Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPalette(
                        conceptResult.palette.backgroundHex,
                        conceptResult.palette.accentHex,
                        conceptResult.palette.primaryTextHex
                      );
                      onNotify('Palette applied', 'Applied AI color palette to canvas.', 'success');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 cursor-pointer transition-colors"
                  >
                    Apply Palette
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyTypography(
                        conceptResult.typography.headingFont as DesignFontFamily,
                        conceptResult.typography.bodyFont as DesignFontFamily
                      );
                      onNotify('Fonts applied', 'Applied AI typography pairing.', 'success');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[var(--cf-border-strong)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-hover)] text-xs font-medium text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                  >
                    Apply Typography
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  );
};

// ==================== 3. DESIGN EXPORT CENTER MODAL ====================

interface DesignExportCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  design: DesignProject;
  onSaveExportToMediaLibrary: (blob: Blob, filename: string) => Promise<void>;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const DesignExportCenterModal: React.FC<DesignExportCenterModalProps> = ({
  isOpen,
  onClose,
  design,
  onSaveExportToMediaLibrary,
  onNotify,
}) => {
  const [format, setFormat] = useState<'png' | 'jpg' | 'svg' | 'pdf' | 'json'>('png');
  const [transparentPng, setTransparentPng] = useState<boolean>(
    design.background.kind === 'transparent'
  );
  const [jpgQuality, setJpgQuality] = useState<number>(92);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingMedia, setSavingMedia] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setPreviewDataUrl(null);
    renderDesignThumbnailDataUrl(design, 520)
      .then((url) => {
        if (!cancelled) setPreviewDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, design]);

  const slug = design.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'creatorflow-design';

  const handleDownload = async () => {
    setBusy(true);
    try {
      if (format === 'png') {
        const blob = await exportDesignToPngBlob(design, {
          transparentBackground: transparentPng,
        });
        triggerBlobDownload(blob, `${slug}.png`);
      } else if (format === 'jpg') {
        const blob = await exportDesignToJpgBlob(design, { quality: jpgQuality / 100 });
        triggerBlobDownload(blob, `${slug}.jpg`);
      } else if (format === 'svg') {
        const svgMarkup = renderDesignToSanitizedSvg(design, {
          transparentBackground: design.background.kind === 'transparent',
        });
        const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
        triggerBlobDownload(blob, `${slug}.svg`);
      } else if (format === 'pdf') {
        const blob = await exportDesignToPdfBlob(design, { quality: 0.92 });
        triggerBlobDownload(blob, `${slug}.pdf`);
      } else {
        const json = serializeDesignToJson(design);
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        triggerBlobDownload(blob, `${slug}.creatorflow-design.json`);
      }
      onNotify('Export downloaded', `Generated clean ${format.toUpperCase()} export (${design.width}×${design.height}px).`, 'success');
    } catch (err) {
      onNotify(
        'Export failed',
        err instanceof Error ? err.message : 'Unable to render export.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSendToMediaLibrary = async () => {
    setSavingMedia(true);
    try {
      const blob = await exportDesignToPngBlob(design, {
        transparentBackground: design.background.kind === 'transparent',
      });
      await onSaveExportToMediaLibrary(blob, `${slug}.png`);
    } catch (err) {
      onNotify(
        'Media save failed',
        err instanceof Error ? err.message : 'Could not save rendered PNG to Media Library.',
        'error'
      );
    } finally {
      setSavingMedia(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      title="Design Export Center"
      subtitle="Renders the clean artwork directly from the canvas engine — zero selection outlines, handles, or editor UI chrome."
      onClose={onClose}
      size="lg"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Clean Export Render Preview */}
        <div className="space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
            Rendered Output Preview
          </p>
          <div
            data-design-canvas-stage="true"
            className="aspect-[16/10] rounded-xl border border-[var(--cf-border-subtle)] bg-[#070B16] flex items-center justify-center overflow-hidden p-2"
          >
            {previewDataUrl ? (
              <img
                src={previewDataUrl}
                alt="Clean export preview"
                className="max-w-full max-h-full object-contain rounded"
              />
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin" />
                Rendering preview...
              </div>
            )}
          </div>
          <p className="text-[11px] font-mono text-[var(--cf-text-muted)]">
            Exact Dimensions: {design.width} × {design.height}px · {design.elements.filter((e) => e.visible).length} visible layers
          </p>
        </div>

        {/* Format Controls */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--cf-text-secondary)]">Export Format</label>
            <div className="grid grid-cols-5 gap-1.5">
              {(['png', 'jpg', 'svg', 'pdf', 'json'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`py-2 rounded-xl border text-xs font-mono uppercase cursor-pointer transition-colors ${
                    format === fmt
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-bold'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-strong)] hover:bg-[var(--cf-bg-hover)]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {format === 'png' && (
            <label className="flex items-center gap-2 text-xs text-[var(--cf-text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={transparentPng}
                onChange={(e) => setTransparentPng(e.target.checked)}
                className="accent-cyan-500"
              />
              Preserve transparent background (when canvas is Clear)
            </label>
          )}

          {format === 'jpg' && (
            <div>
              <div className="flex justify-between text-xs text-[var(--cf-text-secondary)] mb-1">
                <span>JPEG Quality</span>
                <span className="font-mono text-[var(--cf-text-primary)]">{jpgQuality}%</span>
              </div>
              <input
                type="range"
                min={55}
                max={100}
                value={jpgQuality}
                onChange={(e) => setJpgQuality(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />
            </div>
          )}

          {format === 'svg' && (
            <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
              Exports a sanitized, self-contained vector SVG with XML-escaped text and validated colors/URLs.
            </p>
          )}

          {format === 'pdf' && (
            <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
              Exports a standards-compliant single-page PDF 1.4 document matching your exact canvas aspect ratio.
            </p>
          )}

          {format === 'json' && (
            <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
              Exports the full editable CreatorFlow Design Studio project JSON so you can back up or re-import it later.
            </p>
          )}

          <div className="space-y-2 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleDownload}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white disabled:opacity-50 cursor-pointer transition-colors"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Download {format.toUpperCase()} File
            </button>

            <button
              type="button"
              disabled={savingMedia}
              onClick={handleSendToMediaLibrary}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-semibold text-cyan-700 dark:text-cyan-300 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {savingMedia ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              Save Rendered PNG to Media Library
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};

// ==================== 4. VERSION SNAPSHOTS & WORKSPACE LINKS MODAL ====================

interface DesignHistoryAndLinksModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab: 'history' | 'links';
  design: DesignProject;
  projects: Project[];
  videoProjects: VideoProductionProject[];
  scripts: StudioScript[];
  plannerItems: PlannerItem[];
  campaigns: PlannerCampaign[];
  onCreateSnapshot: (label?: string) => void;
  onRestoreSnapshot: (snapshot: DesignSnapshot) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
  onUpdateLinks: (patch: Partial<DesignProject>) => void;
  onOpenLinkedProject: (projectId: string) => void;
  onOpenLinkedVideo: (videoProjectId: string) => void;
}

export const DesignHistoryAndLinksModal: React.FC<DesignHistoryAndLinksModalProps> = ({
  isOpen,
  onClose,
  initialTab,
  design,
  projects,
  videoProjects,
  scripts,
  plannerItems,
  campaigns,
  onCreateSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onUpdateLinks,
  onOpenLinkedProject,
  onOpenLinkedVideo,
}) => {
  const [tab, setTab] = useState<'history' | 'links'>(initialTab);
  const [snapLabel, setSnapLabel] = useState('');
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
    setConfirmRestoreId(null);
  }, [initialTab, isOpen]);

  return (
    <ModalDialog
      isOpen={isOpen}
      title={tab === 'history' ? 'Design Version History' : 'Workspace Connections'}
      subtitle={
        tab === 'history'
          ? 'Save named snapshots and restore earlier compositions without losing your project.'
          : 'Connect this visual asset to CreatorFlow Projects, Videos, Scripts, Planner entries, and Campaigns.'
      }
      onClose={onClose}
      size="lg"
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-[var(--cf-border-subtle)] pb-2">
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'history'
                ? 'bg-[var(--cf-primary)] text-white shadow-xs'
                : 'text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Snapshots ({design.snapshots.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('links')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'links'
                ? 'bg-[var(--cf-primary)] text-white shadow-xs'
                : 'text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            Content Links
          </button>
        </div>

        {tab === 'history' ? (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onCreateSnapshot(snapLabel.trim() || undefined);
                setSnapLabel('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={snapLabel}
                onChange={(e) => setSnapLabel(e.target.value)}
                placeholder="Snapshot label (e.g. Before Arabic typography tweak)"
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer shrink-0 transition-colors"
              >
                Save Snapshot
              </button>
            </form>

            {design.snapshots.length === 0 ? (
              <p className="text-xs text-[var(--cf-text-muted)] py-6 text-center">
                No snapshots saved yet. Save a version checkpoint before major layout changes.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
                {design.snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">{snap.label}</p>
                      <p className="text-[11px] font-mono text-[var(--cf-text-muted)] mt-0.5">
                        {snap.width}×{snap.height} · {snap.elements.length} layers ·{' '}
                        {new Date(snap.savedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {confirmRestoreId === snap.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onRestoreSnapshot(snap);
                              setConfirmRestoreId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-500/50 bg-amber-500/15 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer transition-colors"
                          >
                            Confirm Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRestoreId(null)}
                            className="px-2 py-1.5 rounded-lg border border-[var(--cf-border-strong)] bg-[var(--cf-bg-elevated)] text-xs text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRestoreId(snap.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Restore
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteSnapshot(snap.id)}
                        aria-label={`Delete snapshot ${snap.label}`}
                        className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Associated Studio Project</label>
              <div className="flex gap-2">
                <select
                  value={design.projectId || ''}
                  onChange={(e) => onUpdateLinks({ projectId: e.target.value || null })}
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                >
                  <option value="">None</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                {design.projectId && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenLinkedProject(design.projectId!);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-bg-inset)] text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Associated Video Project</label>
              <div className="flex gap-2">
                <select
                  value={design.videoProjectId || ''}
                  onChange={(e) => onUpdateLinks({ videoProjectId: e.target.value || null })}
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                >
                  <option value="">None</option>
                  {videoProjects.map((vp) => (
                    <option key={vp.id} value={vp.id}>
                      {vp.title} ({vp.platform})
                    </option>
                  ))}
                </select>
                {design.videoProjectId && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenLinkedVideo(design.videoProjectId!);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-bg-inset)] text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Associated Script</label>
              <select
                value={design.scriptId || ''}
                onChange={(e) => onUpdateLinks({ scriptId: e.target.value || null })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
              >
                <option value="">None</option>
                {scripts.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Planner Entry</label>
                <select
                  value={design.plannerItemId || ''}
                  onChange={(e) => onUpdateLinks({ plannerItemId: e.target.value || null })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                >
                  <option value="">None</option>
                  {plannerItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title} ({item.plannedDate})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">Campaign</label>
                <select
                  value={design.campaignId || ''}
                  onChange={(e) => onUpdateLinks({ campaignId: e.target.value || null })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                >
                  <option value="">None</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 text-xs text-emerald-700 dark:text-emerald-300">
              <Check className="w-4 h-4 shrink-0" />
              <span>Links save automatically to your local workspace; cloud sync runs when signed in.</span>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
