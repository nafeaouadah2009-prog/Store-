import React, { useState } from 'react';
import { Flame, Plus, Sparkles, X, Zap } from 'lucide-react';
import { useBackLayer } from '../../lib/androidBackHandler';
import { AiAssistButton } from '../components/AiCopilotSheet';
import { getNicheLabel, getV2Copy } from '../i18n';
import type { V2CreatorProfile } from '../types';

interface SparkScreenProps {
  profile: V2CreatorProfile;
  onOpenCopilot: () => void;
  onQuickCaptureIdea: (payload: { title: string; hook: string }) => void;
}

export const SparkScreen: React.FC<SparkScreenProps> = ({
  profile,
  onOpenCopilot,
  onQuickCaptureIdea,
}) => {
  const copy = getV2Copy(profile.language);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [hook, setHook] = useState('');

  useBackLayer(captureOpen, () => setCaptureOpen(false));

  const contextMeta = [
    getNicheLabel(profile.niche, profile.language),
    copy.platforms[profile.platform],
    copy.tones[profile.tone].label,
  ].join(' · ');

  const handleSubmitCapture = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    onQuickCaptureIdea({
      title: cleanTitle,
      hook: hook.trim(),
    });
    setTitle('');
    setHook('');
    setCaptureOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Clean Single-Row Hero Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] text-[#FF5A36] shrink-0">
            <Zap className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold text-[#F5F6FA] tracking-tight truncate">
              {copy.brand}
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8E92A4]">
              <Flame className="h-3.5 w-3.5 text-[#FF5A36]" strokeWidth={1.9} aria-hidden="true" />
              <span className="tabular-nums">
                {copy.spark.streakLabel(profile.dailyStreak)}
              </span>
            </div>
          </div>
        </div>

        <AiAssistButton language={profile.language} onClick={onOpenCopilot} />
      </header>

      {/* Single Visual Focus: Spark Hero Card */}
      <section className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-6 sm:p-8 space-y-6">
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#FF8367]">
            {copy.spark.heroEyebrow}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5F6FA] leading-tight">
            {copy.spark.heroTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#8E92A4] leading-relaxed">
            {copy.spark.heroBody}
          </p>
        </div>

        {/* Unboxed Active Context Metadata */}
        <div className="text-xs font-medium text-[#8E92A4] border-t border-[rgba(255,255,255,0.07)] pt-4">
          {contextMeta}
        </div>

        {/* Primary Focal Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onOpenCopilot}
            className="flex-1 min-h-[48px] px-5 rounded-2xl cf-coral-cta text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{copy.spark.primaryCta}</span>
          </button>

          <button
            type="button"
            onClick={() => setCaptureOpen(true)}
            className="min-h-[48px] px-5 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.09)] text-sm font-semibold text-[#F5F6FA] hover:border-[rgba(255,255,255,0.2)] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4 text-[#FF5A36] shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{copy.spark.quickCaptureCta}</span>
          </button>
        </div>
      </section>

      {/* Quiet Phase 2 Roadmap Note */}
      <p className="px-2 text-xs text-[#8E92A4] leading-relaxed">
        {copy.spark.deckNotice}
      </p>

      {/* Quick Capture Bottom Sheet */}
      {captureOpen && (
        <div
          dir={copy.dir}
          role="dialog"
          aria-modal="true"
          aria-label={copy.spark.captureTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setCaptureOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[rgba(5,6,10,0.72)] backdrop-blur-sm"
        >
          <div className="w-full max-w-lg bg-[#161821] border-t sm:border border-[rgba(255,255,255,0.08)] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 cf-safe-bottom space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#F5F6FA]">
                {copy.spark.captureTitle}
              </h2>
              <button
                type="button"
                onClick={() => setCaptureOpen(false)}
                aria-label={copy.spark.captureCancel}
                className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmitCapture} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#8E92A4]">
                  {copy.spark.captureTitleLabel}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={copy.spark.captureTitlePlaceholder}
                  className="w-full min-h-[46px] rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] px-4 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#8E92A4]">
                  {copy.spark.captureHookLabel}
                </label>
                <textarea
                  rows={3}
                  value={hook}
                  onChange={(e) => setHook(e.target.value)}
                  placeholder={copy.spark.captureHookPlaceholder}
                  className="w-full rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] p-4 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setCaptureOpen(false)}
                  className="min-h-[46px] px-5 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] text-sm font-semibold text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer"
                >
                  {copy.spark.captureCancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] px-5 rounded-2xl cf-coral-cta text-sm font-semibold cursor-pointer"
                >
                  {copy.spark.captureSave}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
