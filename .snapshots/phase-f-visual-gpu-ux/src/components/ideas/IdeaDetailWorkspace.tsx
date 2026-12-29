import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clapperboard,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  FolderKanban,
  HelpCircle,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Wand2,
} from 'lucide-react';
import type {
  IdeaAiSuggestion,
  IdeaCollection,
  IdeaEvaluation,
  IdeaItem,
  IdeaStatus,
  MediaAsset,
  PlannerItem,
  Project,
  ResearchClaim,
  ResearchClaimStatus,
  ResearchQuestion,
  ResearchSource,
  ResearchSourceType,
} from '../../types/creatorflow';
import type {
  AiContextScope,
  AiIdeaDevelopAction,
  AiIdeaDevelopResponse,
  AiModelId,
  AiProviderStatus,
  AiUsageRecord,
} from '../../types/ai';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import { SectionPanel } from '../ui/WorkspacePrimitives';
import { AiClientError, developAiIdea, evaluateAiIdea } from '../../services/aiClientService';
import { buildScopedProjectContext } from '../../services/aiContextBuilder';
import {
  buildContentBriefMarkdown,
  buildIdeaResearchSummary,
  coerceContentFormat,
  createEmptyResearchData,
  createManualEvaluation,
  getIdeaStatus,
  IDEA_ANALYTICAL_DISCLAIMER,
  IDEA_STATUS_META,
  isSafeHttpUrl,
  normalizeIdeaItem,
  RESEARCH_CLAIM_STATUS_META,
  RESEARCH_SOURCE_TYPE_LABELS,
} from '../../utils/ideaLabUtils';
import { getTodayIsoDate, parseTagsInput } from '../../utils/projectMetrics';

type DetailTab = 'develop' | 'evaluate' | 'research' | 'convert';

export interface IdeaDetailWorkspaceProps {
  idea: IdeaItem;
  projects: Project[];
  allIdeas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  collections: IdeaCollection[];
  providerStatus: AiProviderStatus | null;
  defaultModel: AiModelId;
  defaultContextScope: AiContextScope;
  onBack: () => void;
  onUpdateIdea: (updated: IdeaItem) => void;
  onEditMetadataModal: (idea: IdeaItem) => void;
  onRequestDeleteIdea: (idea: IdeaItem) => void;
  onOpenProject: (projectId: string) => void;
  onRecordAiUsage: (record: AiUsageRecord) => void;
  // All 5 conversion workflows
  onConvertToProject: (idea: IdeaItem, allowDuplicate?: boolean) => void;
  onConvertToScript: (idea: IdeaItem, targetProjectId?: string) => void;
  onConvertToPlanner: (idea: IdeaItem, targetProjectId?: string) => void;
  onConvertToStoryboard: (idea: IdeaItem, targetProjectId?: string) => void;
  onSaveBriefToProject: (idea: IdeaItem, briefMarkdown: string, targetProjectId?: string) => void;
}

const DEVELOP_ACTIONS: Array<{
  id: AiIdeaDevelopAction;
  label: string;
  hint: string;
}> = [
  { id: 'expand', label: 'Expand Idea', hint: 'Deepen thesis & audience payoff' },
  { id: 'improve-clarity', label: 'Improve Clarity', hint: 'Sharpen angle & remove vagueness' },
  { id: 'alternative-angles', label: 'Alternative Angles', hint: 'Explore 3–4 distinct perspectives' },
  { id: 'generate-hooks', label: 'Generate Hooks', hint: 'Draft strong opening lines' },
  { id: 'create-outline', label: 'Create Outline', hint: 'Structured step-by-step beats' },
  { id: 'audience-questions', label: 'Audience Questions', hint: 'Key questions to research' },
  { id: 'suggest-format', label: 'Suggest Format', hint: 'Best delivery format & pacing' },
  { id: 'suggest-cta', label: 'Suggest CTA', hint: 'Authentic closing call to action' },
  { id: 'repurpose-platforms', label: 'Repurpose Platforms', hint: 'Adapt across channels' },
];

const MANUAL_CRITERIA_DEFAULTS: IdeaEvaluation['criteria'] = [
  { key: 'audienceRelevance', label: 'Audience Relevance', score: 3, rationale: '' },
  { key: 'originality', label: 'Originality of Angle', score: 3, rationale: '' },
  { key: 'clarity', label: 'Clarity', score: 3, rationale: '' },
  { key: 'feasibility', label: 'Practical Feasibility', score: 3, rationale: '' },
  { key: 'creatorFit', label: 'Creator Fit', score: 3, rationale: '' },
  { key: 'potentialValue', label: 'Potential Value', score: 3, rationale: '' },
];

export const IdeaDetailWorkspace: React.FC<IdeaDetailWorkspaceProps> = ({
  idea: rawIdea,
  projects,
  allIdeas,
  plannerItems,
  mediaAssets,
  collections,
  providerStatus,
  defaultModel,
  defaultContextScope,
  onBack,
  onUpdateIdea,
  onEditMetadataModal,
  onRequestDeleteIdea,
  onOpenProject,
  onRecordAiUsage,
  onConvertToProject,
  onConvertToScript,
  onConvertToPlanner,
  onConvertToStoryboard,
  onSaveBriefToProject,
}) => {
  const idea = useMemo(() => normalizeIdeaItem(rawIdea), [rawIdea]);
  const [activeTab, setActiveTab] = useState<DetailTab>('develop');

  // --- Develop inline editing state ---
  const [coreConcept, setCoreConcept] = useState(idea.coreConcept || '');
  const [description, setDescription] = useState(idea.description || '');
  const [contentAngle, setContentAngle] = useState(idea.contentAngle || '');
  const [hook, setHook] = useState(idea.hook || '');
  const [cta, setCta] = useState(idea.cta || '');
  const [notes, setNotes] = useState(idea.notes || '');
  const [tagsInput, setTagsInput] = useState((idea.tags || []).join(', '));
  const [newOutlineStep, setNewOutlineStep] = useState('');
  const [newHookInput, setNewHookInput] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Sync local draft fields if user switches to a different idea
  const lastIdeaIdRef = useRef(idea.id);
  if (lastIdeaIdRef.current !== idea.id) {
    lastIdeaIdRef.current = idea.id;
    setCoreConcept(idea.coreConcept || '');
    setDescription(idea.description || '');
    setContentAngle(idea.contentAngle || '');
    setHook(idea.hook || '');
    setCta(idea.cta || '');
    setNotes(idea.notes || '');
    setTagsInput((idea.tags || []).join(', '));
  }

  // --- AI Development state ---
  const [extraInstruction, setExtraInstruction] = useState('');
  const [isDeveloping, setIsDeveloping] = useState(false);
  const [activeDevAction, setActiveDevAction] = useState<AiIdeaDevelopAction | null>(null);
  const [devError, setDevError] = useState<string | null>(null);
  const [latestDevResult, setLatestDevResult] = useState<AiIdeaDevelopResponse | null>(null);
  const devAbortRef = useRef<AbortController | null>(null);

  // --- Evaluation state ---
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [showManualRubric, setShowManualRubric] = useState(false);
  const [manualCriteria, setManualCriteria] = useState<IdeaEvaluation['criteria']>(
    idea.evaluation?.criteria || MANUAL_CRITERIA_DEFAULTS
  );
  const [manualSummary, setManualSummary] = useState(idea.evaluation?.summary || '');
  const evalAbortRef = useRef<AbortController | null>(null);

  // --- Research state ---
  const research = idea.research || createEmptyResearchData();
  const [researchNotes, setResearchNotes] = useState(research.notes || '');
  const [questionText, setQuestionText] = useState('');
  const [claimText, setClaimText] = useState('');
  const [claimStatus, setClaimStatus] = useState<ResearchClaimStatus>('unverified');
  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceType, setSourceType] = useState<ResearchSourceType>('article');
  const [sourceGroup, setSourceGroup] = useState('');
  const [sourceNotes, setSourceNotes] = useState('');
  const [sourceLinkedProjectId, setSourceLinkedProjectId] = useState(
    idea.linkedProjectId || ''
  );
  const [sourceUrlError, setSourceUrlError] = useState<string | null>(null);
  const [sourceFilterGroup, setSourceFilterGroup] = useState<string>('all');

  // --- Convert state ---
  const [convertTargetProjectId, setConvertTargetProjectId] = useState<string>(
    idea.linkedProjectId || idea.convertedProjectId || projects[0]?.id || ''
  );
  const [briefCopied, setBriefCopied] = useState(false);
  const [convertFeedback, setConvertFeedback] = useState<string | null>(null);

  const linkedProject = useMemo(
    () =>
      projects.find(
        (p) => p.id === (idea.linkedProjectId || idea.convertedProjectId)
      ) || null,
    [projects, idea.linkedProjectId, idea.convertedProjectId]
  );

  const scopedProjectContext = useMemo(() => {
    if (!linkedProject) return null;
    return buildScopedProjectContext({
      project: linkedProject,
      scope: defaultContextScope,
      ideas: allIdeas,
      plannerItems,
      mediaAssets,
    }).payload;
  }, [linkedProject, allIdeas, plannerItems, mediaAssets, defaultContextScope]);

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  const commitIdeaPatch = (patch: Partial<IdeaItem>, notice?: string) => {
    const today = getTodayIsoDate();
    const next: IdeaItem = normalizeIdeaItem({
      ...idea,
      ...patch,
      updatedAt: today,
    });
    onUpdateIdea(next);
    if (notice) flashNotice(notice);
  };

  const handleSaveCoreFields = () => {
    commitIdeaPatch(
      {
        coreConcept: coreConcept.trim(),
        description: description.trim(),
        contentAngle: contentAngle.trim(),
        hook: hook.trim(),
        cta: cta.trim(),
        notes: notes.trim(),
        tags: parseTagsInput(tagsInput),
        status: idea.status === 'draft' ? 'developing' : idea.status,
      },
      'Idea updates saved'
    );
  };

  const handleAddOutlineStep = () => {
    const clean = newOutlineStep.trim();
    if (!clean) return;
    commitIdeaPatch(
      {
        suggestedOutline: [...idea.suggestedOutline, clean],
        status: idea.status === 'draft' ? 'developing' : idea.status,
      },
      'Outline step added'
    );
    setNewOutlineStep('');
  };

  const handleRemoveOutlineStep = (idx: number) => {
    commitIdeaPatch({
      suggestedOutline: idea.suggestedOutline.filter((_, i) => i !== idx),
    });
  };

  const handleAddHookToBank = () => {
    const clean = newHookInput.trim();
    if (!clean) return;
    const existing = idea.hooks || [];
    if (existing.includes(clean)) {
      setNewHookInput('');
      return;
    }
    commitIdeaPatch({ hooks: [...existing, clean] }, 'Hook added to bank');
    setNewHookInput('');
  };

  // --- Centralized AI Development Action ---
  const handleRunDevelopAction = async (action: AiIdeaDevelopAction) => {
    if (isDeveloping) return;
    setDevError(null);
    setIsDeveloping(true);
    setActiveDevAction(action);

    const controller = new AbortController();
    devAbortRef.current = controller;

    try {
      const response = await developAiIdea(
        {
          action,
          idea: {
            title: idea.title,
            description: description.trim() || idea.description,
            coreConcept: coreConcept.trim() || idea.coreConcept,
            topic: idea.topic,
            targetAudience: idea.targetAudience,
            goal: idea.goal,
            platform: idea.platform,
            contentFormat: idea.contentFormat,
            language: idea.language,
            tone: idea.tone,
            hook: hook.trim() || idea.hook,
            suggestedOutline: idea.suggestedOutline,
            cta: cta.trim() || idea.cta,
            notes: notes.trim() || idea.notes,
          },
          extraInstruction: extraInstruction.trim() || undefined,
          projectContext: scopedProjectContext,
          model: defaultModel,
        },
        controller.signal
      );

      setLatestDevResult(response);

      const newSuggestion: IdeaAiSuggestion = {
        id: `sug-${Date.now()}`,
        actionType: action,
        label: response.actionLabel,
        content: response.primaryText,
        items: response.items?.map((i) => `${i.title}: ${i.body}`),
        createdAt: new Date().toISOString(),
        modelUsed: response.model,
        source: 'ai-model',
      };

      commitIdeaPatch({
        aiSuggestions: [newSuggestion, ...(idea.aiSuggestions || [])].slice(0, 15),
        status: idea.status === 'draft' ? 'developing' : idea.status,
      });

      onRecordAiUsage({
        id: `ai-idea-dev-${Date.now()}`,
        timestamp: new Date().toISOString(),
        kind: 'tool',
        toolId: 'idea-generation',
        model: response.model,
        projectId: linkedProject?.id ?? null,
        status: 'success',
        usage: response.usage,
        latencyMs: response.latencyMs,
      });
    } catch (err) {
      if (err instanceof AiClientError && err.code === 'AI_CANCELLED') {
        setDevError('AI development stopped.');
      } else {
        setDevError(
          err instanceof Error
            ? err.message
            : 'Unable to run AI development action right now.'
        );
      }
    } finally {
      setIsDeveloping(false);
      setActiveDevAction(null);
      devAbortRef.current = null;
    }
  };

  const applyDevResultToIdea = (result: AiIdeaDevelopResponse) => {
    const patch: Partial<IdeaItem> = {};
    if (result.hooks && result.hooks.length > 0) {
      const mergedHooks = Array.from(
        new Set([...(idea.hooks || []), ...result.hooks])
      );
      patch.hooks = mergedHooks;
      if (!hook.trim() && result.hooks[0]) {
        setHook(result.hooks[0]);
        patch.hook = result.hooks[0];
      }
    }
    if (result.outlineSteps && result.outlineSteps.length > 0) {
      patch.suggestedOutline = result.outlineSteps;
    }
    if (result.suggestedCta) {
      setCta(result.suggestedCta);
      patch.cta = result.suggestedCta;
    }
    if (result.suggestedFormat) {
      patch.contentFormat = coerceContentFormat(result.suggestedFormat);
    }
    if (result.questions && result.questions.length > 0) {
      const today = getTodayIsoDate();
      const newQs: ResearchQuestion[] = result.questions.map((q, idx) => ({
        id: `rq-ai-${Date.now()}-${idx}`,
        question: q,
        answered: false,
        answerNotes: '',
        createdAt: today,
      }));
      patch.research = {
        ...research,
        questions: [...research.questions, ...newQs],
        lastUpdatedAt: new Date().toISOString(),
      };
    }
    if (
      (result.action === 'alternative-angles' ||
        result.action === 'repurpose-platforms') &&
      result.items.length > 0
    ) {
      const addedVars = result.items.map((item, idx) => ({
        id: `var-${Date.now()}-${idx}`,
        label: item.title,
        angle: item.meta || item.title,
        content: item.body,
        source: 'ai-model' as const,
        createdAt: getTodayIsoDate(),
      }));
      patch.variations = [...addedVars, ...(idea.variations || [])];
    }
    if (result.action === 'expand' || result.action === 'improve-clarity') {
      const nextConcept = result.primaryText.slice(0, 600);
      setCoreConcept(nextConcept);
      patch.coreConcept = nextConcept;
    }

    commitIdeaPatch(patch, `Applied "${result.actionLabel}" to idea`);
  };

  // --- Centralized AI Evaluation ---
  const handleRunAiEvaluation = async () => {
    if (isEvaluating) return;
    setEvalError(null);
    setIsEvaluating(true);

    const controller = new AbortController();
    evalAbortRef.current = controller;

    try {
      const res = await evaluateAiIdea(
        {
          idea: {
            title: idea.title,
            description: description.trim() || idea.description,
            coreConcept: coreConcept.trim() || idea.coreConcept,
            topic: idea.topic,
            targetAudience: idea.targetAudience,
            goal: idea.goal,
            platform: idea.platform,
            contentFormat: idea.contentFormat,
            language: idea.language,
            hook: hook.trim() || idea.hook,
            suggestedOutline: idea.suggestedOutline,
            cta: cta.trim() || idea.cta,
            notes: notes.trim() || idea.notes,
            researchSummary: buildIdeaResearchSummary(research),
          },
          projectContext: scopedProjectContext,
          model: defaultModel,
        },
        controller.signal
      );

      const savedEval: IdeaEvaluation = {
        criteria: res.criteria,
        overallScore: res.overallScore,
        summary: res.summary,
        strengths: res.strengths,
        weaknesses: res.weaknesses,
        risks: res.risks,
        improvementSuggestions: res.improvementSuggestions,
        evaluatedAt: new Date().toISOString(),
        evaluatedBy: 'ai',
        modelUsed: res.model,
        disclaimer: res.disclaimer || IDEA_ANALYTICAL_DISCLAIMER,
      };

      commitIdeaPatch({ evaluation: savedEval }, 'AI evaluation saved');
      setManualCriteria(savedEval.criteria);
      setManualSummary(savedEval.summary);

      onRecordAiUsage({
        id: `ai-idea-eval-${Date.now()}`,
        timestamp: new Date().toISOString(),
        kind: 'tool',
        toolId: 'content-review',
        model: res.model,
        projectId: linkedProject?.id ?? null,
        status: 'success',
        usage: res.usage,
        latencyMs: res.latencyMs,
      });
    } catch (err) {
      if (err instanceof AiClientError && err.code === 'AI_CANCELLED') {
        setEvalError('Evaluation stopped.');
      } else {
        setEvalError(
          err instanceof Error
            ? err.message
            : 'Unable to run AI evaluation right now. You can still use the Manual Rubric below.'
        );
      }
    } finally {
      setIsEvaluating(false);
      evalAbortRef.current = null;
    }
  };

  const handleSaveManualEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    const evalObj = createManualEvaluation(manualCriteria, manualSummary);
    commitIdeaPatch({ evaluation: evalObj }, 'Manual evaluation saved');
    setShowManualRubric(false);
  };

  // --- Research Handlers ---
  const commitResearch = (nextResearch: typeof research, notice?: string) => {
    const hasSubstance =
      nextResearch.sources.length > 0 ||
      nextResearch.notes.trim().length > 0 ||
      nextResearch.claims.some((c) => c.status === 'verified');
    commitIdeaPatch(
      {
        research: {
          ...nextResearch,
          lastUpdatedAt: new Date().toISOString(),
        },
        status:
          hasSubstance && (idea.status === 'draft' || idea.status === 'developing')
            ? 'researched'
            : idea.status,
      },
      notice
    );
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = questionText.trim();
    if (!clean) return;
    const item: ResearchQuestion = {
      id: `rq-${Date.now()}`,
      question: clean,
      answered: false,
      answerNotes: '',
      createdAt: getTodayIsoDate(),
    };
    commitResearch(
      { ...research, questions: [...research.questions, item] },
      'Research question added'
    );
    setQuestionText('');
  };

  const handleAddClaim = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = claimText.trim();
    if (!clean) return;
    const item: ResearchClaim = {
      id: `rc-${Date.now()}`,
      claim: clean,
      status: claimStatus,
      verificationNotes: '',
      updatedAt: getTodayIsoDate(),
    };
    commitResearch(
      { ...research, claims: [...research.claims, item] },
      'Claim logged for verification'
    );
    setClaimText('');
    setClaimStatus('unverified');
  };

  const handleAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sourceTitle.trim();
    const cleanUrl = sourceUrl.trim();
    if (!cleanTitle) return;

    if (cleanUrl && !isSafeHttpUrl(cleanUrl)) {
      setSourceUrlError(
        'Please enter a valid http:// or https:// URL (or leave blank for offline references).'
      );
      return;
    }
    setSourceUrlError(null);

    const newSrc: ResearchSource = {
      id: `src-${Date.now()}`,
      title: cleanTitle,
      url: cleanUrl,
      sourceType,
      notes: sourceNotes.trim(),
      researchDate: getTodayIsoDate(),
      groupLabel: sourceGroup.trim() || 'General',
      linkedProjectId: sourceLinkedProjectId || undefined,
    };
    commitResearch(
      { ...research, sources: [newSrc, ...research.sources] },
      'Source recorded in Research Library'
    );
    setSourceTitle('');
    setSourceUrl('');
    setSourceNotes('');
    setSourceGroup('');
  };

  const sourceGroups = useMemo(() => {
    const set = new Set<string>();
    for (const s of research.sources) {
      if (s.groupLabel) set.add(s.groupLabel);
    }
    return Array.from(set);
  }, [research.sources]);

  const filteredSources = useMemo(() => {
    if (sourceFilterGroup === 'all') return research.sources;
    return research.sources.filter((s) => s.groupLabel === sourceFilterGroup);
  }, [research.sources, sourceFilterGroup]);

  // --- Conversion Helpers ---
  const briefMarkdown = useMemo(() => buildContentBriefMarkdown(idea), [idea]);
  const hasConvertedToProject = Boolean(
    idea.convertedProjectId ||
      (idea.conversionLog || []).some((c) => c.target === 'project')
  );
  const hasConvertedToPlanner = Boolean(
    (idea.conversionLog || []).some((c) => c.target === 'planner')
  );

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(briefMarkdown);
      setBriefCopied(true);
      window.setTimeout(() => setBriefCopied(false), 2000);
    } catch {
      setConvertFeedback('Clipboard permission blocked. Use Download Brief (.md) instead.');
    }
  };

  const handleDownloadBrief = () => {
    const blob = new Blob([briefMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${idea.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'content-brief'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setConvertFeedback('Content Brief downloaded as Markdown (.md).');
  };

  const statusMeta = IDEA_STATUS_META[getIdeaStatus(idea)];

  return (
    <div className="space-y-5 cf-animate-in">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className={STUDIO_TOKENS.btnSecondary}
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>Back to Idea Lab</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-3 py-1.5 text-xs font-medium text-[var(--cf-success-text)]">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{savedNotice}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() =>
              commitIdeaPatch(
                { isSaved: !idea.isSaved },
                idea.isSaved ? 'Removed from Saved' : 'Bookmarked in Saved'
              )
            }
            className={`${STUDIO_TOKENS.btnSecondary} ${
              idea.isSaved
                ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                : ''
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${idea.isSaved ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{idea.isSaved ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => onEditMetadataModal(idea)}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Metadata</span>
          </button>

          <button
            type="button"
            onClick={() => onRequestDeleteIdea(idea)}
            className={STUDIO_TOKENS.btnDanger}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Idea Header Summary Card */}
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 sm:p-6 space-y-4`}>
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
              <span className="text-[var(--cf-primary-text)] font-medium">
                {idea.platform}
              </span>
              <span className="text-[var(--cf-text-muted)]" aria-hidden="true">·</span>
              <span className="text-[var(--cf-text-secondary)]">{idea.contentFormat}</span>
              <span className="text-[var(--cf-text-muted)]" aria-hidden="true">·</span>
              <span className="text-[var(--cf-text-muted)]">{idea.language}</span>
              {idea.evaluation && (
                <>
                  <span className="text-[var(--cf-text-muted)]" aria-hidden="true">·</span>
                  <span className="font-mono text-[var(--cf-info-text)] tabular-nums">
                    Eval {idea.evaluation.overallScore.toFixed(1)}/5
                  </span>
                </>
              )}
            </div>

            <h1 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[var(--cf-text-primary)]">
              {idea.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--cf-text-muted)]">
              <span>
                Topic:{' '}
                <strong className="text-[var(--cf-text-primary)] font-medium">
                  {idea.topic}
                </strong>
              </span>
              <span>
                Audience:{' '}
                <strong className="text-[var(--cf-text-primary)] font-medium">
                  {idea.targetAudience || 'General'}
                </strong>
              </span>
              <span>Updated {idea.updatedAt}</span>
            </div>
          </div>

          {/* Quick Organization Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2 shrink-0 lg:w-64">
            <select
              aria-label="Idea status"
              value={getIdeaStatus(idea)}
              onChange={(e) =>
                commitIdeaPatch(
                  { status: e.target.value as IdeaStatus },
                  'Status updated'
                )
              }
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              <option value="draft">Status: Draft</option>
              <option value="developing">Status: Developing</option>
              <option value="researched">Status: Researched</option>
              <option value="ready">Status: Ready</option>
              <option value="converted">Status: Converted</option>
              <option value="archived">Status: Archived</option>
            </select>

            <select
              aria-label="Assign collection"
              value={idea.collectionId || ''}
              onChange={(e) =>
                commitIdeaPatch(
                  { collectionId: e.target.value || null },
                  'Collection updated'
                )
              }
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              <option value="">Collection: Unassigned</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  Collection: {c.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Linked project"
                value={idea.linkedProjectId || idea.convertedProjectId || ''}
                onChange={(e) =>
                  commitIdeaPatch(
                    { linkedProjectId: e.target.value || null },
                    'Project link updated'
                  )
                }
                className={`flex-1 min-w-0 ${STUDIO_TOKENS.selectField}`}
              >
                <option value="">Project: Unlinked</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    Project: {p.title}
                  </option>
                ))}
              </select>
              {linkedProject && (
                <button
                  type="button"
                  onClick={() => onOpenProject(linkedProject.id)}
                  className="inline-flex items-center justify-center rounded-[10px] border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary)] hover:text-white px-2.5 min-h-[40px] text-[var(--cf-primary-text)] transition-colors cursor-pointer shrink-0"
                  title={`Open project: ${linkedProject.title}`}
                  aria-label={`Open linked project ${linkedProject.title}`}
                >
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 4-Tab Navigation */}
        <div
          role="tablist"
          aria-label="Idea development sections"
          className="flex flex-wrap gap-2 pt-3 border-t border-[var(--cf-border-subtle)]"
        >
          {(
            [
              {
                id: 'develop',
                label: 'Develop & AI Actions',
                icon: <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />,
                badge: idea.suggestedOutline.length > 0 ? `${idea.suggestedOutline.length} steps` : undefined,
              },
              {
                id: 'evaluate',
                label: 'Evaluate',
                icon: <Scale className="h-3.5 w-3.5" aria-hidden="true" />,
                badge: idea.evaluation ? `${idea.evaluation.overallScore.toFixed(1)}/5` : undefined,
              },
              {
                id: 'research',
                label: 'Content Research',
                icon: <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />,
                badge:
                  research.sources.length + research.claims.length + research.questions.length > 0
                    ? `${research.sources.length} src`
                    : undefined,
              },
              {
                id: 'convert',
                label: 'Convert & Send',
                icon: <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />,
                badge:
                  (idea.conversionLog || []).length > 0
                    ? `${idea.conversionLog!.length} sent`
                    : undefined,
              },
            ] as Array<{
              id: DetailTab;
              label: string;
              icon: React.ReactNode;
              badge?: string;
            }>
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-[10px] px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer min-h-[40px] ${
                  active
                    ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                    : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-default)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <span className={active ? 'text-[var(--cf-primary-text)]' : 'text-[var(--cf-text-muted)]'}>
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="font-mono text-[10px] rounded-md bg-[var(--cf-bg-surface)] px-1.5 py-0.5 text-[var(--cf-text-secondary)] tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ==================== TAB 1: DEVELOP ==================== */}
      {activeTab === 'develop' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Structured Editable Blueprint */}
          <div className="lg:col-span-7 space-y-5">
            <SectionPanel
              title="Idea Blueprint"
              subtitle="Refine your thesis, opening hook, structure, CTA, and notes."
              headerAction={
                <button
                  type="button"
                  onClick={handleSaveCoreFields}
                  className={STUDIO_TOKENS.btnPrimary}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Blueprint</span>
                </button>
              }
            >
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="dev-core-concept"
                    className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1"
                  >
                    Core Concept / Thesis
                  </label>
                  <textarea
                    id="dev-core-concept"
                    rows={3}
                    value={coreConcept}
                    onChange={(e) => setCoreConcept(e.target.value)}
                    placeholder="State the main insight or transformation for the viewer..."
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="dev-description"
                      className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1"
                    >
                      Problem / Value Proposition
                    </label>
                    <textarea
                      id="dev-description"
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="What specific problem does this solve?"
                      className={STUDIO_TOKENS.inputField}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="dev-angle"
                      className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1"
                    >
                      Editorial Angle
                    </label>
                    <textarea
                      id="dev-angle"
                      rows={2}
                      value={contentAngle}
                      onChange={(e) => setContentAngle(e.target.value)}
                      placeholder="What makes your framing distinctive?"
                      className={STUDIO_TOKENS.inputField}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="dev-hook"
                    className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1"
                  >
                    Primary Opening Hook
                  </label>
                  <textarea
                    id="dev-hook"
                    rows={2}
                    value={hook}
                    onChange={(e) => setHook(e.target.value)}
                    placeholder="First 3–5 seconds opening line..."
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="dev-cta"
                      className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1"
                    >
                      Call to Action (CTA)
                    </label>
                    <input
                      id="dev-cta"
                      type="text"
                      value={cta}
                      onChange={(e) => setCta(e.target.value)}
                      placeholder="Closing audience action..."
                      className={STUDIO_TOKENS.inputField}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="dev-tags"
                      className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1"
                    >
                      Tags (comma-separated)
                    </label>
                    <input
                      id="dev-tags"
                      type="text"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="workflow, scripting, retention"
                      className={STUDIO_TOKENS.inputField}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="dev-notes"
                    className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1"
                  >
                    Creator Notes
                  </label>
                  <textarea
                    id="dev-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Production reminders, examples to film, pacing thoughts..."
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>
              </div>
            </SectionPanel>

            {/* Structured Outline Editor */}
            <SectionPanel
              title="Structured Outline"
              subtitle={`${idea.suggestedOutline.length} beat${idea.suggestedOutline.length === 1 ? '' : 's'} — transfers directly to Script Studio & Video Storyboard.`}
            >
              <div className="space-y-3">
                {idea.suggestedOutline.length === 0 ? (
                  <p className="text-xs text-[var(--cf-text-muted)]">
                    No outline steps yet. Add beats below or run &ldquo;Create Outline&rdquo; with AI.
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {idea.suggestedOutline.map((step, idx) => (
                      <li
                        key={`${idx}-${step.slice(0, 16)}`}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3.5 py-2.5 text-xs text-[var(--cf-text-primary)]"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] text-[var(--cf-primary-text)] shrink-0 mt-0.5">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveOutlineStep(idx)}
                          className="text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] p-1 cursor-pointer shrink-0"
                          aria-label={`Remove outline step ${idx + 1}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ol>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newOutlineStep}
                    onChange={(e) => setNewOutlineStep(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddOutlineStep();
                      }
                    }}
                    placeholder="Add an outline beat or talking point..."
                    className={`flex-1 ${STUDIO_TOKENS.inputField}`}
                  />
                  <button
                    type="button"
                    onClick={handleAddOutlineStep}
                    className={STUDIO_TOKENS.btnSecondary}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </SectionPanel>

            {/* Hook Bank & Variations */}
            <SectionPanel
              title="Hooks Bank & Angle Variations"
              subtitle="Collect alternate openings and cross-platform variations."
            >
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                    Alternate Hooks ({(idea.hooks || []).length})
                  </div>
                  {(idea.hooks || []).length > 0 && (
                    <div className="space-y-1.5">
                      {(idea.hooks || []).map((h, i) => (
                        <div
                          key={`${i}-${h.slice(0, 14)}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)]"
                        >
                          <span className="leading-relaxed">{h}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setHook(h);
                              commitIdeaPatch({ hook: h }, 'Set as primary hook');
                            }}
                            className="text-[11px] font-medium text-[var(--cf-primary-text)] hover:text-[var(--cf-primary-text)] whitespace-nowrap cursor-pointer shrink-0"
                          >
                            Use Primary
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newHookInput}
                      onChange={(e) => setNewHookInput(e.target.value)}
                      placeholder="Save another hook variation..."
                      className={`flex-1 ${STUDIO_TOKENS.inputField}`}
                    />
                    <button
                      type="button"
                      onClick={handleAddHookToBank}
                      className={STUDIO_TOKENS.btnSecondary}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Save Hook</span>
                    </button>
                  </div>
                </div>

                {(idea.variations || []).length > 0 && (
                  <div className="pt-3 border-t border-[var(--cf-border-subtle)] space-y-2">
                    <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                      Saved Angle / Platform Variations ({idea.variations!.length})
                    </div>
                    <div className="space-y-2">
                      {idea.variations!.map((v) => (
                        <div
                          key={v.id}
                          className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[var(--cf-text-primary)]">{v.label}</span>
                            {v.platform && (
                              <span className="font-mono text-[10px] text-[var(--cf-primary-text)]">
                                {v.platform}
                              </span>
                            )}
                          </div>
                          <p className="text-[var(--cf-text-secondary)] leading-relaxed">
                            {v.content || v.angle}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </SectionPanel>
          </div>

          {/* Right: 9 Live Centralized AI Development Actions */}
          <div className="lg:col-span-5 space-y-5">
            <SectionPanel
              title="AI Idea Development"
              subtitle={
                providerStatus?.configured
                  ? `Connected to ${providerStatus.provider} (${defaultModel}). Brainstorming drafts are never presented as verified research.`
                  : 'AI provider is not configured on the server — manual editing remains fully available.'
              }
            >
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="ai-dev-instruction"
                    className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1"
                  >
                    Optional Steering Instruction
                  </label>
                  <input
                    id="ai-dev-instruction"
                    type="text"
                    value={extraInstruction}
                    onChange={(e) => setExtraInstruction(e.target.value)}
                    placeholder="e.g., Keep it under 60 seconds, focus on practical examples..."
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
                  {DEVELOP_ACTIONS.map((act) => {
                    const isRunning = isDeveloping && activeDevAction === act.id;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        disabled={isDeveloping}
                        onClick={() => handleRunDevelopAction(act.id)}
                        className="text-start rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-cyan-400/50 hover:bg-[var(--cf-bg-hover)] disabled:opacity-60 p-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                            {act.label}
                          </span>
                          {isRunning ? (
                            <Loader2 className="h-3.5 w-3.5 text-[var(--cf-primary-text)] animate-spin shrink-0" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5 text-[var(--cf-primary-text)] shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[var(--cf-text-muted)]">{act.hint}</p>
                      </button>
                    );
                  })}
                </div>

                {isDeveloping && (
                  <div className="flex items-center justify-between rounded-xl border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-primary-text)]">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Running centralized AI action...</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => devAbortRef.current?.abort()}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--cf-bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cf-danger-text)] hover:text-[var(--cf-danger-text)] cursor-pointer"
                    >
                      <Square className="h-3 w-3" />
                      <span>Stop</span>
                    </button>
                  </div>
                )}

                {devError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger-text)] flex items-start gap-2"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[var(--cf-danger-text)]" />
                    <span>{devError}</span>
                  </div>
                )}

                {latestDevResult && (
                  <div className="rounded-xl border border-violet-500/35 bg-[var(--cf-bg-inset)] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                          {latestDevResult.actionLabel}
                        </div>
                        <div className="text-[11px] text-[var(--cf-text-muted)]">
                          AI brainstorming draft · {latestDevResult.model} · {latestDevResult.latencyMs}ms
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyDevResultToIdea(latestDevResult)}
                        className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 px-2.5 py-1.5 text-[11px] font-semibold text-[var(--cf-primary-text)] cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                        <span>Apply to Idea</span>
                      </button>
                    </div>

                    <p className="text-xs text-[var(--cf-text-primary)] leading-relaxed whitespace-pre-line">
                      {latestDevResult.primaryText}
                    </p>

                    {latestDevResult.hooks && latestDevResult.hooks.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-mono uppercase text-[var(--cf-primary-text)]">
                          Suggested Hooks
                        </div>
                        <ul className="space-y-1 text-xs text-[var(--cf-text-secondary)] list-disc ps-4">
                          {latestDevResult.hooks.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {latestDevResult.outlineSteps && latestDevResult.outlineSteps.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-mono uppercase text-[var(--cf-primary-text)]">
                          Suggested Outline
                        </div>
                        <ol className="space-y-1 text-xs text-[var(--cf-text-secondary)] list-decimal ps-4">
                          {latestDevResult.outlineSteps.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {latestDevResult.questions && latestDevResult.questions.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-mono uppercase text-[var(--cf-primary-text)]">
                          Questions to Investigate
                        </div>
                        <ul className="space-y-1 text-xs text-[var(--cf-text-secondary)] list-disc ps-4">
                          {latestDevResult.questions.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {latestDevResult.items && latestDevResult.items.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {latestDevResult.items.map((item, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5 text-xs"
                          >
                            <div className="font-semibold text-[var(--cf-text-primary)]">
                              {item.title}
                              {item.meta ? (
                                <span className="ms-2 font-mono text-[10px] text-[var(--cf-primary-text)]">
                                  {item.meta}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-0.5 text-[var(--cf-text-secondary)] leading-relaxed">{item.body}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Saved AI Suggestion History */}
                {(idea.aiSuggestions || []).length > 0 && (
                  <div className="pt-3 border-t border-[var(--cf-border-subtle)] space-y-2">
                    <div className="text-xs font-semibold text-[var(--cf-text-secondary)]">
                      Recent AI Development Log ({idea.aiSuggestions!.length})
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto pe-1">
                      {idea.aiSuggestions!.slice(0, 6).map((s) => (
                        <div
                          key={s.id}
                          className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-[var(--cf-primary-text)]">{s.label}</span>
                            <span className="font-mono text-[var(--cf-text-muted)]">
                              {s.modelUsed || 'AI'}
                            </span>
                          </div>
                          <p className="text-[var(--cf-text-secondary)] line-clamp-3 leading-relaxed">
                            {s.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </SectionPanel>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: EVALUATE ==================== */}
      {activeTab === 'evaluate' && (
        <div className="space-y-5">
          {/* Mandatory Analytical-Aid Disclaimer */}
          <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-4 py-3 text-xs text-[var(--cf-warning-text)] flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[var(--cf-warning-text)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-semibold text-[var(--cf-warning-text)]">Editorial Analytical Aid: </span>
              {idea.evaluation?.disclaimer || IDEA_ANALYTICAL_DISCLAIMER}
            </div>
          </div>

          <SectionPanel
            title="Idea Evaluation (6 Editorial Criteria)"
            subtitle="Structured review of Audience Relevance, Originality, Clarity, Feasibility, Creator Fit, and Potential Value."
            headerAction={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualRubric((prev) => !prev)}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <span>{showManualRubric ? 'Close Manual Rubric' : 'Manual Rubric'}</span>
                </button>
                {isEvaluating ? (
                  <button
                    type="button"
                    onClick={() => evalAbortRef.current?.abort()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--cf-danger-text)] cursor-pointer min-h-[40px]"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>Stop Evaluation</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleRunAiEvaluation}
                    className={STUDIO_TOKENS.btnPrimary}
                  >
                    {idea.evaluation ? (
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {idea.evaluation ? 'Re-evaluate with AI' : 'Evaluate with AI'}
                    </span>
                  </button>
                )}
              </div>
            }
          >
            {evalError && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger-text)] flex items-start gap-2"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[var(--cf-danger-text)]" />
                <span>{evalError}</span>
              </div>
            )}

            {/* Manual Rubric Form */}
            {showManualRubric && (
              <form
                onSubmit={handleSaveManualEvaluation}
                className="mb-6 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-4"
              >
                <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                  Manual Creator Rubric (Score 1–5 per criterion)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {manualCriteria.map((c, idx) => (
                    <div
                      key={c.key}
                      className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--cf-text-primary)]">{c.label}</span>
                        <span className="font-mono text-xs text-[var(--cf-primary-text)]">{c.score}/5</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={1}
                        value={c.score}
                        onChange={(e) => {
                          const score = Number(e.target.value);
                          setManualCriteria((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, score } : item))
                          );
                        }}
                        className="w-full accent-cyan-400"
                      />
                      <input
                        type="text"
                        value={c.rationale}
                        onChange={(e) => {
                          const rationale = e.target.value;
                          setManualCriteria((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, rationale } : item))
                          );
                        }}
                        placeholder="Short rationale..."
                        className={STUDIO_TOKENS.inputField}
                      />
                    </div>
                  ))}
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                    Overall Editorial Summary
                  </label>
                  <textarea
                    rows={2}
                    value={manualSummary}
                    onChange={(e) => setManualSummary(e.target.value)}
                    placeholder="Key decision notes for this idea..."
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowManualRubric(false)}
                    className={STUDIO_TOKENS.btnSecondary}
                  >
                    Cancel
                  </button>
                  <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
                    Save Manual Evaluation
                  </button>
                </div>
              </form>
            )}

            {/* Saved Evaluation Results */}
            {!idea.evaluation ? (
              <div className="py-8 text-center space-y-2">
                <Scale className="h-8 w-8 text-[var(--cf-text-muted)] mx-auto" aria-hidden="true" />
                <div className="text-sm font-medium text-[var(--cf-text-primary)]">
                  No evaluation recorded yet
                </div>
                <p className="text-xs text-[var(--cf-text-muted)] max-w-md mx-auto">
                  Run AI Evaluation for structured criterion-level critique or score the 6 criteria manually.
                  You can re-evaluate anytime after editing your idea or adding research.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono uppercase tracking-wider text-[var(--cf-text-muted)]">
                      Overall Structural Score ({idea.evaluation.evaluatedBy === 'ai' ? `AI · ${idea.evaluation.modelUsed || 'Gemini'}` : 'Manual Rubric'})
                    </div>
                    <p className="text-sm text-[var(--cf-text-primary)] leading-relaxed">
                      {idea.evaluation.summary}
                    </p>
                  </div>
                  <div className="shrink-0 text-center rounded-xl border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-5 py-3">
                    <div className="font-mono text-2xl font-bold text-[var(--cf-primary-text)] tabular-nums">
                      {idea.evaluation.overallScore.toFixed(1)}
                      <span className="text-sm text-[var(--cf-text-muted)]">/5</span>
                    </div>
                    <div className="text-[10px] font-mono uppercase text-[var(--cf-text-muted)]">
                      Analytical Score
                    </div>
                  </div>
                </div>

                {/* 6 Criterion Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {idea.evaluation.criteria.map((c) => (
                    <div
                      key={c.key}
                      className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--cf-text-primary)]">{c.label}</span>
                        <span className="font-mono text-xs font-semibold text-[var(--cf-primary-text)] tabular-nums">
                          {c.score}/5
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--cf-border-subtle)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                          style={{ width: `${Math.min(100, (c.score / 5) * 100)}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
                        {c.rationale}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Strengths / Weaknesses / Risks / Improvements */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] p-4 space-y-2">
                    <div className="text-xs font-semibold text-[var(--cf-success-text)]">Strengths</div>
                    {idea.evaluation.strengths.length === 0 ? (
                      <p className="text-xs text-[var(--cf-text-muted)]">None noted.</p>
                    ) : (
                      <ul className="space-y-1 text-xs text-[var(--cf-text-primary)] list-disc ps-4">
                        {idea.evaluation.strengths.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-4 space-y-2">
                    <div className="text-xs font-semibold text-[var(--cf-warning-text)]">
                      Weaknesses &amp; Gaps
                    </div>
                    {idea.evaluation.weaknesses.length === 0 ? (
                      <p className="text-xs text-[var(--cf-text-muted)]">None noted.</p>
                    ) : (
                      <ul className="space-y-1 text-xs text-[var(--cf-text-primary)] list-disc ps-4">
                        {idea.evaluation.weaknesses.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-4 space-y-2">
                    <div className="text-xs font-semibold text-[var(--cf-danger-text)]">
                      Editorial &amp; Production Risks
                    </div>
                    {idea.evaluation.risks.length === 0 ? (
                      <p className="text-xs text-[var(--cf-text-muted)]">No major risks flagged.</p>
                    ) : (
                      <ul className="space-y-1 text-xs text-[var(--cf-text-primary)] list-disc ps-4">
                        {idea.evaluation.risks.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] p-4 space-y-2">
                    <div className="text-xs font-semibold text-[var(--cf-primary-text)]">
                      Suggested Improvements
                    </div>
                    {idea.evaluation.improvementSuggestions.length === 0 ? (
                      <p className="text-xs text-[var(--cf-text-muted)]">No improvement items listed.</p>
                    ) : (
                      <ul className="space-y-1 text-xs text-[var(--cf-text-primary)] list-disc ps-4">
                        {idea.evaluation.improvementSuggestions.map((imp, i) => (
                          <li key={i}>{imp}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}
          </SectionPanel>
        </div>
      )}

      {/* ==================== TAB 3: CONTENT RESEARCH ==================== */}
      {activeTab === 'research' && (
        <div className="space-y-5">
          {/* Honest Trust Callout: User-Recorded Research vs AI Brainstorming */}
          <div className="rounded-xl border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-4 py-3 text-xs text-[var(--cf-text-primary)] flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[var(--cf-primary-text)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <span className="font-semibold text-[var(--cf-primary-text)]">
                Verified Creator Research vs. AI Drafts:{' '}
              </span>
              CreatorFlow does not browse the live web or fabricate citations. Sources, URLs, and
              claim verifications recorded here represent your own verified references, kept
              strictly separate from AI brainstorming suggestions.
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Notes, Questions, Claims */}
            <div className="lg:col-span-6 space-y-5">
              {/* Research Notes */}
              <SectionPanel
                title="Research Notes"
                subtitle="Synthesize findings, interview takeaways, and data context."
                headerAction={
                  <button
                    type="button"
                    onClick={() =>
                      commitResearch(
                        { ...research, notes: researchNotes },
                        'Research notes saved'
                      )
                    }
                    className={STUDIO_TOKENS.btnPrimary}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save Notes</span>
                  </button>
                }
              >
                <textarea
                  rows={5}
                  value={researchNotes}
                  onChange={(e) => setResearchNotes(e.target.value)}
                  placeholder="Write your research synthesis, key metrics you confirmed, or quotes to verify..."
                  className={STUDIO_TOKENS.inputField}
                />
              </SectionPanel>

              {/* Questions to Investigate */}
              <SectionPanel
                title="Questions to Investigate"
                subtitle={`${research.questions.filter((q) => !q.answered).length} open · ${research.questions.filter((q) => q.answered).length} answered`}
              >
                <div className="space-y-3">
                  <form onSubmit={handleAddQuestion} className="flex gap-2">
                    <input
                      type="text"
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      placeholder="Add an open research question..."
                      className={`flex-1 ${STUDIO_TOKENS.inputField}`}
                    />
                    <button type="submit" className={STUDIO_TOKENS.btnSecondary}>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add</span>
                    </button>
                  </form>

                  {research.questions.length === 0 ? (
                    <p className="text-xs text-[var(--cf-text-muted)]">
                      No research questions logged yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {research.questions.map((q) => (
                        <div
                          key={q.id}
                          className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 flex items-start justify-between gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              commitResearch({
                                ...research,
                                questions: research.questions.map((item) =>
                                  item.id === q.id
                                    ? { ...item, answered: !item.answered }
                                    : item
                                ),
                              })
                            }
                            className="flex items-start gap-2.5 text-start cursor-pointer min-w-0 flex-1"
                          >
                            {q.answered ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <HelpCircle className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                            )}
                            <span
                              className={`text-xs leading-relaxed ${
                                q.answered
                                  ? 'line-through text-[var(--cf-text-muted)]'
                                  : 'text-[var(--cf-text-primary)]'
                              }`}
                            >
                              {q.question}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              commitResearch({
                                ...research,
                                questions: research.questions.filter(
                                  (item) => item.id !== q.id
                                ),
                              })
                            }
                            className="text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] p-1 cursor-pointer shrink-0"
                            aria-label="Delete research question"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </SectionPanel>

              {/* Claims Requiring Verification */}
              <SectionPanel
                title="Claims Requiring Verification"
                subtitle="Track statistics, quotes, or factual assertions before scripting."
              >
                <div className="space-y-3">
                  <form onSubmit={handleAddClaim} className="space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={claimText}
                        onChange={(e) => setClaimText(e.target.value)}
                        placeholder="Enter a claim or stat that needs fact-checking..."
                        className={`flex-1 ${STUDIO_TOKENS.inputField}`}
                      />
                      <select
                        aria-label="Initial claim status"
                        value={claimStatus}
                        onChange={(e) =>
                          setClaimStatus(e.target.value as ResearchClaimStatus)
                        }
                        className={STUDIO_TOKENS.selectField}
                      >
                        <option value="unverified">Unverified</option>
                        <option value="needs-source">Needs Source</option>
                        <option value="verified">Verified</option>
                        <option value="disputed">Disputed</option>
                      </select>
                      <button type="submit" className={STUDIO_TOKENS.btnSecondary}>
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    </div>
                  </form>

                  {research.claims.length === 0 ? (
                    <p className="text-xs text-[var(--cf-text-muted)]">
                      No claims logged yet. Add facts or numbers you plan to cite.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {research.claims.map((claim) => {
                        const meta = RESEARCH_CLAIM_STATUS_META[claim.status];
                        return (
                          <div
                            key={claim.id}
                            className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs text-[var(--cf-text-primary)] leading-relaxed">
                                {claim.claim}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  commitResearch({
                                    ...research,
                                    claims: research.claims.filter(
                                      (c) => c.id !== claim.id
                                    ),
                                  })
                                }
                                className="text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] p-1 cursor-pointer shrink-0"
                                aria-label="Delete claim"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              <select
                                aria-label="Update claim verification status"
                                value={claim.status}
                                onChange={(e) =>
                                  commitResearch({
                                    ...research,
                                    claims: research.claims.map((c) =>
                                      c.id === claim.id
                                        ? {
                                            ...c,
                                            status: e.target
                                              .value as ResearchClaimStatus,
                                          }
                                        : c
                                    ),
                                  })
                                }
                                className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] px-2 py-1 text-[11px] text-[var(--cf-text-primary)]"
                              >
                                <option value="unverified">Unverified</option>
                                <option value="needs-source">Needs Source</option>
                                <option value="verified">Verified</option>
                                <option value="disputed">Disputed</option>
                              </select>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </SectionPanel>
            </div>

            {/* Right: Source Library */}
            <div className="lg:col-span-6 space-y-5">
              <SectionPanel
                title="Source Library"
                subtitle={`${research.sources.length} user-recorded reference${research.sources.length === 1 ? '' : 's'}`}
              >
                <form
                  onSubmit={handleAddSource}
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3 mb-4"
                >
                  <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                    Record a Verified Reference Source
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="src-title"
                        className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1"
                      >
                        Source Title <span className="text-rose-400">*</span>
                      </label>
                      <input
                        id="src-title"
                        type="text"
                        required
                        value={sourceTitle}
                        onChange={(e) => setSourceTitle(e.target.value)}
                        placeholder="e.g., Official Platform Documentation or Interview Notes"
                        className={STUDIO_TOKENS.inputField}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="src-url"
                        className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1"
                      >
                        Reference URL (http:// or https://, optional)
                      </label>
                      <input
                        id="src-url"
                        type="text"
                        value={sourceUrl}
                        onChange={(e) => {
                          setSourceUrl(e.target.value);
                          setSourceUrlError(null);
                        }}
                        placeholder="https://example.com/report"
                        className={STUDIO_TOKENS.inputField}
                      />
                      {sourceUrlError && (
                        <p className="mt-1 text-[11px] text-[var(--cf-danger-text)]">{sourceUrlError}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="src-type"
                        className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1"
                      >
                        Source Type
                      </label>
                      <select
                        id="src-type"
                        value={sourceType}
                        onChange={(e) =>
                          setSourceType(e.target.value as ResearchSourceType)
                        }
                        className={`w-full ${STUDIO_TOKENS.selectField}`}
                      >
                        {Object.entries(RESEARCH_SOURCE_TYPE_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="src-group"
                        className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1"
                      >
                        Research Category / Group
                      </label>
                      <input
                        id="src-group"
                        type="text"
                        value={sourceGroup}
                        onChange={(e) => setSourceGroup(e.target.value)}
                        placeholder="e.g., Benchmarks, Case Studies"
                        className={STUDIO_TOKENS.inputField}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="src-project"
                        className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1"
                      >
                        Link to Project (optional)
                      </label>
                      <select
                        id="src-project"
                        value={sourceLinkedProjectId}
                        onChange={(e) => setSourceLinkedProjectId(e.target.value)}
                        className={`w-full ${STUDIO_TOKENS.selectField}`}
                      >
                        <option value="">Idea-only reference</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="src-notes"
                        className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1"
                      >
                        Key Takeaway / Notes
                      </label>
                      <textarea
                        id="src-notes"
                        rows={2}
                        value={sourceNotes}
                        onChange={(e) => setSourceNotes(e.target.value)}
                        placeholder="Summarize the exact quote, data point, or insight..."
                        className={STUDIO_TOKENS.inputField}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Source</span>
                    </button>
                  </div>
                </form>

                {/* Filter sources by group */}
                {sourceGroups.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5 mb-3">
                    <button
                      type="button"
                      onClick={() => setSourceFilterGroup('all')}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border cursor-pointer ${
                        sourceFilterGroup === 'all'
                          ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)]'
                      }`}
                    >
                      All ({research.sources.length})
                    </button>
                    {sourceGroups.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setSourceFilterGroup(g)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border cursor-pointer ${
                          sourceFilterGroup === g
                            ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                            : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)]'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                )}

                {filteredSources.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[var(--cf-text-muted)]">
                    No recorded sources yet. Add articles, papers, interviews, or datasets you
                    personally verified.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredSources.map((src) => {
                      const srcProj = projects.find((p) => p.id === src.linkedProjectId);
                      return (
                        <div
                          key={src.id}
                          className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                                {src.title}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--cf-text-muted)]">
                                <span className="text-[var(--cf-primary-text)]">
                                  {RESEARCH_SOURCE_TYPE_LABELS[src.sourceType]}
                                </span>
                                {src.groupLabel && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{src.groupLabel}</span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{src.researchDate}</span>
                                {srcProj && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[var(--cf-primary-text)]">{srcProj.title}</span>
                                  </>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                commitResearch({
                                  ...research,
                                  sources: research.sources.filter((s) => s.id !== src.id),
                                })
                              }
                              className="text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] p-1 cursor-pointer shrink-0"
                              aria-label={`Delete source ${src.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          {src.notes && (
                            <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
                              {src.notes}
                            </p>
                          )}

                          {src.url && isSafeHttpUrl(src.url) && (
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--cf-primary-text)] hover:text-[var(--cf-primary-text)] break-all"
                            >
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>{src.url}</span>
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </SectionPanel>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: CONVERT & SEND ==================== */}
      {activeTab === 'convert' && (
        <div className="space-y-5">
          {convertFeedback && (
            <div className="rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-4 py-3 text-xs text-[var(--cf-success-text)] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{convertFeedback}</span>
            </div>
          )}

          {/* Target Project Selector for existing-project conversions */}
          <SectionPanel
            title="Conversion Target Context"
            subtitle="Choose an existing project when sending Script, Planner, Storyboard, or Content Brief outputs (or create a brand-new Project below)."
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <label
                htmlFor="convert-target-project"
                className="text-xs font-medium text-[var(--cf-text-secondary)] shrink-0"
              >
                Target Project:
              </label>
              <select
                id="convert-target-project"
                value={convertTargetProjectId}
                onChange={(e) => setConvertTargetProjectId(e.target.value)}
                className={`flex-1 max-w-md ${STUDIO_TOKENS.selectField}`}
              >
                <option value="">Create / standalone (no existing project)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.primaryPlatform})
                  </option>
                ))}
              </select>
              {linkedProject && (
                <button
                  type="button"
                  onClick={() => onOpenProject(linkedProject.id)}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <Link2 className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" aria-hidden="true" />
                  <span>Open Linked Project</span>
                </button>
              )}
            </div>
          </SectionPanel>

          {/* 5 Conversion Workflow Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. IDEA -> PROJECT */}
            <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 flex flex-col justify-between gap-4`}>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--cf-text-primary)]">
                    <FolderKanban className="h-4 w-4 text-[var(--cf-primary-text)]" aria-hidden="true" />
                    <span>1. Idea → Project</span>
                  </div>
                  {hasConvertedToProject && (
                    <span className="rounded-md border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--cf-primary-text)]">
                      Already Converted
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                  Creates a full CreatorFlow Project initialized with this idea&apos;s brief,
                  opening hook, outline script, storyboard scenes, design headline, tags, and
                  recorded research summary.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {hasConvertedToProject && idea.convertedProjectId ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenProject(idea.convertedProjectId!)}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      <span>Open Created Project</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onConvertToProject(idea, true);
                        setConvertFeedback('Created a new Project from this idea.');
                      }}
                      className={STUDIO_TOKENS.btnSecondary}
                    >
                      <span>Create Another Copy</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onConvertToProject(idea, false);
                      setConvertFeedback('Project created from idea.');
                    }}
                    className={STUDIO_TOKENS.btnPrimary}
                  >
                    <span>Convert to Project</span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* 2. IDEA -> SCRIPT */}
            <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 flex flex-col justify-between gap-4`}>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--cf-text-primary)]">
                  <FileText className="h-4 w-4 text-[var(--cf-primary-text)]" aria-hidden="true" />
                  <span>2. Idea → Script Studio</span>
                </div>
                <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                  Transfers your opening hook, core concept intro, numbered outline beats, and
                  CTA directly into the selected project&apos;s Script Studio (or creates a new
                  project if none is selected).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onConvertToScript(idea, convertTargetProjectId || undefined);
                  setConvertFeedback('Sent idea structure to Script Studio.');
                }}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <FileText className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" aria-hidden="true" />
                <span>Send to Script Studio</span>
              </button>
            </div>

            {/* 3. IDEA -> PLANNER */}
            <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 flex flex-col justify-between gap-4`}>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--cf-text-primary)]">
                    <CalendarPlus className="h-4 w-4 text-[var(--cf-success-text)]" aria-hidden="true" />
                    <span>3. Idea → Content Planner</span>
                  </div>
                  {hasConvertedToPlanner && (
                    <span className="rounded-md border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--cf-success-text)]">
                      Scheduled
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                  Creates a scheduled Draft item in Content Planner carrying platform, format,
                  objective, hook, CTA, and research source count.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onConvertToPlanner(idea, convertTargetProjectId || undefined);
                  setConvertFeedback('Added draft milestone to Content Planner.');
                }}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <CalendarPlus className="h-3.5 w-3.5 text-[var(--cf-success-text)]" aria-hidden="true" />
                <span>
                  {hasConvertedToPlanner ? 'Add Another Planner Entry' : 'Send to Planner'}
                </span>
              </button>
            </div>

            {/* 4. IDEA -> VIDEO STORYBOARD */}
            <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 flex flex-col justify-between gap-4`}>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--cf-text-primary)]">
                  <Clapperboard className="h-4 w-4 text-[var(--cf-warning-text)]" aria-hidden="true" />
                  <span>4. Idea → Video Storyboard</span>
                </div>
                <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                  Builds scene-by-scene narration, visual direction, and duration beats in Video
                  Studio from this idea&apos;s hook and outline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onConvertToStoryboard(idea, convertTargetProjectId || undefined);
                  setConvertFeedback('Built storyboard scenes in Video Studio.');
                }}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <Clapperboard className="h-3.5 w-3.5 text-[var(--cf-warning-text)]" aria-hidden="true" />
                <span>Send to Video Studio</span>
              </button>
            </div>
          </div>

          {/* 5. IDEA -> CONTENT BRIEF */}
          <SectionPanel
            title="5. Idea → Content Brief"
            subtitle="Structured Markdown brief combining angle, hook, outline, CTA, and user-recorded sources."
            headerAction={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  {briefCopied ? (
                    <Check className="h-3.5 w-3.5 text-[var(--cf-success-text)]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{briefCopied ? 'Copied' : 'Copy Markdown'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBrief}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download .md</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveBriefToProject(
                      idea,
                      briefMarkdown,
                      convertTargetProjectId || undefined
                    );
                    setConvertFeedback(
                      convertTargetProjectId
                        ? 'Attached Content Brief to target project.'
                        : 'Saved Content Brief into a new Project.'
                    );
                  }}
                  className={STUDIO_TOKENS.btnPrimary}
                >
                  <span>Attach to Project</span>
                </button>
              </div>
            }
          >
            <pre className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 text-xs text-[var(--cf-text-primary)] font-mono whitespace-pre-wrap overflow-x-auto leading-relaxed">
              {briefMarkdown}
            </pre>
          </SectionPanel>

          {/* Conversion Log */}
          {(idea.conversionLog || []).length > 0 && (
            <SectionPanel
              title="Conversion History"
              subtitle="Audit trail of where this idea has been sent."
            >
              <div className="divide-y divide-[var(--cf-border-subtle)] text-xs">
                {idea.conversionLog!.map((entry, idx) => (
                  <div
                    key={`${entry.target}-${entry.convertedAt}-${idx}`}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <span className="text-[var(--cf-text-primary)] font-medium capitalize">
                      Sent to {entry.target}
                      {entry.targetTitle ? ` · ${entry.targetTitle}` : ''}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--cf-text-muted)]">
                      {entry.convertedAt.slice(0, 10)}
                    </span>
                  </div>
                ))}
              </div>
            </SectionPanel>
          )}
        </div>
      )}
    </div>
  );
};
