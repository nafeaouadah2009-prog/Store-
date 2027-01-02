import React, { useState } from 'react';
import {
  Check,
  Cloud,
  Cpu,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  KeyRound,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  Sparkles,
  User,
  Wifi,
} from 'lucide-react';
import { useToast } from '../../components/ui/ToastProvider';
import type { AppwriteAuthUser } from '../../lib/appwriteClient';
import type { AiModelId } from '../../types/ai';
import { AiAssistButton } from '../components/AiCopilotSheet';
import { getNicheLabel, getV2Copy } from '../i18n';
import {
  getActiveAiTransportMode,
  testAiConnection,
  type V2AiConnectionTestResult,
} from '../services/v2AiBridge';
import {
  V2_NICHE_PRESETS,
  V2_PLATFORM_OPTIONS,
  V2_TONE_OPTIONS,
  type SparkStats,
  type V2CreatorProfile,
  type V2Language,
} from '../types';

interface ProfileScreenProps {
  profile: V2CreatorProfile;
  sparkStats: SparkStats;
  savedCount: number;
  currentUser: AppwriteAuthUser | null;
  onUpdateProfile: (patch: Partial<V2CreatorProfile>) => void;
  onOpenCopilot: () => void;
  onOpenAuthModal: () => void;
  onSyncNow: () => Promise<string>;
  onSignOut: () => Promise<void>;
  onReplayOnboarding: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  profile,
  sparkStats,
  savedCount,
  currentUser,
  onUpdateProfile,
  onOpenCopilot,
  onOpenAuthModal,
  onSyncNow,
  onSignOut,
  onReplayOnboarding,
}) => {
  const copy = getV2Copy(profile.language);
  const { notify } = useToast();
  const [customNiche, setCustomNiche] = useState(
    (V2_NICHE_PRESETS as readonly string[]).includes(profile.niche)
      ? ''
      : profile.niche
  );

  const [keySectionExpanded, setKeySectionExpanded] = useState(
    Boolean(profile.personalGeminiApiKey)
  );
  const [apiKeyDraft, setApiKeyDraft] = useState(profile.personalGeminiApiKey ?? '');
  const [showApiKey, setShowApiKey] = useState(false);

  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<V2AiConnectionTestResult | null>(null);

  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const transportMode = getActiveAiTransportMode(profile);

  const handleLanguageChange = (lang: V2Language) => {
    onUpdateProfile({ language: lang });
  };

  const handleSaveApiKey = () => {
    const trimmed = apiKeyDraft.trim();
    onUpdateProfile({ personalGeminiApiKey: trimmed || undefined });
    setTestResult(null);
    notify({ title: copy.profile.apiKeySavedToast, tone: 'success' });
  };

  const handleClearApiKey = () => {
    setApiKeyDraft('');
    onUpdateProfile({ personalGeminiApiKey: undefined });
    setTestResult(null);
  };

  const handleTestConnection = async () => {
    if (testingConnection) return;
    setTestingConnection(true);
    setTestResult(null);
    try {
      const pendingProfile: V2CreatorProfile = apiKeyDraft.trim()
        ? { ...profile, personalGeminiApiKey: apiKeyDraft.trim() }
        : profile;
      const result = await testAiConnection(pendingProfile);
      setTestResult(result);
    } finally {
      setTestingConnection(false);
    }
  };

  const handleSyncClick = async () => {
    setSyncing(true);
    try {
      const msg = await onSyncNow();
      setSyncMessage(msg);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[#F5F6FA] tracking-tight">
            {copy.profile.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#8E92A4] mt-0.5 leading-relaxed">
            {copy.profile.subtitle}
          </p>
        </div>

        <AiAssistButton
          language={profile.language}
          className="shrink-0"
          onClick={onOpenCopilot}
        />
      </header>

      {/* Real Activity Summary Strip */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] px-3.5 py-3 text-center">
          <div className="text-lg font-bold text-[#FF5A36] tabular-nums">
            {sparkStats.streakCount}
          </div>
          <div className="text-[11px] font-medium text-[#8E92A4] mt-0.5 truncate">
            {copy.profile.statsStreak}
          </div>
        </div>
        <div className="rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] px-3.5 py-3 text-center">
          <div className="text-lg font-bold text-[#F5F6FA] tabular-nums">
            {savedCount}
          </div>
          <div className="text-[11px] font-medium text-[#8E92A4] mt-0.5 truncate">
            {copy.profile.statsSaved}
          </div>
        </div>
        <div className="rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] px-3.5 py-3 text-center">
          <div className="text-lg font-bold text-[#F5F6FA] tabular-nums">
            {sparkStats.totalSparked}
          </div>
          <div className="text-[11px] font-medium text-[#8E92A4] mt-0.5 truncate">
            {copy.profile.statsSparked}
          </div>
        </div>
      </section>

      {/* Creator Preferences Card */}
      <section className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#F5F6FA]">
            {copy.profile.preferencesSection}
          </h2>
          <span className="text-xs text-[#22C55E]">
            {copy.profile.savedNotice}
          </span>
        </div>

        {/* Language */}
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#8E92A4]">
            <Globe className="h-3.5 w-3.5 text-[#FF5A36]" strokeWidth={1.75} aria-hidden="true" />
            <span>{copy.profile.languageLabel}</span>
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { id: 'ar', label: 'العربية' },
                { id: 'en', label: 'English' },
              ] as const
            ).map((item) => {
              const active = profile.language === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLanguageChange(item.id)}
                  className={`min-h-[44px] rounded-2xl border px-4 text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                    active
                      ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                      : 'bg-[#101219] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <Check className="h-4 w-4 text-[#FF5A36]" strokeWidth={2} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Niche */}
        <div className="space-y-2.5">
          <label className="block text-xs font-semibold text-[#8E92A4]">
            {copy.profile.nicheLabel}
          </label>
          <div className="flex flex-wrap gap-2">
            {V2_NICHE_PRESETS.map((preset) => {
              const active = !customNiche.trim() && profile.niche === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setCustomNiche('');
                    onUpdateProfile({ niche: preset });
                  }}
                  className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                      : 'bg-[#101219] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                  }`}
                >
                  {getNicheLabel(preset, profile.language)}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={customNiche}
            onChange={(e) => {
              const val = e.target.value;
              setCustomNiche(val);
              if (val.trim()) {
                onUpdateProfile({ niche: val.trim() });
              }
            }}
            placeholder={copy.profile.customNichePlaceholder}
            className="w-full min-h-[46px] rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] px-4 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
          />
        </div>

        {/* Platform */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#8E92A4]">
            {copy.profile.platformLabel}
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {V2_PLATFORM_OPTIONS.map((item) => {
              const active = profile.platform === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onUpdateProfile({ platform: item })}
                  className={`min-h-[44px] rounded-2xl border px-3.5 text-xs font-semibold transition-colors cursor-pointer truncate ${
                    active
                      ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                      : 'bg-[#101219] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                  }`}
                >
                  {copy.platforms[item]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tone */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#8E92A4]">
            {copy.profile.toneLabel}
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {V2_TONE_OPTIONS.map((item) => {
              const active = profile.tone === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onUpdateProfile({ tone: item })}
                  className={`min-h-[44px] rounded-2xl border px-3.5 text-xs font-semibold transition-colors cursor-pointer truncate ${
                    active
                      ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                      : 'bg-[#101219] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                  }`}
                >
                  {copy.tones[item].label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onReplayOnboarding}
          className="min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
          <span>{copy.profile.replayOnboarding}</span>
        </button>
      </section>

      {/* Creator DNA ("بصمة أسلوبي") Card */}
      <section className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-5 sm:p-6 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Fingerprint className="h-4 w-4 text-[#FF5A36] shrink-0" strokeWidth={1.85} aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#F5F6FA]">
                {copy.profile.dnaSection}
              </h2>
            </div>
            <p className="text-xs text-[#8E92A4] leading-relaxed">
              {copy.profile.dnaSubtitle}
            </p>
          </div>
          <span className="text-[11px] font-medium text-[#22C55E] shrink-0">
            {copy.profile.savedNotice}
          </span>
        </div>

        <textarea
          rows={2}
          value={profile.creatorDna ?? ''}
          onChange={(e) => onUpdateProfile({ creatorDna: e.target.value })}
          placeholder={copy.profile.dnaPlaceholder}
          aria-label={copy.profile.dnaSection}
          className="w-full rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] p-3.5 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] leading-relaxed focus:border-[#FF5A36] focus:outline-none"
        />

        <div className="flex flex-wrap gap-2">
          {copy.profile.dnaPresets.map((preset) => {
            const active = (profile.creatorDna ?? '').trim() === preset.trim();
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onUpdateProfile({ creatorDna: preset })}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                    : 'bg-[#101219] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </section>

      {/* AI Connection & Co-Pilot Model Card */}
      <section className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#FF5A36]" strokeWidth={1.75} aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#F5F6FA]">
              {copy.profile.connectionTitle}
            </h2>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold ${
              transportMode === 'personal-key'
                ? 'bg-[rgba(34,197,94,0.14)] border-[rgba(34,197,94,0.35)] text-[#4ADE80]'
                : transportMode === 'cloud-proxy'
                ? 'bg-[rgba(56,189,248,0.12)] border-[rgba(56,189,248,0.32)] text-[#7DD3FC]'
                : 'bg-[rgba(255,90,54,0.12)] border-[rgba(255,90,54,0.3)] text-[#FF8367]'
            }`}
          >
            <Wifi className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>
              {transportMode === 'personal-key'
                ? copy.profile.statusPersonalKey
                : transportMode === 'cloud-proxy'
                ? copy.profile.statusCloud
                : copy.profile.statusUnconfigured}
            </span>
          </span>
        </div>

        {/* Preferred Model */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#8E92A4]">
            {copy.profile.aiModelLabel}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite' },
                { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen' },
              ] as Array<{ id: AiModelId; label: string }>
            ).map((m) => {
              const active = profile.aiModel === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateProfile({ aiModel: m.id })}
                  className={`min-h-[44px] rounded-2xl border px-4 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                    active
                      ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                      : 'bg-[#101219] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                  }`}
                >
                  <span className="truncate">{m.label}</span>
                  {active && <Check className="h-4 w-4 text-[#FF5A36] shrink-0" strokeWidth={2} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Expandable Personal Gemini API Key Section */}
        <div className="rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] p-3.5 space-y-3">
          <button
            type="button"
            onClick={() => setKeySectionExpanded((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 text-start cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5F6FA]">
              <KeyRound className="h-3.5 w-3.5 text-[#FF5A36] shrink-0" strokeWidth={1.85} aria-hidden="true" />
              <span>{copy.profile.apiKeyToggle}</span>
            </span>
            <span className="text-[11px] font-semibold text-[#8E92A4]">
              {keySectionExpanded ? '−' : '+'}
            </span>
          </button>

          {keySectionExpanded && (
            <div className="space-y-2.5 pt-1">
              <label
                htmlFor="personal-gemini-key-input"
                className="block text-[11px] font-semibold text-[#8E92A4]"
              >
                {copy.profile.apiKeyLabel}
              </label>

              <div className="flex items-center gap-2">
                <input
                  id="personal-gemini-key-input"
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder={copy.profile.apiKeyPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-[#161821] border border-[rgba(255,255,255,0.08)] px-3 text-xs text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowApiKey((prev) => !prev)}
                  aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#161821] border border-[rgba(255,255,255,0.08)] flex items-center justify-center text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer shrink-0"
                >
                  {showApiKey ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  )}
                </button>
              </div>

              <p className="text-[11px] text-[#8E92A4] leading-relaxed">
                {copy.profile.apiKeyLocalNote}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveApiKey}
                  className="min-h-[40px] px-4 rounded-xl cf-coral-cta text-xs font-bold cursor-pointer"
                >
                  {copy.profile.apiKeySaveBtn}
                </button>

                {Boolean(apiKeyDraft || profile.personalGeminiApiKey) && (
                  <button
                    type="button"
                    onClick={handleClearApiKey}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#161821] border border-[rgba(255,255,255,0.08)] text-xs font-semibold text-[#FCA5A5] cursor-pointer"
                  >
                    {copy.profile.apiKeyClearBtn}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Live Test Connection Result */}
        {testResult && (
          <p
            role="status"
            className={`text-xs font-medium leading-relaxed ${
              testResult.ok ? 'text-[#4ADE80]' : 'text-[#FCA5A5]'
            }`}
          >
            {testResult.ok
              ? copy.profile.testSuccess(testResult.latencyMs)
              : testResult.error || copy.profile.testFailure}
          </p>
        )}

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void handleTestConnection()}
            disabled={testingConnection}
            className="min-h-[44px] px-4 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] text-xs font-semibold text-[#F5F6FA] hover:border-[rgba(255,255,255,0.2)] inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${testingConnection ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>
              {testingConnection
                ? copy.profile.testingConnection
                : copy.profile.testConnectionBtn}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCopilot}
            className="min-h-[44px] px-4 rounded-2xl bg-[rgba(255,90,54,0.14)] border border-[rgba(255,90,54,0.34)] text-xs font-semibold text-[#FF8367] inline-flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>{copy.profile.aiOpenCopilot}</span>
          </button>
        </div>
      </section>

      {/* Appwrite Account & Cloud Sync Card */}
      <section className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-[#FF5A36]" strokeWidth={1.75} aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#F5F6FA]">
            {copy.profile.cloudSection}
          </h2>
        </div>

        {currentUser ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#101219] border border-[rgba(34,197,94,0.28)] p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-[rgba(34,197,94,0.14)] text-[#22C55E] flex items-center justify-center shrink-0">
                <User className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#22C55E] font-semibold">
                  {copy.profile.signedInAs}
                </p>
                <p className="text-sm font-semibold text-[#F5F6FA] truncate">
                  {currentUser.name || currentUser.email}
                </p>
                {currentUser.name && (
                  <p className="text-xs text-[#8E92A4] truncate">
                    {currentUser.email}
                  </p>
                )}
              </div>
            </div>

            {syncMessage && (
              <p className="text-xs text-[#8E92A4]">{syncMessage}</p>
            )}

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handleSyncClick()}
                className="min-h-[44px] px-4 rounded-2xl cf-coral-cta text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>{copy.profile.syncNowBtn}</span>
              </button>

              <button
                type="button"
                onClick={onOpenAuthModal}
                className="min-h-[44px] px-4 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] text-xs font-semibold text-[#F5F6FA] cursor-pointer"
              >
                {copy.profile.manageSyncBtn}
              </button>

              <button
                type="button"
                onClick={() => void onSignOut()}
                className="min-h-[44px] px-4 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] text-xs font-semibold text-[#FCA5A5] inline-flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>{copy.profile.signOutBtn}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#F5F6FA]">
                {copy.profile.guestStatusTitle}
              </p>
              <p className="text-xs text-[#8E92A4] leading-relaxed">
                {copy.profile.guestStatusDesc}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenAuthModal}
              className="min-h-[46px] px-5 rounded-2xl cf-coral-cta text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>{copy.profile.signInBtn}</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
