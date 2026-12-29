import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { AuthModal } from './components/auth/AuthModal';
import { useToast } from './components/ui/ToastProvider';
import { LocaleProvider } from './i18n';
import { attachCapacitorBackButtonListener } from './lib/androidBackHandler';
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
import { MyFlowScreen } from './v2/screens/MyFlowScreen';
import { ProfileScreen } from './v2/screens/ProfileScreen';
import { SparkScreen } from './v2/screens/SparkScreen';
import {
  loadV2WorkspaceState,
  saveV2WorkspaceState,
  syncV2PreferencesHook,
} from './v2/storage';
import type {
  V2CopilotContext,
  V2CreatorProfile,
  V2Idea,
  V2IdeaStatus,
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
  const [copilotIdea, setCopilotIdea] = useState<V2Idea | null>(null);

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

  const handleQuickCaptureIdea = useCallback(
    (payload: { title: string; hook: string; notes?: string }) => {
      const now = new Date().toISOString();
      const newIdea: V2Idea = {
        id: `idea-${Date.now().toString(36)}`,
        title: payload.title,
        hook: payload.hook,
        notes: payload.notes || '',
        niche: workspace.profile.niche,
        platform: workspace.profile.platform,
        tone: workspace.profile.tone,
        status: 'Building',
        createdAt: now,
        updatedAt: now,
      };
      setWorkspace((prev) => ({
        ...prev,
        ideas: [newIdea, ...prev.ideas],
      }));
      notify({ title: copy.spark.savedToast, tone: 'success' });
    },
    [
      copy.spark.savedToast,
      notify,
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
      handleQuickCaptureIdea({
        title: firstLine.slice(0, 90),
        hook: '',
        notes: content,
      });
    },
    [handleQuickCaptureIdea]
  );

  const handleUpdateIdeaStatus = useCallback(
    (id: string, nextStatus: V2IdeaStatus) => {
      setWorkspace((prev) => ({
        ...prev,
        ideas: prev.ideas.map((item) =>
          item.id === id
            ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
            : item
        ),
      }));
    },
    []
  );

  const handleUpdateIdeaNotes = useCallback((id: string, notes: string) => {
    setWorkspace((prev) => ({
      ...prev,
      ideas: prev.ideas.map((item) =>
        item.id === id
          ? { ...item, notes, updatedAt: new Date().toISOString() }
          : item
      ),
    }));
  }, []);

  const handleDeleteIdea = useCallback((id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      ideas: prev.ideas.filter((item) => item.id !== id),
    }));
  }, []);

  const handleOpenCopilot = useCallback((idea?: V2Idea | null) => {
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

  const copilotContext: V2CopilotContext = useMemo(
    () => ({
      screen: activeTab,
      screenTitle: copy.tabs[activeTab],
      niche: workspace.profile.niche,
      platform: workspace.profile.platform,
      tone: workspace.profile.tone,
      language: workspace.profile.language,
      activeIdea: copilotIdea,
    }),
    [activeTab, copilotIdea, copy.tabs, workspace.profile]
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
        className="min-h-screen bg-[#0D0E12] text-[#F5F6FA] cf-safe-top pb-28"
      >
        <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-3 pb-4">
          {activeTab === 'spark' && (
            <SparkScreen
              profile={workspace.profile}
              onOpenCopilot={() => handleOpenCopilot(null)}
              onQuickCaptureIdea={handleQuickCaptureIdea}
            />
          )}

          {activeTab === 'flow' && (
            <MyFlowScreen
              profile={workspace.profile}
              ideas={workspace.ideas}
              onGoToSpark={() => handleSelectTab('spark')}
              onOpenCopilot={(idea) => handleOpenCopilot(idea)}
              onUpdateIdeaStatus={handleUpdateIdeaStatus}
              onUpdateIdeaNotes={handleUpdateIdeaNotes}
              onDeleteIdea={handleDeleteIdea}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileScreen
              profile={workspace.profile}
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
        </main>

        <BottomNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          language={workspace.profile.language}
          flowCount={workspace.ideas.length}
        />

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
