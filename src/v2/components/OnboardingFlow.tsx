import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Globe, Sparkles } from 'lucide-react';
import { getNicheLabel, getV2Copy } from '../i18n';
import {
  V2_NICHE_PRESETS,
  V2_PLATFORM_OPTIONS,
  V2_TONE_OPTIONS,
  type V2CreatorProfile,
  type V2Language,
  type V2Platform,
  type V2Tone,
} from '../types';

interface OnboardingFlowProps {
  initialProfile: V2CreatorProfile;
  onChangeLanguageLive: (lang: V2Language) => void;
  onComplete: (next: Partial<V2CreatorProfile>) => void;
  onSkip: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialProfile,
  onChangeLanguageLive,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [language, setLanguage] = useState<V2Language>(initialProfile.language);
  const [niche, setNiche] = useState<string>(initialProfile.niche || 'Tech');
  const [customNiche, setCustomNiche] = useState<string>(
    (V2_NICHE_PRESETS as readonly string[]).includes(initialProfile.niche)
      ? ''
      : initialProfile.niche
  );
  const [platform, setPlatform] = useState<V2Platform>(initialProfile.platform);
  const [tone, setTone] = useState<V2Tone>(initialProfile.tone);

  const copy = getV2Copy(language);
  const effectiveNiche = customNiche.trim() || niche;

  const handleLanguagePick = (nextLang: V2Language) => {
    setLanguage(nextLang);
    onChangeLanguageLive(nextLang);
  };

  const handleSelectChipNiche = (preset: string) => {
    setNiche(preset);
    setCustomNiche('');
  };

  const handleFinish = () => {
    onComplete({
      onboardingCompleted: true,
      language,
      niche: effectiveNiche || 'Tech',
      platform,
      tone,
    });
  };

  return (
    <div
      dir={copy.dir}
      className="min-h-screen bg-[#0D0E12] text-[#F5F6FA] flex flex-col justify-between cf-safe-top cf-safe-bottom px-5 sm:px-8"
    >
      <div className="w-full max-w-xl mx-auto flex-1 flex flex-col justify-between py-3">
        {/* Top bar: Progress indicator & Skip */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] text-[#FF5A36]">
              <Sparkles className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-xs font-medium text-[#8E92A4] tabular-nums">
              {copy.onboarding.stepOf(step, 2)}
            </span>
          </div>

          <button
            type="button"
            onClick={onSkip}
            className="min-h-[44px] px-4 rounded-2xl text-sm font-medium text-[#8E92A4] hover:text-[#F5F6FA] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copy.onboarding.skip}
          </button>
        </header>

        {/* Minimal 2-Step Progress Line */}
        <div className="mt-4 mb-6 grid grid-cols-2 gap-2" aria-hidden="true">
          <div className="h-1.5 rounded-full bg-[#FF5A36]" />
          <div
            className={`h-1.5 rounded-full transition-colors duration-200 ${
              step === 2 ? 'bg-[#FF5A36]' : 'bg-[#161821]'
            }`}
          />
        </div>

        {/* Step Body */}
        <main className="flex-1 flex flex-col justify-center py-2 space-y-7">
          {step === 1 ? (
            <>
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F6FA]">
                  {copy.onboarding.step1Title}
                </h1>
                <p className="text-sm sm:text-base text-[#8E92A4] leading-relaxed">
                  {copy.onboarding.step1Subtitle}
                </p>
              </div>

              {/* Language Selection */}
              <section className="space-y-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#8E92A4]">
                  <Globe className="h-4 w-4 text-[#FF5A36]" strokeWidth={1.75} aria-hidden="true" />
                  <span>{copy.onboarding.languageLabel}</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { id: 'ar', label: 'العربية' },
                      { id: 'en', label: 'English' },
                    ] as const
                  ).map((item) => {
                    const active = language === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleLanguagePick(item.id)}
                        className={`min-h-[48px] rounded-2xl border px-4 text-sm font-semibold transition-all cursor-pointer flex items-center justify-between ${
                          active
                            ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                            : 'bg-[#161821] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                        }`}
                      >
                        <span>{item.label}</span>
                        {active && (
                          <Check className="h-4 w-4 text-[#FF5A36]" strokeWidth={2} aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Content Niche Chips + Custom Input */}
              <section className="space-y-3">
                <label className="block text-xs font-semibold text-[#8E92A4]">
                  {copy.onboarding.nicheLabel}
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {V2_NICHE_PRESETS.map((preset) => {
                    const active = !customNiche.trim() && niche === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleSelectChipNiche(preset)}
                        className={`min-h-[44px] px-4 rounded-2xl border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                            : 'bg-[#161821] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                        }`}
                      >
                        {getNicheLabel(preset, language)}
                      </button>
                    );
                  })}
                </div>

                <input
                  type="text"
                  value={customNiche}
                  onChange={(e) => setCustomNiche(e.target.value)}
                  placeholder={copy.onboarding.customNichePlaceholder}
                  className="w-full min-h-[46px] rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] px-4 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
                />
              </section>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F6FA]">
                  {copy.onboarding.step2Title}
                </h1>
                <p className="text-sm sm:text-base text-[#8E92A4] leading-relaxed">
                  {copy.onboarding.step2Subtitle}
                </p>
              </div>

              {/* Primary Platform */}
              <section className="space-y-3">
                <label className="block text-xs font-semibold text-[#8E92A4]">
                  {copy.onboarding.platformLabel}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {V2_PLATFORM_OPTIONS.map((item) => {
                    const active = platform === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setPlatform(item)}
                        className={`min-h-[48px] rounded-2xl border px-4 text-sm font-semibold transition-all cursor-pointer flex items-center justify-between ${
                          active
                            ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                            : 'bg-[#161821] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                        }`}
                      >
                        <span className="truncate">{copy.platforms[item]}</span>
                        {active && (
                          <Check className="h-4 w-4 text-[#FF5A36] shrink-0" strokeWidth={2} aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Preferred Tone */}
              <section className="space-y-3">
                <label className="block text-xs font-semibold text-[#8E92A4]">
                  {copy.onboarding.toneLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {V2_TONE_OPTIONS.map((item) => {
                    const active = tone === item;
                    const toneCopy = copy.tones[item];
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setTone(item)}
                        className={`min-h-[58px] rounded-2xl border px-4 py-3 text-start transition-all cursor-pointer flex items-center justify-between gap-3 ${
                          active
                            ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                            : 'bg-[#161821] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#F5F6FA]">
                            {toneCopy.label}
                          </div>
                          <div className="text-xs text-[#8E92A4] truncate mt-0.5">
                            {toneCopy.hint}
                          </div>
                        </div>
                        {active && (
                          <Check className="h-4 w-4 text-[#FF5A36] shrink-0" strokeWidth={2} aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </main>

        {/* Bottom Primary Controls */}
        <footer className="pt-6 pb-2 flex items-center gap-3">
          {step === 2 && (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="min-h-[48px] px-5 rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] text-sm font-semibold text-[#F5F6FA] hover:bg-[#1B1E29] transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shrink-0"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
              <span>{copy.onboarding.back}</span>
            </button>
          )}

          <button
            type="button"
            onClick={step === 1 ? () => setStep(2) : handleFinish}
            className="flex-1 min-h-[48px] px-6 rounded-2xl cf-coral-cta text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <span>
              {step === 1 ? copy.onboarding.continueBtn : copy.onboarding.finishBtn}
            </span>
            {step === 1 ? (
              <ArrowRight className="h-4 w-4 rtl:rotate-180" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </footer>
      </div>
    </div>
  );
};
