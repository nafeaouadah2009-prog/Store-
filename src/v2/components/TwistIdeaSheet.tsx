import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Eye,
  Flame,
  Loader2,
  Scissors,
  Sparkles,
  X,
} from 'lucide-react';
import { useBackLayer } from '../../lib/androidBackHandler';
import { getV2Copy } from '../i18n';
import { twistSparkIdea } from '../services/sparkAiService';
import {
  TWIST_TYPE_OPTIONS,
  type SparkIdea,
  type TwistType,
  type V2CreatorProfile,
} from '../types';

interface TwistIdeaSheetProps {
  isOpen: boolean;
  onClose: () => void;
  idea: SparkIdea | null;
  profile: V2CreatorProfile;
  onApplyTwist: (twisted: SparkIdea) => void;
  onEngineModeDetected?: (mode: 'ai' | 'fallback') => void;
}

const TWIST_ICONS: Record<TwistType, typeof Flame> = {
  bolder: Flame,
  shorter: Scissors,
  story: BookOpen,
  curiosity: Eye,
};

export const TwistIdeaSheet: React.FC<TwistIdeaSheetProps> = ({
  isOpen,
  onClose,
  idea,
  profile,
  onApplyTwist,
  onEngineModeDetected,
}) => {
  const copy = getV2Copy(profile.language);
  const [activeTwist, setActiveTwist] = useState<TwistType | null>(null);

  useBackLayer(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) {
      setActiveTwist(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !activeTwist) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose, activeTwist]);

  if (!isOpen || !idea) return null;

  const handleSelectTwist = async (twistType: TwistType) => {
    if (activeTwist) return;
    setActiveTwist(twistType);
    try {
      const res = await twistSparkIdea(idea, twistType, profile);
      onEngineModeDetected?.(res.mode);
      onApplyTwist(res.idea);
      onClose();
    } finally {
      setActiveTwist(null);
    }
  };

  return (
    <div
      dir={copy.dir}
      role="dialog"
      aria-modal="true"
      aria-label={copy.twist.title}
      onClick={(e) => {
        if (e.target === e.currentTarget && !activeTwist) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[rgba(5,6,10,0.74)] backdrop-blur-sm"
    >
      <div className="w-full max-w-lg bg-[#161821] border-t sm:border border-[rgba(255,255,255,0.08)] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 cf-safe-bottom space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#FF5A36] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <h2 className="text-base font-bold text-[#F5F6FA]">
                {copy.twist.title}
              </h2>
            </div>
            <p className="text-xs text-[#8E92A4] mt-1">
              {copy.twist.subtitle}
            </p>
          </div>
          <button
            type="button"
            disabled={Boolean(activeTwist)}
            onClick={onClose}
            aria-label={copy.twist.close}
            className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Active Idea Preview Line */}
        <div className="rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] px-4 py-3">
          <p className="text-xs font-semibold text-[#F5F6FA] line-clamp-2">
            {idea.title}
          </p>
        </div>

        {/* 4 One-Tap Twist Actions */}
        <div className="space-y-2.5">
          {TWIST_TYPE_OPTIONS.map((twistType) => {
            const Icon = TWIST_ICONS[twistType];
            const itemCopy = copy.twists[twistType];
            const isBusy = activeTwist === twistType;
            return (
              <button
                key={twistType}
                type="button"
                disabled={Boolean(activeTwist)}
                onClick={() => void handleSelectTwist(twistType)}
                className={`w-full min-h-[56px] rounded-2xl border px-4 py-3 text-start transition-colors flex items-center gap-3.5 cursor-pointer ${
                  isBusy
                    ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36]'
                    : 'bg-[#101219] border-[rgba(255,255,255,0.08)] hover:border-[#FF5A36]'
                }`}
              >
                <div className="h-10 w-10 rounded-xl bg-[#161821] border border-[rgba(255,255,255,0.07)] flex items-center justify-center text-[#FF5A36] shrink-0">
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#F5F6FA]">
                    {isBusy ? copy.twist.twistingNotice : itemCopy.label}
                  </div>
                  <div className="text-xs text-[#8E92A4] mt-0.5 leading-snug">
                    {itemCopy.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
