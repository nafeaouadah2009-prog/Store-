import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  Copy,
  Edit3,
  Loader2,
  MessageSquare,
  MessageSquarePlus,
  PanelLeft,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Square,
  Trash2,
  User,
  Wand2,
  X,
} from 'lucide-react';
import type {
  ContentLanguage,
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
  WorkflowStage,
} from '../types/creatorflow';
import type {
  AiChatMessage,
  AiContextScope,
  AiConversation,
  AiModelId,
  AiProviderStatus,
  AiToolId,
  AiUsageRecord,
} from '../types/ai';
import { WorkflowProgressBar } from '../components/ui/WorkflowProgressBar';
import { ModalDialog } from '../components/ui/ModalDialog';
import { MarkdownRenderer } from '../components/ai/MarkdownRenderer';
import { AiContextSelector } from '../components/ai/AiContextSelector';
import {
  AiToolkitPanel,
  type AiToolkitTransferPayload,
} from '../components/ai/AiToolkitPanel';
import { buildScopedProjectContext } from '../services/aiContextBuilder';
import { AiClientError, streamAiChat } from '../services/aiClientService';
import { STUDIO_TOKENS } from '../styles/designTokens';
import type { AppwriteAuthUser } from '../lib/appwriteClient';
import { useI18n } from '../i18n';

interface AiAssistantPageProps {
  projects: Project[];
  activeProject: Project;
  ideas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  conversations: AiConversation[];
  activeConversationId: string;
  onSelectConversation: (conversationId: string) => void;
  onCreateConversation: (projectId: string | null, initialTitle?: string) => string;
  onRenameConversation: (conversationId: string, title: string) => void;
  onDeleteConversation: (conversationId: string) => void;
  onUpdateConversationMessages: (
    conversationId: string,
    updater: (prev: AiChatMessage[]) => AiChatMessage[],
    projectIdOverride?: string | null
  ) => void;
  onRecordUsage: (record: AiUsageRecord) => void;
  onTransferResult: (payload: AiToolkitTransferPayload) => void;
  onSelectProject: (projectId: string) => void;
  onChangeStage: (stage: WorkflowStage) => void;
  onNavigate: (page: PageId) => void;
  providerStatus: AiProviderStatus | null;
  onRefreshProviderStatus: () => void;
  preferredModel: AiModelId;
  onChangePreferredModel: (model: AiModelId) => void;
  defaultScope: AiContextScope;
  defaultLanguage: ContentLanguage;
  defaultTone: string;
  showUsageBadges: boolean;
  authUser: AppwriteAuthUser | null;
  initialTab?: 'chat' | 'toolkit';
  initialToolId?: AiToolId;
}

export const AiAssistantPage: React.FC<AiAssistantPageProps> = ({
  projects,
  activeProject,
  ideas,
  plannerItems,
  mediaAssets,
  conversations,
  activeConversationId,
  onSelectConversation,
  onCreateConversation,
  onRenameConversation,
  onDeleteConversation,
  onUpdateConversationMessages,
  onRecordUsage,
  onTransferResult,
  onSelectProject,
  onChangeStage,
  onNavigate,
  providerStatus,
  onRefreshProviderStatus,
  preferredModel,
  onChangePreferredModel,
  defaultScope,
  defaultLanguage,
  defaultTone,
  showUsageBadges,
  authUser,
  initialTab = 'chat',
  initialToolId = 'idea-generation',
}) => {
  const { isRtl } = useI18n();
  const [activeTab, setActiveTab] = useState<'chat' | 'toolkit'>(initialTab);
  const [sidebarOpenMobile, setSidebarOpenMobile] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const activeConversation = useMemo(
    () =>
      conversations.find((c) => c.id === activeConversationId) ||
      conversations[0] ||
      null,
    [conversations, activeConversationId]
  );

  const [contextProjectId, setContextProjectId] = useState<string | null>(
    activeConversation?.projectId ?? activeProject.id
  );
  const [contextScope, setContextScope] = useState<AiContextScope>(defaultScope);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [transferBanner, setTransferBanner] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Keep context project synchronized when switching conversations
  useEffect(() => {
    if (activeConversation) {
      setContextProjectId(activeConversation.projectId);
    }
  }, [activeConversation?.id]);

  // Abort in-flight stream on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const contextProject = useMemo(
    () =>
      contextProjectId
        ? projects.find((p) => p.id === contextProjectId) || null
        : null,
    [projects, contextProjectId]
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conv) => {
      if (conv.title.toLowerCase().includes(q)) return true;
      return conv.messages.some((m) => m.content.toLowerCase().includes(q));
    });
  }, [conversations, searchQuery]);

  const starterPrompts = useMemo(() => {
    if (contextProject) {
      return isRtl
        ? [
            `اقترح 3 افتتاحيات عالية التفاعل لمشروع "${contextProject.title}"`,
            'راجع النص والمشاهد الحالية واقترح أهم 3 تحسينات',
            `قسّم "${contextProject.title}" إلى 5 مشاهد مصورة مع تعليق مناسب`,
            `أعد صياغة هذا المشروع لمنصة ${contextProject.primaryPlatform === 'LinkedIn' ? 'YouTube Shorts' : 'LinkedIn'}`,
          ]
        : [
            `Draft 3 high-retention opening hooks for "${contextProject.title}"`,
            `Audit the current script & scenes and identify the top 3 improvements`,
            `Break "${contextProject.title}" into 5 visual storyboard scenes with captions`,
            `Repurpose this project into a ${contextProject.primaryPlatform === 'LinkedIn' ? 'YouTube Short' : 'LinkedIn post'} and social caption`,
          ];
    }
    return isRtl
      ? [
          'اقترح 5 أفكار فيديو تعليمية دائمة التفاعل لزيادة إنتاجية الصناع',
          'صمم جدول نشر لأسبوعين يجمع بين فيديو طويل و3 مقاطع قصيرة',
          'قارن بين 3 هياكل افتتاحية لفيديو تعليمي مدته 60 ثانية',
          'اكتب قائمة تحقق عملية من الفكرة حتى النشر النهائي',
        ]
      : [
          'Brainstorm 5 evergreen educational video ideas for creator productivity',
          'Design a 2-week publishing calendar balancing 1 long-form and 3 short-form posts',
          'Compare three hook structures for a 60-second vertical tutorial',
          'Write a clean creator production checklist from Idea to Publish',
        ];
  }, [contextProject, isRtl]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  const handleStopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const sendPrompt = async (rawPrompt: string, retryAssistantMsgId?: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || isStreaming) return;

    let targetConversationId = activeConversation?.id;
    if (!targetConversationId) {
      targetConversationId = onCreateConversation(
        contextProjectId,
        trimmed.slice(0, 48)
      );
    }

    const nowTime = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const nowIso = new Date().toISOString();

    const existingMessages =
      conversations.find((c) => c.id === targetConversationId)?.messages || [];

    // Prepare history sent to server (exclude errored placeholders or empty streaming msgs)
    const historyForApi = existingMessages
      .filter((m) => m.id !== retryAssistantMsgId && !m.error && m.content.trim().length > 0)
      .map((m) => ({ role: m.role, content: m.content }));

    const assistantMsgId = retryAssistantMsgId || `msg-ai-${Date.now() + 1}`;

    if (retryAssistantMsgId) {
      // Reset the errored assistant placeholder to streaming state
      onUpdateConversationMessages(
        targetConversationId,
        (prev) =>
          prev.map((m) =>
            m.id === retryAssistantMsgId
              ? {
                  ...m,
                  content: '',
                  error: undefined,
                  isStreaming: true,
                  timestamp: nowTime,
                }
              : m
          ),
        contextProjectId
      );
    } else {
      const userMsg: AiChatMessage = {
        id: `msg-usr-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: nowTime,
        createdAtIso: nowIso,
        stageTag: contextProject?.workflowStage,
      };
      const assistantPlaceholder: AiChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: nowTime,
        createdAtIso: nowIso,
        stageTag: contextProject?.workflowStage,
        modelUsed: preferredModel,
        isStreaming: true,
      };
      historyForApi.push({ role: 'user', content: trimmed });

      onUpdateConversationMessages(
        targetConversationId,
        (prev) => [...prev, userMsg, assistantPlaceholder],
        contextProjectId
      );
    }

    setInputText('');
    setIsStreaming(true);
    setTimeout(scrollToBottom, 40);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const builtContext = buildScopedProjectContext({
      project: contextProject,
      scope: contextScope,
      ideas,
      plannerItems,
      mediaAssets,
    });

    try {
      await streamAiChat(
        {
          conversationId: targetConversationId,
          model: preferredModel,
          messages: historyForApi,
          projectContext: builtContext.payload,
          language: contextProject?.language || defaultLanguage,
          tone: contextProject?.tone || defaultTone,
        },
        {
          signal: controller.signal,
          onChunk: (delta) => {
            onUpdateConversationMessages(targetConversationId!, (prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, content: m.content + delta, isStreaming: true }
                  : m
              )
            );
          },
          onDone: (final) => {
            onUpdateConversationMessages(targetConversationId!, (prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: final.content,
                      modelUsed: final.model,
                      followUpSuggestions: final.followUpSuggestions,
                      transferableText: final.content,
                      usage: final.usage,
                      isStreaming: false,
                      error: undefined,
                    }
                  : m
              )
            );
            onRecordUsage({
              id: `usage-${Date.now()}`,
              timestamp: new Date().toISOString(),
              kind: 'chat',
              model: final.model,
              projectId: contextProjectId,
              status: 'success',
              usage: final.usage,
              latencyMs: final.latencyMs,
            });
            onRefreshProviderStatus();
          },
        }
      );
    } catch (err) {
      const clientErr =
        err instanceof AiClientError
          ? err
          : new AiClientError({
              code: 'AI_UPSTREAM_ERROR',
              message:
                err instanceof Error ? err.message : 'Unable to reach AI service.',
              retryable: true,
              statusCode: 500,
            });

      if (clientErr.code === 'AI_CANCELLED') {
        onUpdateConversationMessages(targetConversationId, (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  isStreaming: false,
                  content: m.content
                    ? `${m.content}\n\n_(Generation stopped by user)_`
                    : 'Generation stopped before content arrived.',
                }
              : m
          )
        );
        onRecordUsage({
          id: `usage-${Date.now()}`,
          timestamp: new Date().toISOString(),
          kind: 'chat',
          model: preferredModel,
          projectId: contextProjectId,
          status: 'cancelled',
        });
      } else {
        onUpdateConversationMessages(targetConversationId, (prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  isStreaming: false,
                  error: {
                    code: clientErr.code,
                    message: clientErr.message,
                    retryable: clientErr.retryable,
                  },
                }
              : m
          )
        );
        onRecordUsage({
          id: `usage-${Date.now()}`,
          timestamp: new Date().toISOString(),
          kind: 'chat',
          model: preferredModel,
          projectId: contextProjectId,
          status: 'error',
        });
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsStreaming(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(inputText);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendPrompt(inputText);
    }
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleTransferMessage = (
    text: string,
    target: 'script-hook' | 'script-body' | 'idea-lab' | 'publish-caption'
  ) => {
    onTransferResult({
      target,
      text,
      projectId: contextProjectId || activeProject.id,
    });
    const labels: Record<typeof target, string> = {
      'script-hook': 'Script Studio (Hook)',
      'script-body': 'Script Studio (Main Body)',
      'idea-lab': 'Idea Lab (Saved Ideas)',
      'publish-caption': 'Publish Center (Caption)',
    };
    setTransferBanner(
      `Applied response to ${labels[target]} for "${
        contextProject?.title || activeProject.title
      }".`
    );
    setTimeout(() => setTransferBanner(null), 4000);
  };

  const handleStartRename = (conv: AiConversation) => {
    setRenamingId(conv.id);
    setRenameDraft(conv.title);
  };

  const handleCommitRename = () => {
    if (renamingId && renameDraft.trim()) {
      onRenameConversation(renamingId, renameDraft.trim());
    }
    setRenamingId(null);
    setRenameDraft('');
  };

  const conversationToDelete = deleteConfirmId
    ? conversations.find((c) => c.id === deleteConfirmId) || null
    : null;

  const findPrecedingUserPrompt = (assistantId: string): string => {
    const msgs = activeConversation?.messages || [];
    const idx = msgs.findIndex((m) => m.id === assistantId);
    for (let i = idx - 1; i >= 0; i -= 1) {
      if (msgs[i].role === 'user') return msgs[i].content;
    }
    return '';
  };

  return (
    <div data-cf-ui="true" className="space-y-5 cf-animate-in">
      {/* Shared Workflow Progress */}
      <WorkflowProgressBar
        projects={projects}
        activeProject={activeProject}
        plannerItems={plannerItems}
        mediaAssets={mediaAssets}
        ideas={ideas}
        onSelectProject={onSelectProject}
        onChangeStage={onChangeStage}
        onNavigateStagePage={onNavigate}
      />

      {/* Page Header + Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className={STUDIO_TOKENS.eyebrow}>
            <Sparkles className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" aria-hidden="true" />
            <span>
              {isRtl ? 'مساعد الذكاء المرتبط بمشروعك · ' : 'Centralized AI Infrastructure · '}
              {providerStatus?.configured
                ? `Google Gemini (${preferredModel})`
                : isRtl
                  ? 'يتطلب إعداد المزوّد على الخادم'
                  : 'Provider Configuration Required'}
            </span>
          </span>
          <h1 className={`mt-1 ${STUDIO_TOKENS.pageTitle}`}>
            {isRtl ? 'مساعد الذكاء وأدوات الصانع' : 'AI Studio Assistant & Creator Toolkit'}
          </h1>
          <p className={STUDIO_TOKENS.pageSubtitle}>
            {isRtl
              ? 'محادثة مرتبطة بسياق مشروعك مع ٢٠ أداة متخصصة لتوليد الأفكار والنصوص والخطط.'
              : "Project-aware conversational workspace and 20 structured creator AI tools powered by CreatorFlow's centralized server-side Gemini service."}
          </p>
        </div>

        {/* Mode Segmented Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="AI workspace mode"
            className="inline-flex rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              onClick={() => setActiveTab('chat')}
              className={`inline-flex items-center gap-2 min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'chat'
                  ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)]'
                  : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Assistant Chat</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'toolkit'}
              onClick={() => setActiveTab('toolkit')}
              className={`inline-flex items-center gap-2 min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'toolkit'
                  ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)]'
                  : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>AI Toolkit (20)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <span>AI Settings</span>
            <ArrowRight className="h-3.5 w-3.5 text-[var(--cf-accent-text)] rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Honest Provider / Guest Mode Status Strip */}
      {providerStatus && !providerStatus.configured && (
        <div className="rounded-2xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 text-xs text-[var(--cf-warning-text)] leading-relaxed">
            <AlertTriangle
              className="h-4 w-4 text-[var(--cf-warning)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <strong className="font-semibold">
                {providerStatus.configurationNote?.includes('VITE_API_BASE_URL')
                  ? 'Backend API URL Not Configured:'
                  : providerStatus.configurationNote?.includes('offline')
                  ? 'Offline — AI Requires Connectivity:'
                  : 'Live AI Provider Needs Server Configuration:'}
              </strong>{' '}
              {providerStatus.configurationNote} CreatorFlow never substitutes
              simulated AI answers when the server provider is unconfigured.
            </div>
          </div>
          <button
            type="button"
            onClick={onRefreshProviderStatus}
            className={`${STUDIO_TOKENS.btnSecondary} shrink-0 self-start sm:self-auto`}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Re-check Status</span>
          </button>
        </div>
      )}

      {!authUser && (
        <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cf-text-secondary)]">
          <span>
            <strong className="text-[var(--cf-text-primary)]">Guest Mode:</strong> Conversations are
            persisted locally in your browser (<code className="font-mono text-[var(--cf-accent-text)]">creatorflow_workspace_v2</code>).
            Sign in with Appwrite Cloud to sync history across devices.
          </span>
          <span className="font-mono text-[11px] text-[var(--cf-text-muted)]">
            Prompt Registry v{providerStatus?.promptRegistryVersion || '3.0.0'}
          </span>
        </div>
      )}

      {transferBanner && (
        <div
          role="status"
          className="cf-animate-in rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--cf-success-text)]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 text-[var(--cf-success)]" aria-hidden="true" />
            <span>{transferBanner}</span>
          </span>
          <button
            type="button"
            onClick={() => onNavigate('script-studio')}
            className="inline-flex items-center gap-1 font-semibold text-[var(--cf-accent-text)] hover:underline cursor-pointer"
          >
            <span>Inspect in Script Studio</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* TAB 2: 20-TOOL CREATOR AI TOOLKIT */}
      {activeTab === 'toolkit' ? (
        <AiToolkitPanel
          projects={projects}
          ideas={ideas}
          plannerItems={plannerItems}
          mediaAssets={mediaAssets}
          initialToolId={initialToolId}
          initialProjectId={contextProjectId}
          defaultScope={contextScope}
          preferredModel={preferredModel}
          defaultLanguage={defaultLanguage}
          defaultTone={defaultTone}
          providerStatus={providerStatus}
          onRecordUsage={onRecordUsage}
          onTransferResult={onTransferResult}
          onNavigate={onNavigate}
        />
      ) : (
        /* TAB 1: FULL CONVERSATION WORKSPACE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Mobile Conversations Toggle */}
          <div className="lg:hidden flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpenMobile((prev) => !prev)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <PanelLeft className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" aria-hidden="true" />
              <span>
                Conversations ({conversations.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                onCreateConversation(contextProjectId);
                setSidebarOpenMobile(false);
              }}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Chat</span>
            </button>
          </div>

          {/* Left Column (4 Cols): Conversation History Manager */}
          <aside
            className={`lg:col-span-4 ${
              sidebarOpenMobile ? 'block' : 'hidden lg:block'
            } ${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-editorial text-sm font-medium text-[var(--cf-text-primary)]">
                Conversations
              </h2>
              <button
                type="button"
                onClick={() => {
                  onCreateConversation(contextProjectId);
                  setSidebarOpenMobile(false);
                }}
                className="inline-flex items-center gap-1.5 min-h-[36px] rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] px-3 py-1.5 text-xs font-semibold text-[var(--cf-primary-foreground)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Chat</span>
              </button>
            </div>

            {/* Search Conversations */}
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--cf-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                aria-label="Search conversations"
                className={`${STUDIO_TOKENS.inputField} ps-9 py-2 text-xs`}
              />
            </div>

            {/* Conversation List */}
            <div className="space-y-1.5 max-h-[520px] overflow-y-auto pe-0.5">
              {filteredConversations.map((conv) => {
                const isSelected = conv.id === activeConversation?.id;
                const linkedProj = conv.projectId
                  ? projects.find((p) => p.id === conv.projectId)
                  : null;
                const isEditing = renamingId === conv.id;

                return (
                  <div
                    key={conv.id}
                    className={`rounded-xl border px-3 py-2.5 transition-colors ${
                      isSelected
                        ? 'border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-border-default)]'
                    }`}
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleCommitRename();
                            if (e.key === 'Escape') setRenamingId(null);
                          }}
                          aria-label="Rename conversation"
                          className="flex-1 min-w-0 min-h-[34px] rounded-lg border border-[var(--cf-border-focus)] bg-[var(--cf-bg-elevated)] px-2.5 py-1 text-xs text-[var(--cf-text-primary)] focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={handleCommitRename}
                          aria-label="Save conversation name"
                          className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 rounded-md text-[var(--cf-success-text)] hover:bg-[var(--cf-success-soft)] cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          aria-label="Cancel rename"
                          className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 rounded-md text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectConversation(conv.id);
                            setSidebarOpenMobile(false);
                          }}
                          className="flex-1 min-w-0 text-start cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                            {conv.title}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--cf-text-muted)]">
                            <span className="truncate">
                              {linkedProj ? linkedProj.title : 'General AI'}
                            </span>
                            <span className="text-[var(--cf-border-strong)]">·</span>
                            <span className="font-mono tabular-nums shrink-0">
                              {conv.messages.length} msg
                            </span>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartRename(conv)}
                            aria-label={`Rename ${conv.title}`}
                            title="Rename conversation"
                            className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 rounded-md text-[var(--cf-text-muted)] hover:text-[var(--cf-accent-text)] hover:bg-[var(--cf-bg-surface)] transition-colors cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(conv.id)}
                            aria-label={`Delete ${conv.title}`}
                            title="Delete conversation"
                            className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 rounded-md text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)] transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredConversations.length === 0 && (
                <p className="py-6 text-center text-xs text-[var(--cf-text-muted)]">
                  No matching conversations.
                </p>
              )}
            </div>
          </aside>

          {/* Right Column (8 Cols): Active Conversation Workspace */}
          <section
            className={`lg:col-span-8 ${STUDIO_TOKENS.surfacePrimary} flex flex-col overflow-hidden min-w-0`}
          >
            {/* Top Context + Model Strip */}
            <div className="p-4 bg-[var(--cf-bg-surface)] border-b border-[var(--cf-border-subtle)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Bot className="h-4 w-4 text-[var(--cf-accent-text)] shrink-0" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-[var(--cf-text-primary)] truncate">
                    {activeConversation?.title || 'New Conversation'}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="assistant-model-select" className="sr-only">
                    Select Gemini model
                  </label>
                  <select
                    id="assistant-model-select"
                    value={preferredModel}
                    onChange={(e) =>
                      onChangePreferredModel(e.target.value as AiModelId)
                    }
                    className="min-h-[36px] rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2.5 py-1 text-[11px] font-mono text-[var(--cf-text-primary)] focus:border-[var(--cf-border-focus)] focus:outline-none"
                  >
                    <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
                    <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite</option>
                  </select>
                </div>
              </div>

              <AiContextSelector
                projects={projects}
                selectedProjectId={contextProjectId}
                onChangeProjectId={(pid) => {
                  setContextProjectId(pid);
                  if (activeConversation) {
                    onUpdateConversationMessages(
                      activeConversation.id,
                      (prev) => prev,
                      pid
                    );
                  }
                }}
                scope={contextScope}
                onChangeScope={setContextScope}
                ideas={ideas}
                plannerItems={plannerItems}
                mediaAssets={mediaAssets}
              />
            </div>

            {/* Messages Stream or Clean Empty State */}
            <div className="p-4 sm:p-5 space-y-4 min-h-[340px] max-h-[520px] overflow-y-auto">
              {!activeConversation || activeConversation.messages.length === 0 ? (
                <div className="py-8 text-center space-y-4">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] text-[var(--cf-accent-text)]">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1 max-w-md mx-auto">
                    <h3 className="font-editorial text-lg font-medium text-[var(--cf-text-primary)]">
                      Start a project-aware conversation
                    </h3>
                    <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                      Ask for hooks, full scripts, storyboard breakdowns, editorial
                      reviews, or repurposing ideas. Only the project you select above
                      is shared as context.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-2xl mx-auto pt-2 text-start">
                    {starterPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendPrompt(prompt)}
                        className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-accent-border)] hover:bg-[var(--cf-bg-surface)] p-3 text-start text-xs text-[var(--cf-text-primary)] transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeConversation.messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-3 ${
                        isUser ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                          isUser
                            ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                            : 'bg-[var(--cf-accent-soft)] border-[var(--cf-accent-border)] text-[var(--cf-accent-text)]'
                        }`}
                      >
                        {isUser ? (
                          <User className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Bot className="h-4 w-4" aria-hidden="true" />
                        )}
                      </div>

                      <div
                        className={`max-w-[88%] rounded-2xl p-4 space-y-3 border min-w-0 ${
                          isUser
                            ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-text-primary)]'
                            : 'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] text-[var(--cf-text-primary)]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[var(--cf-text-muted)]">
                          <span className="font-semibold text-[var(--cf-text-secondary)]">
                            {isUser
                              ? 'You'
                              : `CreatorFlow AI${
                                  msg.modelUsed ? ` · ${msg.modelUsed}` : ''
                                }`}
                          </span>
                          <div className="flex items-center gap-2 font-mono tabular-nums">
                            {showUsageBadges && !isUser && msg.usage && (
                              <span>
                                {msg.usage.source === 'provider' &&
                                msg.usage.totalTokens !== null
                                  ? `${msg.usage.totalTokens} tok`
                                  : `~${
                                      msg.usage.estimatedPromptTokens +
                                      msg.usage.estimatedOutputTokens
                                    } est. tok`}
                              </span>
                            )}
                            <span>{msg.timestamp}</span>
                          </div>
                        </div>

                        {/* Error State inside Assistant Bubble */}
                        {msg.error ? (
                          <div
                            role="alert"
                            className="rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3 space-y-2 text-xs"
                          >
                            <div className="flex items-center gap-2 font-semibold text-[var(--cf-danger-text)]">
                              <AlertTriangle className="h-3.5 w-3.5 text-[var(--cf-danger)] shrink-0" />
                              <span>{msg.error.code}</span>
                            </div>
                            <p className="text-[var(--cf-danger-text)] leading-relaxed">
                              {msg.error.message}
                            </p>
                            {msg.error.retryable && (
                              <button
                                type="button"
                                onClick={() => {
                                  const prompt = findPrecedingUserPrompt(msg.id);
                                  if (prompt) sendPrompt(prompt, msg.id);
                                }}
                                className="inline-flex items-center gap-1.5 min-h-[34px] rounded-lg border border-[var(--cf-danger-border)] bg-[var(--cf-bg-elevated)] hover:opacity-90 px-3 py-1 text-[11px] font-medium text-[var(--cf-danger-text)] cursor-pointer"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>Retry</span>
                              </button>
                            )}
                          </div>
                        ) : msg.isStreaming && !msg.content ? (
                          <div className="flex items-center gap-2 text-xs text-[var(--cf-accent-text)]">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Streaming response from Gemini...</span>
                          </div>
                        ) : isUser ? (
                          <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                            {msg.content}
                          </p>
                        ) : (
                          <MarkdownRenderer content={msg.content} />
                        )}

                        {/* Assistant Message Actions: Copy + Workspace Transfers */}
                        {!isUser && !msg.error && !msg.isStreaming && msg.content && (
                          <div className="pt-2.5 border-t border-[var(--cf-border-subtle)] space-y-2.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleCopyMessage(msg.id, msg.content)}
                                className="inline-flex items-center gap-1 min-h-[34px] rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-inset)] px-2.5 py-1 text-[11px] font-medium text-[var(--cf-text-primary)] transition-colors cursor-pointer"
                              >
                                {copiedMsgId === msg.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-[var(--cf-success-text)]" />
                                    <span className="text-[var(--cf-success-text)]">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleTransferMessage(
                                    msg.transferableText || msg.content,
                                    'script-hook'
                                  )
                                }
                                className="min-h-[34px] rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cf-primary-foreground)] transition-colors cursor-pointer"
                              >
                                Send to Script Hook
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleTransferMessage(
                                    msg.transferableText || msg.content,
                                    'script-body'
                                  )
                                }
                                className="min-h-[34px] rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-inset)] px-2.5 py-1 text-[11px] font-medium text-[var(--cf-accent-text)] transition-colors cursor-pointer"
                              >
                                Append to Script
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleTransferMessage(
                                    msg.transferableText || msg.content,
                                    'idea-lab'
                                  )
                                }
                                className="min-h-[34px] rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-inset)] px-2.5 py-1 text-[11px] font-medium text-[var(--cf-text-secondary)] transition-colors cursor-pointer"
                              >
                                Save to Idea Lab
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleTransferMessage(
                                    msg.transferableText || msg.content,
                                    'publish-caption'
                                  )
                                }
                                className="min-h-[34px] rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-inset)] px-2.5 py-1 text-[11px] font-medium text-[var(--cf-text-secondary)] transition-colors cursor-pointer"
                              >
                                Use as Caption
                              </button>
                            </div>

                            {/* Contextual Follow-up Suggestions */}
                            {msg.followUpSuggestions &&
                              msg.followUpSuggestions.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[10px] uppercase tracking-wider text-[var(--cf-text-muted)] me-1">
                                    Next:
                                  </span>
                                  {msg.followUpSuggestions.map((sug) => (
                                    <button
                                      key={sug}
                                      type="button"
                                      onClick={() => sendPrompt(sug)}
                                      className="min-h-[34px] rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-accent-border)] px-2.5 py-1 text-[11px] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
                                    >
                                      {sug}
                                    </button>
                                  ))}
                                </div>
                              )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Prompt Input Composer */}
            <form
              onSubmit={handleFormSubmit}
              className="p-4 bg-[var(--cf-bg-surface)] border-t border-[var(--cf-border-subtle)] space-y-2.5"
            >
              <div className="flex items-end gap-2.5">
                <label htmlFor="assistant-prompt-input" className="sr-only">
                  Ask CreatorFlow AI
                </label>
                <textarea
                  id="assistant-prompt-input"
                  rows={2}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isStreaming}
                  placeholder={
                    contextProject
                      ? `Ask about "${contextProject.title}" (Enter to send, Shift+Enter for newline)...`
                      : 'Ask CreatorFlow AI anything about your content strategy, scripts, or production...'
                  }
                  className={`${STUDIO_TOKENS.inputField} resize-none`}
                />
                {isStreaming ? (
                  <button
                    type="button"
                    onClick={handleStopGeneration}
                    className={`${STUDIO_TOKENS.btnSecondary} shrink-0 h-10`}
                  >
                    <Square className="h-3.5 w-3.5 text-[var(--cf-danger)]" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!inputText.trim()}
                    className={`${STUDIO_TOKENS.btnPrimary} shrink-0 h-10 disabled:opacity-50`}
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Send</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cf-text-muted)]">
                <span>
                  Switch to <strong className="text-[var(--cf-text-primary)]">AI Toolkit (20)</strong> for
                  structured hooks, scripts, scenes, captions, and calendar packs.
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('toolkit')}
                  className="inline-flex items-center gap-1 text-[var(--cf-accent-text)] hover:underline cursor-pointer"
                >
                  <span>Open 20 Creator AI Tools</span>
                  <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Safe Delete Conversation Confirmation Modal */}
      <ModalDialog
        isOpen={Boolean(conversationToDelete)}
        size="sm"
        title="Delete Conversation"
        subtitle="This removes the conversation thread from your workspace history. Your projects, scripts, ideas, and media assets will not be affected."
        onClose={() => setDeleteConfirmId(null)}
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteConfirmId(null)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (conversationToDelete) {
                  onDeleteConversation(conversationToDelete.id);
                }
                setDeleteConfirmId(null);
              }}
              className={STUDIO_TOKENS.btnDanger}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Conversation</span>
            </button>
          </div>
        }
      >
        {conversationToDelete && (
          <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 text-xs text-[var(--cf-text-secondary)] space-y-1">
            <div className="font-semibold text-[var(--cf-text-primary)]">
              {conversationToDelete.title}
            </div>
            <div className="text-[var(--cf-text-muted)]">
              {conversationToDelete.messages.length} message
              {conversationToDelete.messages.length === 1 ? '' : 's'}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
