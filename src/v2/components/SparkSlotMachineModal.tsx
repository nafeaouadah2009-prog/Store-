import React, { useEffect, useRef, useState } from 'react';
import { Flame, Loader2, Shuffle, Sparkles, X } from 'lucide-react';
import { useBackLayer } from '../../lib/androidBackHandler';
import { getV2Copy } from '../i18n';
import { sparkFromSlotCombo } from '../services/sparkAiService';
import type { SparkIdea, V2CreatorProfile } from '../types';

interface SparkSlotMachineModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: V2CreatorProfile;
  onAddToDeck: (idea: SparkIdea) => void;
  onBuildNow: (idea: SparkIdea) => void;
  onEngineModeDetected?: (mode: 'ai' | 'fallback') => void;
}

function pickNextIndex(current: number, length: number): number {
  if (length <= 1) return 0;
  let next = Math.floor(Math.random() * length);
  if (next === current) {
    next = (current + 1) % length;
  }
  return next;
}

export const SparkSlotMachineModal: React.FC<SparkSlotMachineModalProps> = ({
  isOpen,
  onClose,
  profile,
  onAddToDeck,
  onBuildNow,
  onEngineModeDetected,
}) => {
  const copy = getV2Copy(profile.language);
  const topics = copy.mixer.topicsByNiche(profile.niche);
  const formats = copy.mixer.formats;
  const emotions = copy.mixer.emotions;

  const [topicIdx, setTopicIdx] = useState(0);
  const [formatIdx, setFormatIdx] = useState(0);
  const [emotionIdx, setEmotionIdx] = useState(0);
  const [customTopic, setCustomTopic] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [generatingMode, setGeneratingMode] = useState<'deck' | 'build' | null>(null);

  const spinIntervalRef = useRef<number | null>(null);
  const spinTimeoutRef = useRef<number | null>(null);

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
      if (spinIntervalRef.current !== null) {
        window.clearInterval(spinIntervalRef.current);
      }
      if (spinTimeoutRef.current !== null) {
        window.clearTimeout(spinTimeoutRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const activeTopic = customTopic.trim() || topics[topicIdx % topics.length] || profile.niche;
  const activeFormat = formats[formatIdx % formats.length] || formats[0];
  const activeEmotion = emotions[emotionIdx % emotions.length] || emotions[0];

  const handleSpin = () => {
    if (spinning || generatingMode) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setTopicIdx((prev) => pickNextIndex(prev, topics.length));
      setFormatIdx((prev) => pickNextIndex(prev, formats.length));
      setEmotionIdx((prev) => pickNextIndex(prev, emotions.length));
      return;
    }

    setSpinning(true);
    if (spinIntervalRef.current !== null) {
      window.clearInterval(spinIntervalRef.current);
    }
    if (spinTimeoutRef.current !== null) {
      window.clearTimeout(spinTimeoutRef.current);
    }

    spinIntervalRef.current = window.setInterval(() => {
      setTopicIdx((prev) => (prev + 1) % topics.length);
      setFormatIdx((prev) => (prev + 2) % formats.length);
      setEmotionIdx((prev) => (prev + 1) % emotions.length);
    }, 90);

    spinTimeoutRef.current = window.setTimeout(() => {
      if (spinIntervalRef.current !== null) {
        window.clearInterval(spinIntervalRef.current);
        spinIntervalRef.current = null;
      }
      setTopicIdx((prev) => pickNextIndex(prev, topics.length));
      setFormatIdx((prev) => pickNextIndex(prev, formats.length));
      setEmotionIdx((prev) => pickNextIndex(prev, emotions.length));
      setSpinning(false);
    }, 680);
  };

  const handleSparkCombo = async (target: 'deck' | 'build') => {
    if (spinning || generatingMode) return;
    setGeneratingMode(target);
    try {
      const res = await sparkFromSlotCombo(
        {
          topic: activeTopic,
          formatLabel: activeFormat,
          emotion: activeEmotion,
        },
        profile
      );
      onEngineModeDetected?.(res.mode);
      if (target === 'build') {
        onClose();
        onBuildNow(res.idea);
      } else {
        onAddToDeck(res.idea);
        onClose();
      }
    } finally {
      setGeneratingMode(null);
    }
  };

  const isBusy = spinning || generatingMode !== null;

  return (
    <div
      dir={copy.dir}
      role="dialog"
      aria-modal="true"
      aria-label={copy.mixer.title}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[rgba(5,6,10,0.78)] backdrop-blur-sm"
    >
      <div className="w-full max-w-xl bg-[#161821] border-t sm:border border-[rgba(255,255,255,0.08)] rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="pt-3 pb-1 flex justify-center sm:hidden" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[rgba(255,255,255,0.18)]" />
        </div>

        {/* Header */}
        <div className="px-5 pt-3 pb-3.5 border-b border-[rgba(255,255,255,0.07)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Shuffle className="h-4 w-4 text-[#FF5A36] shrink-0" strokeWidth={2} aria-hidden="true" />
              <h2 className="text-base font-bold text-[#F5F6FA]">
                {copy.mixer.title}
              </h2>
            </div>
            <p className="text-xs text-[#8E92A4] mt-1 leading-relaxed">
              {copy.mixer.subtitle}
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label={copy.mixer.close}
            className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer shrink-0 disabled:opacity-45"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 cf-safe-bottom">
          {/* 3 Slot Machine Reels */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Reel 1: Topic */}
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setTopicIdx((prev) => (prev + 1) % topics.length)}
              className={`rounded-2xl bg-[#101219] border p-3.5 text-start transition-colors cursor-pointer ${
                spinning
                  ? 'border-[#FF5A36]'
                  : 'border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,90,54,0.45)]'
              }`}
            >
              <span className="block text-[11px] font-semibold text-[#8E92A4]">
                {copy.mixer.reelTopic}
              </span>
              <span className="mt-1.5 block text-sm font-bold text-[#F5F6FA] leading-snug">
                {activeTopic}
              </span>
            </button>

            {/* Reel 2: Format */}
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setFormatIdx((prev) => (prev + 1) % formats.length)}
              className={`rounded-2xl bg-[#101219] border p-3.5 text-start transition-colors cursor-pointer ${
                spinning
                  ? 'border-[#FF5A36]'
                  : 'border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,90,54,0.45)]'
              }`}
            >
              <span className="block text-[11px] font-semibold text-[#8E92A4]">
                {copy.mixer.reelFormat}
              </span>
              <span className="mt-1.5 block text-sm font-bold text-[#FF8367] leading-snug">
                {activeFormat}
              </span>
            </button>

            {/* Reel 3: Emotion */}
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setEmotionIdx((prev) => (prev + 1) % emotions.length)}
              className={`rounded-2xl bg-[#101219] border p-3.5 text-start transition-colors cursor-pointer ${
                spinning
                  ? 'border-[#FF5A36]'
                  : 'border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,90,54,0.45)]'
              }`}
            >
              <span className="block text-[11px] font-semibold text-[#8E92A4]">
                {copy.mixer.reelEmotion}
              </span>
              <span className="mt-1.5 block text-sm font-bold text-[#4ADE80] leading-snug">
                {activeEmotion}
              </span>
            </button>
          </div>

          {/* Optional Custom Topic Override */}
          <input
            type="text"
            value={customTopic}
            disabled={isBusy}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder={copy.mixer.customTopicPlaceholder}
            className="w-full min-h-[46px] rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] px-4 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
          />

          {/* Tactile Spin Button */}
          <button
            type="button"
            disabled={isBusy}
            onClick={handleSpin}
            className="w-full min-h-[48px] rounded-2xl cf-coral-cta text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
          >
            <Shuffle
              className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`}
              strokeWidth={2.1}
              aria-hidden="true"
            />
            <span>{spinning ? copy.mixer.spinningBtn : copy.mixer.spinBtn}</span>
          </button>

          {/* Convert Combo into Real AI Idea */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleSparkCombo('deck')}
              className="min-h-[48px] px-4 rounded-2xl bg-[#101219] border border-[rgba(255,90,54,0.36)] text-xs font-bold text-[#FF8367] hover:border-[#FF5A36] hover:text-[#F5F6FA] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {generatingMode === 'deck' ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#FF5A36]" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4 text-[#FF5A36]" strokeWidth={1.9} aria-hidden="true" />
              )}
              <span>
                {generatingMode === 'deck'
                  ? copy.mixer.generatingBtn
                  : copy.mixer.sparkComboBtn}
              </span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleSparkCombo('build')}
              className="min-h-[48px] px-4 rounded-2xl bg-[rgba(34,197,94,0.14)] border border-[rgba(34,197,94,0.4)] text-xs font-bold text-[#4ADE80] hover:bg-[rgba(34,197,94,0.22)] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {generatingMode === 'build' ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#4ADE80]" aria-hidden="true" />
              ) : (
                <Flame className="h-4 w-4 text-[#4ADE80]" strokeWidth={2} aria-hidden="true" />
              )}
              <span>
                {generatingMode === 'build'
                  ? copy.mixer.generatingBtn
                  : copy.mixer.openBuilderBtn}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
