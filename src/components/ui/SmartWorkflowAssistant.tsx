import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FolderKanban,
  RotateCcw,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import type { Project } from '../../types/creatorflow';
import { useI18n } from '../../i18n';
import {
  CREATIVE_ACCENT_TOKENS,
  type CreativeAccentKey,
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
} from '../../styles/designTokens';
import { ModalDialog } from './ModalDialog';

export const SMART_WIZARD_DRAFT_STORAGE_KEY = 'cf_smart_wizard_drafts_v1';

interface StoredWizardDraft<TState> {
  state: TState;
  stepId?: string;
  updatedAt: string;
}

export function buildWizardDraftKey(wizardId: string, projectId?: string | null): string {
  return `${wizardId}:${projectId || 'global'}`;
}

export function readWizardDraft<TState>(
  wizardId: string,
  projectId?: string | null
): StoredWizardDraft<TState> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SMART_WIZARD_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, StoredWizardDraft<TState>>;
    const key = buildWizardDraftKey(wizardId, projectId);
    return all?.[key] ?? null;
  } catch {
    return null;
  }
}

export function writeWizardDraft<TState>(
  wizardId: string,
  projectId: string | null | undefined,
  draft: StoredWizardDraft<TState>
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(SMART_WIZARD_DRAFT_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const key = buildWizardDraftKey(wizardId, projectId);
    all[key] = draft;
    window.localStorage.setItem(SMART_WIZARD_DRAFT_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota failures
  }
}

export function clearWizardDraft(
  wizardId: string,
  projectId?: string | null
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(SMART_WIZARD_DRAFT_STORAGE_KEY);
    if (!raw) return;
    const all = JSON.parse(raw) as Record<string, unknown>;
    const key = buildWizardDraftKey(wizardId, projectId);
    if (key in all) {
      delete all[key];
      window.localStorage.setItem(SMART_WIZARD_DRAFT_STORAGE_KEY, JSON.stringify(all));
    }
  } catch {
    // Ignore storage cleanup failures
  }
}

export interface WizardStepRenderContext<TState> {
  state: TState;
  setState: React.Dispatch<React.SetStateAction<TState>>;
  updateField: <K extends keyof TState>(key: K, value: TState[K]) => void;
  isRtl: boolean;
}

export interface WizardStepDefinition<TState> {
  id: string;
  title: string;
  purpose: string;
  optional?: boolean;
  shouldShow?: (state: TState) => boolean;
  validate?: (state: TState) => string | null;
  render: (ctx: WizardStepRenderContext<TState>) => React.ReactNode;
}

export interface SmartWorkflowAssistantProps<TState extends Record<string, unknown>> {
  isOpen: boolean;
  onClose: () => void;
  wizardId: string;
  title: string;
  subtitle?: string;
  accent?: CreativeAccentKey;
  activeProject?: Project | null;
  initialState: TState;
  steps: WizardStepDefinition<TState>[];
  completeLabel?: string;
  onComplete: (state: TState) => void;
}

export function SmartWorkflowAssistant<TState extends Record<string, unknown>>({
  isOpen,
  onClose,
  wizardId,
  title,
  subtitle,
  accent = 'purple',
  activeProject,
  initialState,
  steps,
  completeLabel,
  onComplete,
}: SmartWorkflowAssistantProps<TState>) {
  const { isRtl, formatNumber } = useI18n();
  const accentStyle = CREATIVE_ACCENT_TOKENS[accent];
  const projectKey = activeProject?.id ?? null;

  const [state, setState] = useState<TState>(initialState);
  const [currentStepId, setCurrentStepId] = useState<string>(steps[0]?.id || '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [restoredFromDraft, setRestoredFromDraft] = useState(false);

  const initialStateRef = useRef(initialState);
  initialStateRef.current = initialState;

  // Load saved draft or fresh project-seeded defaults whenever dialog opens
  useEffect(() => {
    if (!isOpen) return;
    setValidationError(null);
    const saved = readWizardDraft<TState>(wizardId, projectKey);
    if (saved?.state) {
      setState({ ...initialStateRef.current, ...saved.state });
      setCurrentStepId(saved.stepId || steps[0]?.id || '');
      setRestoredFromDraft(true);
    } else {
      setState(initialStateRef.current);
      setCurrentStepId(steps[0]?.id || '');
      setRestoredFromDraft(false);
    }
  }, [isOpen, wizardId, projectKey, steps]);

  const visibleSteps = useMemo(
    () => steps.filter((s) => !s.shouldShow || s.shouldShow(state)),
    [steps, state]
  );

  const activeIndex = useMemo(() => {
    if (visibleSteps.length === 0) return 0;
    const found = visibleSteps.findIndex((s) => s.id === currentStepId);
    return found >= 0 ? found : 0;
  }, [visibleSteps, currentStepId]);

  const currentStep = visibleSteps[activeIndex] || visibleSteps[0];
  const isFirstStep = activeIndex <= 0;
  const isLastStep = activeIndex >= visibleSteps.length - 1;
  const progressPct =
    visibleSteps.length > 0
      ? Math.round(((activeIndex + 1) / visibleSteps.length) * 100)
      : 100;

  // Automatic local draft persistence while open
  useEffect(() => {
    if (!isOpen) return;
    writeWizardDraft(wizardId, projectKey, {
      state,
      stepId: currentStep?.id,
      updatedAt: new Date().toISOString(),
    });
  }, [isOpen, wizardId, projectKey, state, currentStep?.id]);

  const updateField = useCallback(
    <K extends keyof TState>(key: K, value: TState[K]) => {
      setValidationError(null);
      setState((prev) => ({
        ...prev,
        [key]: value,
      }));
    },
    []
  );

  const handleResetDraft = () => {
    clearWizardDraft(wizardId, projectKey);
    setState(initialStateRef.current);
    setCurrentStepId(steps[0]?.id || '');
    setValidationError(null);
    setRestoredFromDraft(false);
  };

  const handleBack = () => {
    setValidationError(null);
    if (activeIndex > 0) {
      setCurrentStepId(visibleSteps[activeIndex - 1].id);
    }
  };

  const finishWizard = () => {
    clearWizardDraft(wizardId, projectKey);
    onComplete(state);
    onClose();
  };

  const handleContinue = () => {
    if (currentStep?.validate) {
      const err = currentStep.validate(state);
      if (err) {
        setValidationError(err);
        return;
      }
    }
    setValidationError(null);
    if (isLastStep) {
      finishWizard();
    } else {
      setCurrentStepId(visibleSteps[activeIndex + 1].id);
    }
  };

  const handleSkipOptional = () => {
    if (!currentStep?.optional) return;
    setValidationError(null);
    if (isLastStep) {
      finishWizard();
    } else {
      setCurrentStepId(visibleSteps[activeIndex + 1].id);
    }
  };

  if (!currentStep) return null;

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      size="lg"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            {!isFirstStep ? (
              <button
                type="button"
                onClick={handleBack}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <ArrowLeft
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
                <span>{isRtl ? 'السابق' : 'Back'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className={STUDIO_TOKENS.btnGhost}
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
            )}

            <button
              type="button"
              onClick={handleResetDraft}
              title={isRtl ? 'إعادة تعيين المسودة' : 'Reset saved draft'}
              className={`${STUDIO_TOKENS.btnGhost} px-2.5`}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              <span className="hidden sm:inline">
                {isRtl ? 'إعادة تعيين' : 'Reset'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {currentStep.optional && (
              <button
                type="button"
                onClick={handleSkipOptional}
                className={STUDIO_TOKENS.btnGhost}
              >
                <SkipForward
                  className="h-3.5 w-3.5"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
                <span>{isRtl ? 'تخطي الخطوة' : 'Skip Step'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleContinue}
              className={STUDIO_TOKENS.btnPrimary}
            >
              {isLastStep ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                  <span>
                    {completeLabel || (isRtl ? 'إنهاء وإنشاء' : 'Complete & Apply')}
                  </span>
                </>
              ) : (
                <>
                  <span>{isRtl ? 'متابعة' : 'Continue'}</span>
                  <ArrowRight
                    className="h-4 w-4 rtl:rotate-180"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                </>
              )}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Project Context Reuse + Auto-Save Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <FolderKanban
              className={`h-3.5 w-3.5 shrink-0 ${accentStyle.icon}`}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            <span className="truncate text-[var(--cf-text-secondary)]">
              {activeProject
                ? isRtl
                  ? `معبأ تلقائياً من المشروع النشط: ${activeProject.title}`
                  : `Pre-filled from active project: ${activeProject.title}`
                : isRtl
                ? 'تم تفعيل الحفظ التلقائي للمسودة'
                : 'Smart defaults enabled'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-medium text-[var(--cf-mint-text)] shrink-0">
            <Sparkles className="h-3 w-3" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
            <span>
              {restoredFromDraft
                ? isRtl
                  ? 'تمت استعادة المسودة'
                  : 'Draft restored'
                : isRtl
                ? 'حفظ تلقائي نشط'
                : 'Auto-saving draft'}
            </span>
          </span>
        </div>

        {/* Guided Progress Indicator */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className={`font-semibold ${accentStyle.text}`}>
              {isRtl
                ? `الخطوة ${formatNumber(activeIndex + 1)} من ${formatNumber(visibleSteps.length)}`
                : `Step ${activeIndex + 1} of ${visibleSteps.length}`}
            </span>
            <span className="font-mono tabular-nums text-[var(--cf-text-muted)]">
              {formatNumber(progressPct)}%
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--cf-bg-surface)]">
            <motion.div
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className={`h-full rounded-full ${accentStyle.dot}`}
            />
          </div>

          {/* Interactive Step Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {visibleSteps.map((step, idx) => {
              const isCurrent = step.id === currentStep.id;
              const isVisited = idx < activeIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => {
                    if (idx <= activeIndex) {
                      setValidationError(null);
                      setCurrentStepId(step.id);
                    }
                  }}
                  disabled={idx > activeIndex}
                  className={`inline-flex items-center gap-1.5 rounded-[var(--cf-radius-sm)] border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    isCurrent
                      ? `${accentStyle.softSurface} font-semibold`
                      : isVisited
                      ? 'border-[var(--cf-success-border)] bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] cursor-pointer'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] opacity-75'
                  }`}
                >
                  <span className="font-mono tabular-nums">0{idx + 1}</span>
                  <span className="truncate max-w-[140px]">{step.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Step Title, Purpose & One Logical Question Group */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-[var(--cf-radius-lg)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 sm:p-5 space-y-4"
          >
            <div className="space-y-1 border-b border-[var(--cf-border-subtle)] pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
                  {currentStep.title}
                </h3>
                {currentStep.optional && (
                  <span className="rounded-[var(--cf-radius-xs)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--cf-text-muted)]">
                    {isRtl ? 'اختياري' : 'Optional'}
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                {currentStep.purpose}
              </p>
            </div>

            {validationError && (
              <div
                role="alert"
                className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3 py-2 text-xs font-medium text-[var(--cf-danger-text)]"
              >
                {validationError}
              </div>
            )}

            <div className="space-y-4">
              {currentStep.render({
                state,
                setState,
                updateField,
                isRtl,
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </ModalDialog>
  );
}
