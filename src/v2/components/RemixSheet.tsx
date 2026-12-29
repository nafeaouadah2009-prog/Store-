import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Clock,
  Flame,
  Loader2,
  Wand2,
  X,
} from 'lucide-react';
import { useBackLayer } from '../../lib/androidBackHandler';
import { getV2Copy } from '../i18n';
import { generateRemixIdeas } from '../services/sparkAiService';
import type { SparkIdea, V2CreatorProfile } from '../types';

interface RemixSheetProps {
  isOpen: boolean;
  onClose: () => void;
  profile: V2CreatorProfile;
  onSaveAndBuild: (idea: SparkIdea) => void;
  onAddToDeck: (idea: SparkIdea) => void;
  onEngineModeDetected?: (mode: 'ai' | 'fallback') => void;
}

export const RemixSheet: React.FC<RemixSheetProps> = ({
  isOpen,
  onClose,
  profile,
  onSaveAndBuild,
  onAddToDeck,
  onEngineModeDetected,
}) => {
  const copy = getV2Copy(profile.language);
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SparkIdea[]>([]);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  useBackLayer(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const quickTopics = copy.remix.quickTopicsByNiche(profile.niche);

  const runRemix = async (rawTopic: string) => {
    const clean = rawTopic.trim();
    if (!clean || loading) return;
    setTopic(clean);
    setLoading(true);
    setAddedIds({});
    try {
      const res = await generateRemixIdeas(clean, profile);
      setResults(res.ideas);
      onEngineModeDetected?.(res.mode);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir={copy.dir}
      role="dialog"
      aria-modal="true"
      aria-label={copy.remix.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[rgba(5,6,10,0.74)] backdrop-blur-sm"
    >
      <div className="w-full max-w-xl bg-[#161821] border-t sm:border border-[rgba(255,255,255,0.08)] rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="pt-3 pb-1 flex justify-center sm:hidden" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[rgba(255,255,255,0.18)]" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 pb-3.5 border-b border-[rgba(255,255,255,0.07)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Wand2 className="h-4 w-4 text-[#FF5A36] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <h2 className="text-base font-bold text-[#F5F6FA]">
                {copy.remix.title}
              </h2>
            </div>
            <p className="text-xs text-[#8E92A4] mt-1">
              {copy.remix.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.remix.close}
            className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 cf-safe-bottom">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runRemix(topic);
            }}
            className="space-y-3"
          >
            <label className="block text-xs font-semibold text-[#8E92A4]">
              {copy.remix.inputLabel}
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={copy.remix.inputPlaceholder}
              className="w-full min-h-[48px] rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] px-4 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
            />

            {/* Quick Niche Chips */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-[#8E92A4]">
                {copy.remix.quickPromptsLabel}
              </p>
              <div className="flex flex-wrap gap-2">
                {quickTopics.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={loading}
                    onClick={() => void runRemix(chip)}
                    className="min-h-[40px] px-3.5 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] text-xs font-medium text-[#C6C9D8] hover:border-[#FF5A36] hover:text-[#F5F6FA] transition-colors cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !topic.trim()}
              className="w-full min-h-[48px] rounded-2xl cf-coral-cta text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:shadow-none cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{copy.remix.generatingBtn}</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>{copy.remix.generateBtn}</span>
                </>
              )}
            </button>
          </form>

          {/* 3 Generated Angles */}
          {results.length > 0 && (
            <div className="space-y-3 pt-1">
              {results.map((item) => {
                const isAdded = Boolean(addedIds[item.id]);
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs text-[#8E92A4]">
                      <span className="font-semibold text-[#FF8367]">
                        {copy.formats[item.format]}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                        <span>{copy.spark.secondsSuffix(item.estimatedSeconds)}</span>
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-sm sm:text-base font-bold text-[#F5F6FA] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#C6C9D8] leading-relaxed">
                        {item.hookPreview}
                      </p>
                      {item.angle && (
                        <p className="text-xs text-[#8E92A4]">{item.angle}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSaveAndBuild(item);
                          onClose();
                        }}
                        className="flex-1 min-h-[44px] px-3.5 rounded-2xl cf-coral-cta text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Flame className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        <span>{copy.remix.saveAndBuild}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isAdded}
                        onClick={() => {
                          onAddToDeck(item);
                          setAddedIds((prev) => ({ ...prev, [item.id]: true }));
                        }}
                        className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          isAdded
                            ? 'bg-[rgba(34,197,94,0.14)] border-[rgba(34,197,94,0.34)] text-[#4ADE80]'
                            : 'bg-[#161821] border-[rgba(255,255,255,0.09)] text-[#F5F6FA] hover:border-[#FF5A36]'
                        }`}
                      >
                        {isAdded ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <BookmarkPlus className="h-3.5 w-3.5 text-[#FF5A36]" strokeWidth={1.75} aria-hidden="true" />
                        )}
                        <span>{isAdded ? copy.remix.addedMark : copy.remix.addToDeck}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
