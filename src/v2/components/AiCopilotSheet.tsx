import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Loader2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { sendAiChat, AiClientError } from '../../services/aiClientService';
import type { AiModelId } from '../../types/ai';
import type { ContentLanguage, ContentPlatform } from '../../types/creatorflow';
import { useBackLayer } from '../../lib/androidBackHandler';
import { getNicheLabel, getV2Copy } from '../i18n';
import type { V2CopilotContext, V2Platform } from '../types';

interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  saved?: boolean;
}

interface AiAssistButtonProps {
  language: 'ar' | 'en';
  onClick: () => void;
  className?: string;
}

export const AiAssistButton: React.FC<AiAssistButtonProps> = ({
  language,
  onClick,
  className = '',
}) => {
  const copy = getV2Copy(language);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[44px] px-3.5 rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.09)] text-[#F5F6FA] hover:border-[#FF5A36] transition-colors cursor-pointer inline-flex items-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0 ${className}`}
    >
      <Sparkles className="h-4 w-4 text-[#FF5A36] shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{copy.copilot.triggerLabel}</span>
    </button>
  );
};

interface AiCopilotSheetProps {
  isOpen: boolean;
  onClose: () => void;
  context: V2CopilotContext;
  model: AiModelId;
  onSaveResponseAsIdea?: (content: string, promptUsed: string) => void;
}

function mapV2PlatformToLegacy(p: V2Platform): ContentPlatform {
  switch (p) {
    case 'Reels':
      return 'Instagram';
    case 'TikTok':
      return 'TikTok';
    case 'YouTube Shorts':
      return 'YouTube';
    default:
      return 'YouTube';
  }
}

export const AiCopilotSheet: React.FC<AiCopilotSheetProps> = ({
  isOpen,
  onClose,
  context,
  model,
  onSaveResponseAsIdea,
}) => {
  const copy = getV2Copy(context.language);
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  // Android hardware Back dismisses sheet cleanly
  useBackLayer(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, loading]);

  if (!isOpen) return null;

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    setLastPrompt(trimmed);
    const userMsg: CopilotMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const langLabel: ContentLanguage = context.language === 'ar' ? 'Arabic' : 'English';
    const activeHookText =
      context.activeIdea?.selectedHook?.trim() || context.activeIdea?.hookPreview?.trim() || '';
    const activeShotsText =
      context.activeIdea?.shots && context.activeIdea.shots.length > 0
        ? context.activeIdea.shots.map((s) => s.text).filter(Boolean).join('; ')
        : '';

    const ideaSnippet = context.activeIdea
      ? [
          `Active idea: "${context.activeIdea.title}"`,
          `Hook: "${activeHookText || 'none'}"`,
          `Angle: "${context.activeIdea.angle || 'none'}"`,
          context.activeIdea.scriptBody?.trim()
            ? `Script Body: "${context.activeIdea.scriptBody.trim().slice(0, 600)}"`
            : '',
          context.activeIdea.scriptCta?.trim()
            ? `CTA: "${context.activeIdea.scriptCta.trim()}"`
            : '',
          activeShotsText ? `Filming Shots: "${activeShotsText.slice(0, 350)}"` : '',
          `Format: ${context.activeIdea.format}, Status: ${context.activeIdea.status}`,
        ]
          .filter(Boolean)
          .join(' | ')
      : '';

    const contextHeader = [
      `Creator Niche: ${context.niche}`,
      `Primary Platform: ${context.platform}`,
      `Preferred Tone: ${context.tone}`,
      `Language: ${langLabel}`,
      `Current Screen: ${context.screen}`,
      ideaSnippet,
    ]
      .filter(Boolean)
      .join(' | ');

    try {
      const response = await sendAiChat(
        {
          model,
          language: langLabel,
          tone: context.tone,
          projectContext: {
            projectId: context.activeIdea?.id || 'v2-spark',
            title: context.activeIdea?.title || `${context.niche} Creator Flow`,
            description: contextHeader,
            projectType: 'Short Video',
            contentFormat: context.platform,
            primaryPlatform: mapV2PlatformToLegacy(context.platform),
            language: langLabel,
            tone: context.tone,
            status: 'In Progress',
            workflowStage: context.screen === 'builder' ? 'Script' : 'Idea',
            ideas: context.activeIdea
              ? [
                  {
                    title: context.activeIdea.title,
                    topic: context.niche,
                    hook: activeHookText,
                  },
                ]
              : undefined,
          },
          messages: nextHistory.map((m) => ({
            role: m.role,
            content:
              m.id === userMsg.id && nextHistory.length === 1
                ? `[Context: ${contextHeader}]\n\n${m.content}`
                : m.content,
          })),
        },
        controller.signal
      );

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: response.content,
        },
      ]);
    } catch (err) {
      if (err instanceof AiClientError && err.code === 'AI_CANCELLED') {
        return;
      }
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : copy.copilot.errorFallback
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveReply = (msgId: string, content: string) => {
    if (!onSaveResponseAsIdea) return;
    onSaveResponseAsIdea(content, lastPrompt);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, saved: true } : m))
    );
  };

  const activeContextLine = [
    getNicheLabel(context.niche, context.language),
    copy.platforms[context.platform],
    copy.tones[context.tone].label,
  ].join(' · ');

  return (
    <div
      dir={copy.dir}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[rgba(5,6,10,0.72)] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={copy.copilot.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[#161821] border-t sm:border border-[rgba(255,255,255,0.08)] rounded-t-3xl sm:rounded-3xl max-h-[86vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Grab handle on mobile */}
        <div className="pt-3 pb-1 flex justify-center sm:hidden" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[rgba(255,255,255,0.18)]" />
        </div>

        {/* Sheet Header */}
        <div className="px-5 pt-3 pb-3.5 border-b border-[rgba(255,255,255,0.07)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#FF5A36] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <h2 className="text-base font-bold text-[#F5F6FA] truncate">
                {copy.copilot.title}
              </h2>
            </div>
            <p className="text-xs text-[#8E92A4] mt-1 truncate">
              {activeContextLine}
            </p>
            {context.activeIdea && (
              <p className="text-xs text-[#FF8367] mt-0.5 truncate">
                {context.activeIdea.title}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.copilot.close}
            className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[#8E92A4] hover:text-[#F5F6FA] hover:bg-[#1B1E29] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Conversation Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-3 py-2">
              <p className="text-sm text-[#8E92A4]">
                {copy.copilot.emptyPrompt}
              </p>
              <div className="flex flex-col gap-2">
                {copy.copilot.quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => void sendPrompt(prompt)}
                    className="min-h-[46px] w-full text-start px-4 py-3 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] text-sm text-[#F5F6FA] hover:border-[#FF5A36] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[rgba(255,90,54,0.14)] border border-[rgba(255,90,54,0.28)] text-[#F5F6FA] ms-8'
                      : 'bg-[#101219] border border-[rgba(255,255,255,0.07)] text-[#F5F6FA] me-4'
                  }`}
                >
                  <div>{msg.content}</div>
                  {msg.role === 'assistant' && onSaveResponseAsIdea && (
                    <div className="mt-3 pt-2.5 border-t border-[rgba(255,255,255,0.07)] flex justify-end">
                      <button
                        type="button"
                        disabled={msg.saved}
                        onClick={() => handleSaveReply(msg.id, msg.content)}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          msg.saved
                            ? 'text-[#4ADE80]'
                            : 'text-[#FF8367] hover:bg-[rgba(255,90,54,0.12)]'
                        }`}
                      >
                        {msg.saved ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <BookmarkPlus className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        )}
                        <span>
                          {msg.saved ? copy.copilot.savedFromAi : copy.copilot.saveAsIdea}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="inline-flex items-center gap-2 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] px-4 py-3 text-xs text-[#8E92A4]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#FF5A36]" aria-hidden="true" />
                  <span>{copy.copilot.thinking}</span>
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl border border-[rgba(239,68,68,0.34)] bg-[rgba(239,68,68,0.12)] px-4 py-3 text-xs text-[#FCA5A5] flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendPrompt(input);
          }}
          className="px-4 pt-3 border-t border-[rgba(255,255,255,0.07)] bg-[#161821] cf-safe-bottom flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={copy.copilot.inputPlaceholder}
            className="flex-1 min-h-[46px] rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] px-4 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label={copy.copilot.send}
            className="min-h-[46px] min-w-[46px] px-4 rounded-2xl cf-coral-cta flex items-center justify-center transition-all active:scale-[0.97] disabled:opacity-45 disabled:shadow-none cursor-pointer shrink-0"
          >
            <Send className="h-4 w-4 rtl:rotate-180" strokeWidth={2} aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
};
