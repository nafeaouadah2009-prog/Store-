import React from 'react';
import { Flame, Layers, User } from 'lucide-react';
import type { V2Language, V2TabId } from '../types';
import { getV2Copy } from '../i18n';

interface BottomNavProps {
  activeTab: V2TabId;
  onSelectTab: (tab: V2TabId) => void;
  language: V2Language;
  flowCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  language,
}) => {
  const copy = getV2Copy(language);

  const items: Array<{
    id: V2TabId;
    label: string;
    Icon: typeof Flame;
  }> = [
    { id: 'spark', label: copy.tabs.spark, Icon: Flame },
    { id: 'flow', label: copy.tabs.flow, Icon: Layers },
    { id: 'profile', label: copy.tabs.profile, Icon: User },
  ];

  return (
    <nav
      aria-label={language === 'ar' ? 'التنقل الرئيسي' : 'Primary navigation'}
      className="fixed bottom-0 inset-x-0 z-40 border-t border-[rgba(255,255,255,0.07)] bg-[rgba(13,14,18,0.88)] backdrop-blur-md cf-safe-bottom"
    >
      <div className="max-w-2xl mx-auto grid grid-cols-3 items-center px-3 pt-2">
        {items.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'text-[#FF5A36]'
                  : 'text-[#8E92A4] hover:text-[#F5F6FA]'
              }`}
            >
              <Icon
                className="h-5 w-5 shrink-0"
                strokeWidth={isActive ? 2.2 : 1.75}
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
