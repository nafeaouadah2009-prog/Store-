import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Globe,
  Layers,
  LogIn,
  Moon,
  Sparkles,
  Sun,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import type { ContentPlatform, InterfaceLanguage } from '../../types/creatorflow';
import { useI18n } from '../../i18n';
import { useBackLayer } from '../../lib/androidBackHandler';
import {
  CREATIVE_ACCENT_TOKENS,
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';
import { CreativePrismStage3D } from '../visuals/CreativePrismStage3D';

export interface OnboardingResult {
  creatorName: string;
  primaryPlatform: ContentPlatform;
  mode: 'fresh' | 'sample';
}

export interface WelcomeOnboardingViewProps {
  initialName?: string;
  initialPlatform?: ContentPlatform;
  effectiveTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  onChangeLocale: (next: InterfaceLanguage) => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onCompleteOnboarding: (result: OnboardingResult) => void;
}

const PLATFORM_OPTIONS: ContentPlatform[] = [
  'YouTube',
  'Instagram',
  'TikTok',
  'X / Twitter',
  'LinkedIn',
  'Newsletter',
  'Podcast',
];

export const WelcomeOnboardingView: React.FC<WelcomeOnboardingViewProps> = ({
  initialName = '',
  initialPlatform = 'YouTube',
  effectiveTheme,
  onToggleTheme,
  onChangeLocale,
  onOpenAuth,
  onCompleteOnboarding,
}) => {
  const { locale, isRtl, dict } = useI18n();
  const [step, setStep] = useState<'welcome' | 'setup'>('welcome');
  const [creatorName, setCreatorName] = useState(() => {
    const clean = initialName.trim();
    if (!clean || clean === 'مبدع جديد' || clean === 'Elena Vance') return '';
    return clean;
  });
  const [primaryPlatform, setPrimaryPlatform] = useState<ContentPlatform>(initialPlatform);
  const [workspaceMode, setWorkspaceMode] = useState<'fresh' | 'sample'>('fresh');

  useBackLayer(step === 'setup', () => setStep('welcome'));

  const handleFinish = (modeOverride?: 'fresh' | 'sample') => {
    const fallbackName = isRtl ? 'صانع محتوى' : 'Creator';
    onCompleteOnboarding({
      creatorName: creatorName.trim() || fallbackName,
      primaryPlatform,
      mode: modeOverride ?? workspaceMode,
    });
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      data-cf-ui="true"
      className={`min-h-screen flex flex-col bg-[var(--cf-bg-canvas)] text-[var(--cf-text-primary)] ${
        effectiveTheme === 'light' ? 'cf-theme-light' : ''
      }`}
    >
      {/* Clean Top Controls Bar: Brand + Language Switcher + Theme Toggle */}
      <header className="w-full max-w-[1160px] mx-auto px-4 sm:px-8 py-4 sm:py-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--cf-radius-md)] cf-brand-surface text-white shadow-[var(--cf-shadow-xs)]">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 17L12 5l7 12H5Z" />
              <path d="M9.2 13.5h5.6" />
            </svg>
          </div>
          <span className="font-editorial text-lg sm:text-xl font-bold tracking-tight text-[var(--cf-text-primary)] whitespace-nowrap">
            CreatorFlow
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Instant Visible Language Switcher */}
          <div
            role="group"
            aria-label={isRtl ? 'اختر اللغة' : 'Select language'}
            className="inline-flex items-center rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeLocale('ar-SA')}
              aria-pressed={locale === 'ar-SA'}
              className={`inline-flex items-center gap-1.5 rounded-[var(--cf-radius-xs)] px-2.5 py-1.5 min-h-[34px] text-xs font-semibold transition-colors cursor-pointer ${
                locale === 'ar-SA'
                  ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)]'
                  : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              <Globe className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              <span>العربية</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLocale('en-US')}
              aria-pressed={locale === 'en-US'}
              className={`inline-flex items-center rounded-[var(--cf-radius-xs)] px-2.5 py-1.5 min-h-[34px] text-xs font-semibold transition-colors cursor-pointer ${
                locale === 'en-US'
                  ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)]'
                  : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              <span>English</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={effectiveTheme === 'dark' ? dict.common.lightMode : dict.common.darkMode}
            className="inline-flex items-center justify-center rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)] min-h-[42px] min-w-[42px] text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
          >
            {effectiveTheme === 'dark' ? (
              <Sun className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-8 py-6 sm:py-10 flex items-center">
        {step === 'welcome' ? (
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center cf-animate-in">
            {/* Value Proposition & Primary Entry */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <p className="text-xs sm:text-sm font-semibold text-[var(--cf-primary-text)]">
                  {dict.welcome.badge}
                </p>
                <h1 className="cf-text-display text-[var(--cf-text-primary)]">
                  {dict.welcome.headline}
                </h1>
                <p className="text-sm sm:text-base text-[var(--cf-text-secondary)] leading-relaxed max-w-2xl">
                  {dict.welcome.subheadline}
                </p>
              </div>

              {/* Clean 3-Benefit Editorial List */}
              <div className="space-y-3.5 pt-2 border-t border-[var(--cf-border-subtle)]">
                <div className="flex items-start gap-3">
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cf-radius-sm)] border ${CREATIVE_ACCENT_TOKENS.orange.softSurface}`}>
                    <Layers className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                      {dict.welcome.feature1Title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--cf-text-muted)] leading-relaxed">
                      {dict.welcome.feature1Desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cf-radius-sm)] border ${CREATIVE_ACCENT_TOKENS.cyan.softSurface}`}>
                    <Cloud className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                      {dict.welcome.feature2Title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--cf-text-muted)] leading-relaxed">
                      {dict.welcome.feature2Desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cf-radius-sm)] border ${CREATIVE_ACCENT_TOKENS.mint.softSurface}`}>
                    <Sparkles className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                      {dict.welcome.feature3Title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--cf-text-muted)] leading-relaxed">
                      {dict.welcome.feature3Desc}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 3D Studio Prism + Entry Card: Account or Guest */}
            <div className="lg:col-span-5 space-y-4">
              <CreativePrismStage3D variant="compact" isRtl={isRtl} />
              <section className={`${SURFACE_TOKENS.cardElevated} p-6 sm:p-7 space-y-5`}>
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-[var(--cf-text-primary)]">
                    {isRtl ? 'ابدأ العمل الآن' : 'Get Started'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--cf-text-muted)] leading-relaxed">
                    {isRtl
                      ? 'سجّل الدخول لمزامنة مشاريعك، أو ادخل مباشرة كضيف.'
                      : 'Sign in to sync across devices, or start immediately as a guest.'}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className={`${STUDIO_TOKENS.btnPrimary} w-full min-h-[46px] text-sm`}
                  >
                    <UserPlus className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                    <span>{dict.welcome.primaryCreateAccount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenAuth('signin')}
                    className={`${STUDIO_TOKENS.btnSecondary} w-full min-h-[46px] text-sm`}
                  >
                    <LogIn className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                    <span>{dict.welcome.secondarySignIn}</span>
                  </button>
                </div>

                <div className="relative flex items-center py-1">
                  <div className="grow border-t border-[var(--cf-border-subtle)]" />
                  <span className="shrink mx-3 text-xs text-[var(--cf-text-muted)]">
                    {dict.auth.orDivider}
                  </span>
                  <div className="grow border-t border-[var(--cf-border-subtle)]" />
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setStep('setup')}
                    className={`${STUDIO_TOKENS.btnTertiary} w-full min-h-[46px] text-sm justify-between px-4`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <UserCheck className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                      <span>{dict.welcome.guestButton}</span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 rtl:rotate-180"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  </button>
                  <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                    {dict.welcome.guestHint}
                  </p>
                </div>
              </section>
            </div>
          </div>
        ) : (
          /* Step 2: 20-Second Guided Personalization (Skippable) */
          <section className={`w-full max-w-2xl mx-auto ${SURFACE_TOKENS.cardElevated} p-6 sm:p-8 space-y-6 cf-animate-in`}>
            <div className="flex items-start justify-between gap-4 border-b border-[var(--cf-border-subtle)] pb-4">
              <div className="space-y-1">
                <h1 className="cf-text-page-title">{dict.welcome.setupTitle}</h1>
                <p className="text-xs sm:text-sm text-[var(--cf-text-muted)]">
                  {dict.welcome.setupSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleFinish('sample')}
                className={STUDIO_TOKENS.btnGhost}
              >
                {dict.common.skip}
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <label htmlFor="onboarding-creator-name" className={STUDIO_TOKENS.labelField}>
                  {dict.welcome.creatorNameLabel}
                </label>
                <input
                  id="onboarding-creator-name"
                  type="text"
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  placeholder={dict.welcome.creatorNamePlaceholder}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>

              <div className="space-y-2">
                <span className={STUDIO_TOKENS.labelField}>{dict.welcome.platformLabel}</span>
                <div className="flex flex-wrap gap-2">
                  {PLATFORM_OPTIONS.map((platform) => {
                    const selected = primaryPlatform === platform;
                    return (
                      <button
                        key={platform}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setPrimaryPlatform(platform)}
                        className={`px-3.5 py-2 min-h-[40px] rounded-[var(--cf-radius-md)] text-xs font-semibold border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                            : 'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-default)]'
                        }`}
                      >
                        {platform}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className={STUDIO_TOKENS.labelField}>{dict.welcome.workspaceStartLabel}</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    aria-pressed={workspaceMode === 'fresh'}
                    onClick={() => setWorkspaceMode('fresh')}
                    className={`p-4 rounded-[var(--cf-radius-md)] border text-start transition-colors cursor-pointer space-y-1 ${
                      workspaceMode === 'fresh'
                        ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)]'
                        : 'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] hover:border-[var(--cf-border-default)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--cf-text-primary)]">
                        {dict.welcome.startFreshTitle}
                      </span>
                      {workspaceMode === 'fresh' && (
                        <CheckCircle2 className="h-4 w-4 text-[var(--cf-primary)] shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                      {dict.welcome.startFreshDesc}
                    </p>
                  </button>

                  <button
                    type="button"
                    aria-pressed={workspaceMode === 'sample'}
                    onClick={() => setWorkspaceMode('sample')}
                    className={`p-4 rounded-[var(--cf-radius-md)] border text-start transition-colors cursor-pointer space-y-1 ${
                      workspaceMode === 'sample'
                        ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)]'
                        : 'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] hover:border-[var(--cf-border-default)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--cf-text-primary)]">
                        {dict.welcome.startSampleTitle}
                      </span>
                      {workspaceMode === 'sample' && (
                        <CheckCircle2 className="h-4 w-4 text-[var(--cf-primary)] shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
                      {dict.welcome.startSampleDesc}
                    </p>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[var(--cf-border-subtle)]">
              <button
                type="button"
                onClick={() => setStep('welcome')}
                className={`${STUDIO_TOKENS.btnGhost} min-h-[44px]`}
              >
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                <span>{dict.welcome.backToWelcome}</span>
              </button>

              <button
                type="button"
                onClick={() => handleFinish()}
                className={`${STUDIO_TOKENS.btnPrimary} min-h-[46px] px-6 text-sm`}
              >
                <span>{dict.welcome.enterWorkspace}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
