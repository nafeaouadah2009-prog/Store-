import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { AuthModal } from './components/auth/AuthModal';
import { useToast } from './components/ui/ToastProvider';
import { LocaleProvider } from './i18n';
import { attachCapacitorBackButtonListener, useBackLayer } from './lib/androidBackHandler';
import type { AppwriteAuthUser } from './lib/appwriteClient';
import {
  restoreAuthSession,
  signOutCurrentSession,
} from './services/appwriteAuthService';
import type { InterfaceLanguage } from './types/creatorflow';
import { AiCopilotSheet } from './v2/components/AiCopilotSheet';
import { BottomNav } from './v2/components/BottomNav';
import { OnboardingFlow } from './v2/components/OnboardingFlow';
import { getV2Copy } from './v2/i18n';
import { IdeaBuilderScreen } from './v2/screens/IdeaBuilderScreen';
import { MyFlowScreen } from './v2/screens/MyFlowScreen';
import { ProfileScreen } from './v2/screens/ProfileScreen';
import { SparkScreen } from './v2/screens/SparkScreen';
import {
  appendSeenTitles,
  applySparkActivityStats,
  loadV2WorkspaceState,
  saveV2WorkspaceState,
  syncV2PreferencesHook,
} from './v2/storage';
import type {
  SparkIdea,
  V2CopilotContext,
  V2CreatorProfile,
  V2Language,
  V2TabId,
  V2WorkspaceState,
} from './v2/types';

// Preserved legacy localStorage key reference for backward-compatible environments
export const LEGACY_WORKSPACE_KEY = 'creatorflow_workspace_v2';

export function App() {
  const { notify } = useToast();
  const [workspace, setWorkspace] = useState<V2WorkspaceState>(() =>
    loadV2WorkspaceState()
  );
  const [activeTab, setActiveTab] = useState<V2TabId>('spark');
  const [tabHistory, setTabHistory] = useState<V2TabId[]>([]);
  const [currentUser, setCurrentUser] = useState<AppwriteAuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotIdea, setCopilotIdea] = useState<SparkIdea | null>(null);
  const [activeTopSparkCard, setActiveTopSparkCard] = useState<SparkIdea | null>(null);
  const [activeIdeaId, setActiveIdeaId] = useState<string | null>(null);

  const activeBuilderIdea = useMemo(
    () =>
      activeIdeaId
        ? workspace.savedIdeas.find((item) => item.id === activeIdeaId) ?? null
        : null,
    [activeIdeaId, workspace.savedIdeas]
  );

  // Android hardware Back exits Builder back to active tab (after Teleprompter / Co-Pilot sheets)
  useBackLayer(Boolean(activeBuilderIdea), () => setActiveIdeaId(null));

  const copy = getV2Copy(workspace.profile.language);

  // Persist workspace to localStorage whenever state updates
  useEffect(() => {
    saveV2WorkspaceState(workspace);
  }, [workspace]);

  // Live RTL/LTR & lang document sync
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isAr = workspace.profile.language === 'ar';
    document.documentElement.lang = isAr ? 'ar' : 'en';
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.documentElement.classList.add('dark');
  }, [workspace.profile.language]);

  // Restore real Appwrite Auth session silently on launch (zero fake profiles)
  useEffect(() => {
    let active = true;
    void restoreAuthSession().then((user) => {
      if (active && user) {
        setCurrentUser(user);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Android hardware Back button wiring
  const backContextRef = useRef({
    activeTab,
    tabHistory,
    onboardingActive: !workspace.profile.onboardingCompleted,
  });
  backContextRef.current = {
    activeTab,
    tabHistory,
    onboardingActive: !workspace.profile.onboardingCompleted,
  };

  useEffect(() => {
    return attachCapacitorBackButtonListener(() => ({
      canNavigateBack: backContextRef.current.tabHistory.length > 0,
      isAtRootScreen:
        backContextRef.current.activeTab === 'spark' &&
        !backContextRef.current.onboardingActive,
      navigateBack: () => {
        setTabHistory((prev) => {
          if (prev.length === 0) return prev;
          const nextTab = prev[prev.length - 1];
          setActiveTab(nextTab);
          return prev.slice(0, -1);
        });
      },
      navigateToRoot: () => {
        setTabHistory([]);
        setActiveTab('spark');
      },
      exitApp: () => CapacitorApp.exitApp(),
    }));
  }, []);

  const handleSelectTab = useCallback(
    (nextTab: V2TabId) => {
      if (nextTab === activeTab) return;
      setTabHistory((prev) => [...prev.slice(-8), activeTab]);
      setActiveTab(nextTab);
    },
    [activeTab]
  );

  const handleUpdateProfile = useCallback(
    (patch: Partial<V2CreatorProfile>) => {
      setWorkspace((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
        },
      }));
    },
    []
  );

  const handleReplaceQueue = useCallback(
    (ideas: SparkIdea[], seenTitlesToAdd: string[] = []) => {
      setWorkspace((prev) => ({
        ...prev,
        sparkQueue: ideas,
        seenIdeaTitles: appendSeenTitles(prev.seenIdeaTitles, seenTitlesToAdd),
      }));
    },
    []
  );

  const handleAppendToQueue = useCallback(
    (ideas: SparkIdea[], seenTitlesToAdd: string[] = []) => {
      setWorkspace((prev) => {
        const existingIds = new Set(prev.sparkQueue.map((i) => i.id));
        const existingTitles = new Set(
          prev.sparkQueue.map((i) => i.title.trim().toLowerCase())
        );
        const fresh = ideas.filter(
          (i) =>
            !existingIds.has(i.id) &&
            !existingTitles.has(i.title.trim().toLowerCase())
        );
        return {
          ...prev,
          sparkQueue: [...prev.sparkQueue, ...fresh],
          seenIdeaTitles: appendSeenTitles(prev.seenIdeaTitles, seenTitlesToAdd),
        };
      });
    },
    []
  );

  const handlePrependToQueue = useCallback((idea: SparkIdea) => {
    setWorkspace((prev) => {
      const filtered = prev.sparkQueue.filter((item) => item.id !== idea.id);
      return {
        ...prev,
        sparkQueue: [idea, ...filtered],
        seenIdeaTitles: appendSeenTitles(prev.seenIdeaTitles, [idea.title]),
      };
    });
  }, []);

  const handleUpdateQueuedIdea = useCallback((updated: SparkIdea) => {
    setWorkspace((prev) => ({
      ...prev,
      sparkQueue: prev.sparkQueue.map((item) =>
        item.id === updated.id ? updated : item
      ),
      seenIdeaTitles: appendSeenTitles(prev.seenIdeaTitles, [updated.title]),
    }));
  }, []);

  const handleConsumeTopAndSave = useCallback((idea: SparkIdea) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => {
      const nextQueue = prev.sparkQueue.filter((item) => item.id !== idea.id);
      const alreadySaved = prev.savedIdeas.some(
        (item) =>
          item.id === idea.id ||
          item.title.trim().toLowerCase() === idea.title.trim().toLowerCase()
      );
      const savedEntry: SparkIdea = {
        ...idea,
        status: 'building',
        updatedAt: now,
      };
      const nextSavedIdeas = alreadySaved
        ? prev.savedIdeas
        : [savedEntry, ...prev.savedIdeas];
      const nextStats = applySparkActivityStats(prev.sparkStats, {
        sparked: 1,
        saved: alreadySaved ? 0 : 1,
      });

      return {
        ...prev,
        profile: {
          ...prev.profile,
          dailyStreak: nextStats.streakCount,
          lastActiveDate: nextStats.lastActiveDate,
        },
        sparkQueue: nextQueue,
        savedIdeas: nextSavedIdeas,
        seenIdeaTitles: appendSeenTitles(prev.seenIdeaTitles, [idea.title]),
        sparkStats: nextStats,
      };
    });
  }, []);

  const handleConsumeTopAsSkip = useCallback((idea: SparkIdea) => {
    setWorkspace((prev) => {
      const nextQueue = prev.sparkQueue.filter((item) => item.id !== idea.id);
      const nextStats = applySparkActivityStats(prev.sparkStats, {
        sparked: 1,
        saved: 0,
      });
      return {
        ...prev,
        profile: {
          ...prev.profile,
          dailyStreak: nextStats.streakCount,
          lastActiveDate: nextStats.lastActiveDate,
        },
        sparkQueue: nextQueue,
        seenIdeaTitles: appendSeenTitles(prev.seenIdeaTitles, [idea.title]),
        sparkStats: nextStats,
      };
    });
  }, []);

  const handleRestoreSkippedIdea = useCallback((idea: SparkIdea) => {
    setWorkspace((prev) => {
      const withoutDup = prev.sparkQueue.filter((item) => item.id !== idea.id);
      return {
        ...prev,
        sparkQueue: [idea, ...withoutDup],
      };
    });
  }, []);

  const handleSaveDirectIdea = useCallback((idea: SparkIdea) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => {
      const alreadySaved = prev.savedIdeas.some(
        (item) =>
          item.id === idea.id ||
          item.title.trim().toLowerCase() === idea.title.trim().toLowerCase()
      );
      const savedEntry: SparkIdea = {
        ...idea,
        status: 'building',
        updatedAt: now,
      };
      const nextSavedIdeas = alreadySaved
        ? prev.savedIdeas
        : [savedEntry, ...prev.savedIdeas];
      const nextStats = applySparkActivityStats(prev.sparkStats, {
        sparked: 0,
        saved: alreadySaved ? 0 : 1,
      });
      return {
        ...prev,
        profile: {
          ...prev.profile,
          dailyStreak: nextStats.streakCount,
          lastActiveDate: nextStats.lastActiveDate,
        },
        savedIdeas: nextSavedIdeas,
        seenIdeaTitles: appendSeenTitles(prev.seenIdeaTitles, [idea.title]),
        sparkStats: nextStats,
      };
    });
  }, []);

  const handleBuildAndOpen = useCallback((idea: SparkIdea) => {
    const now = new Date().toISOString();
    let targetId = idea.id;

    setWorkspace((prev) => {
      const existing = prev.savedIdeas.find(
        (item) =>
          item.id === idea.id ||
          item.title.trim().toLowerCase() === idea.title.trim().toLowerCase()
      );
      if (existing) {
        targetId = existing.id;
      }
      const nextQueue = prev.sparkQueue.filter((item) => item.id !== idea.id);
      const savedEntry: SparkIdea = existing ?? {
        ...idea,
        status: 'building',
        selectedHook: idea.selectedHook || idea.hookPreview,
        builderStep: idea.builderStep ?? 1,
        updatedAt: now,
      };
      const nextSavedIdeas = existing
        ? prev.savedIdeas
        : [savedEntry, ...prev.savedIdeas];
      const nextStats = applySparkActivityStats(prev.sparkStats, {
        sparked: prev.sparkQueue.some((i) => i.id === idea.id) ? 1 : 0,
        saved: existing ? 0 : 1,
      });

      return {
        ...prev,
        profile: {
          ...prev.profile,
          dailyStreak: nextStats.streakCount,
          lastActiveDate: nextStats.lastActiveDate,
        },
        sparkQueue: nextQueue,
        savedIdeas: nextSavedIdeas,
        seenIdeaTitles: appendSeenTitles(prev.seenIdeaTitles, [idea.title]),
        sparkStats: nextStats,
      };
    });

    setActiveIdeaId(targetId);
  }, []);

  const handleCreateManualIdea = useCallback(
    (title: string, hook: string) => {
      const now = new Date().toISOString();
      const newIdea: SparkIdea = {
        id: `manual-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        title: title.trim(),
        hookPreview: hook.trim(),
        selectedHook: hook.trim(),
        angle: '',
        format: 'tip',
        estimatedSeconds: workspace.profile.platform === 'YouTube' ? 90 : 45,
        niche: workspace.profile.niche,
        platform: workspace.profile.platform,
        tone: workspace.profile.tone,
        source: 'starter',
        status: 'building',
        builderStep: 1,
        createdAt: now,
        updatedAt: now,
      };
      handleSaveDirectIdea(newIdea);
      setActiveIdeaId(newIdea.id);
    },
    [
      handleSaveDirectIdea,
      workspace.profile.niche,
      workspace.profile.platform,
      workspace.profile.tone,
    ]
  );

  const handleSaveAiResponseAsIdea = useCallback(
    (content: string, promptUsed: string) => {
      const firstLine =
        content
          .split(/\r?\n/)
          .map((l) => l.replace(/^[\-*#\d.\s]+/, '').trim())
          .find(Boolean) || promptUsed;
      const now = new Date().toISOString();
      const newIdea: SparkIdea = {
        id: `ai-idea-${Date.now().toString(36)}`,
        title: firstLine.slice(0, 90),
        hookPreview: '',
        angle: '',
        format: 'tip',
        estimatedSeconds: 45,
        niche: workspace.profile.niche,
        platform: workspace.profile.platform,
        tone: workspace.profile.tone,
        source: 'ai',
        status: 'building',
        scriptBody: content,
        notes: content,
        createdAt: now,
        updatedAt: now,
      };
      handleSaveDirectIdea(newIdea);
      notify({ title: copy.spark.savedToast, tone: 'success' });
    },
    [
      copy.spark.savedToast,
      handleSaveDirectIdea,
      notify,
      workspace.profile.niche,
      workspace.profile.platform,
      workspace.profile.tone,
    ]
  );

  const handleUpdateIdea = useCallback(
    (id: string, patch: Partial<SparkIdea>) => {
      const now = new Date().toISOString();
      setWorkspace((prev) => ({
        ...prev,
        savedIdeas: prev.savedIdeas.map((item) =>
          item.id === id ? { ...item, ...patch, updatedAt: now } : item
        ),
      }));
    },
    []
  );

  const handleCompleteIdea = useCallback(
    (id: string, nextStatus: 'ready' | 'posted') => {
      const now = new Date().toISOString();
      setWorkspace((prev) => {
        const nextStats = applySparkActivityStats(prev.sparkStats, {});
        return {
          ...prev,
          profile: {
            ...prev.profile,
            dailyStreak: nextStats.streakCount,
            lastActiveDate: nextStats.lastActiveDate,
          },
          sparkStats: nextStats,
          savedIdeas: prev.savedIdeas.map((item) =>
            item.id === id
              ? { ...item, status: nextStatus, updatedAt: now }
              : item
          ),
        };
      });

      notify({
        title:
          nextStatus === 'posted'
            ? copy.builder.postedCelebrateToast
            : copy.builder.readyCelebrateToast,
        tone: 'success',
      });
      setActiveIdeaId(null);
      setActiveTab('flow');
    },
    [
      copy.builder.postedCelebrateToast,
      copy.builder.readyCelebrateToast,
      notify,
    ]
  );

  const handleDeleteIdea = useCallback((id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      savedIdeas: prev.savedIdeas.filter((item) => item.id !== id),
    }));
    setActiveIdeaId((current) => (current === id ? null : current));
  }, []);

  const handleOpenCopilot = useCallback((idea?: SparkIdea | null) => {
    setCopilotIdea(idea ?? null);
    setCopilotOpen(true);
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutCurrentSession();
    setCurrentUser(null);
  }, []);

  const handleSyncNow = useCallback(async () => {
    const res = await syncV2PreferencesHook(workspace, currentUser);
    return res.message;
  }, [currentUser, workspace]);

  const effectiveCopilotIdea =
    activeBuilderIdea ??
    copilotIdea ??
    (activeTab === 'spark' ? activeTopSparkCard : null);

  const copilotContext: V2CopilotContext = useMemo(
    () => ({
      screen: activeBuilderIdea ? 'builder' : activeTab,
      screenTitle: activeBuilderIdea ? activeBuilderIdea.title : copy.tabs[activeTab],
      niche: workspace.profile.niche,
      platform: workspace.profile.platform,
      tone: workspace.profile.tone,
      language: workspace.profile.language,
      creatorDna: workspace.profile.creatorDna,
      personalGeminiApiKey: workspace.profile.personalGeminiApiKey,
      activeIdea: effectiveCopilotIdea,
    }),
    [
      activeBuilderIdea,
      activeTab,
      copy.tabs,
      effectiveCopilotIdea,
      workspace.profile,
    ]
  );

  const legacyLocale: InterfaceLanguage =
    workspace.profile.language === 'ar' ? 'ar-SA' : 'en-US';

  const handleLegacyLocaleSwitch = useCallback(
    (next: InterfaceLanguage) => {
      handleUpdateProfile({ language: next === 'ar-SA' ? 'ar' : 'en' });
    },
    [handleUpdateProfile]
  );

  if (!workspace.profile.onboardingCompleted) {
    return (
      <OnboardingFlow
        initialProfile={workspace.profile}
        onChangeLanguageLive={(lang: V2Language) =>
          handleUpdateProfile({ language: lang })
        }
        onComplete={(next) =>
          handleUpdateProfile({ ...next, onboardingCompleted: true })
        }
        onSkip={() => handleUpdateProfile({ onboardingCompleted: true })}
      />
    );
  }

  return (
    <LocaleProvider locale={legacyLocale} onChangeLocale={handleLegacyLocaleSwitch}>
      <div
        dir={copy.dir}
        className={`min-h-screen bg-[#0D0E12] text-[#F5F6FA] cf-safe-top ${
          activeBuilderIdea ? 'pb-8' : 'pb-28'
        }`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-50 focus:rounded-2xl focus:bg-[#161821] focus:border focus:border-[#FF5A36] focus:px-4 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-[#F5F6FA]"
        >
          {workspace.profile.language === 'ar'
            ? 'تخطي إلى المحتوى الرئيسي'
            : 'Skip to main content'}
        </a>
        <main id="main-content" className="max-w-2xl mx-auto px-4 sm:px-6 pt-3 pb-4">
          {activeBuilderIdea ? (
            <IdeaBuilderScreen
              idea={activeBuilderIdea}
              profile={workspace.profile}
              onBack={() => setActiveIdeaId(null)}
              onUpdateIdea={handleUpdateIdea}
              onCompleteIdea={handleCompleteIdea}
              onDeleteIdea={handleDeleteIdea}
              onOpenCopilot={(idea) => handleOpenCopilot(idea)}
            />
          ) : (
            <>
              {activeTab === 'spark' && (
                <SparkScreen
                  profile={workspace.profile}
                  sparkQueue={workspace.sparkQueue}
                  seenIdeaTitles={workspace.seenIdeaTitles}
                  sparkStats={workspace.sparkStats}
                  onReplaceQueue={handleReplaceQueue}
                  onAppendToQueue={handleAppendToQueue}
                  onPrependToQueue={handlePrependToQueue}
                  onUpdateQueuedIdea={handleUpdateQueuedIdea}
                  onConsumeTopAndSave={handleConsumeTopAndSave}
                  onConsumeTopAsSkip={handleConsumeTopAsSkip}
                  onRestoreSkippedIdea={handleRestoreSkippedIdea}
                  onBuildAndOpen={handleBuildAndOpen}
                  onOpenIdea={(id) => setActiveIdeaId(id)}
                  onOpenCopilot={(idea) => handleOpenCopilot(idea)}
                  onGoToFlow={() => handleSelectTab('flow')}
                  onActiveTopCardChange={setActiveTopSparkCard}
                />
              )}

              {activeTab === 'flow' && (
                <MyFlowScreen
                  profile={workspace.profile}
                  ideas={workspace.savedIdeas}
                  onGoToSpark={() => handleSelectTab('spark')}
                  onSelectIdea={(id) => setActiveIdeaId(id)}
                  onCreateManualIdea={handleCreateManualIdea}
                  onOpenCopilot={(idea) => handleOpenCopilot(idea)}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileScreen
                  profile={workspace.profile}
                  sparkStats={workspace.sparkStats}
                  savedCount={workspace.savedIdeas.length}
                  currentUser={currentUser}
                  onUpdateProfile={handleUpdateProfile}
                  onOpenCopilot={() => handleOpenCopilot(null)}
                  onOpenAuthModal={() => setAuthModalOpen(true)}
                  onSyncNow={handleSyncNow}
                  onSignOut={handleSignOut}
                  onReplayOnboarding={() =>
                    handleUpdateProfile({ onboardingCompleted: false })
                  }
                />
              )}
            </>
          )}
        </main>

        {!activeBuilderIdea && (
          <BottomNav
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            language={workspace.profile.language}
            flowCount={workspace.savedIdeas.length}
          />
        )}

        <AiCopilotSheet
          isOpen={copilotOpen}
          onClose={() => setCopilotOpen(false)}
          context={copilotContext}
          model={workspace.profile.aiModel}
          onSaveResponseAsIdea={handleSaveAiResponseAsIdea}
        />

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          currentUser={currentUser}
          onAuthSuccess={(user) => setCurrentUser(user)}
          onSignOut={handleSignOut}
        />
      </div>
    </LocaleProvider>
  );
}

export default App;
