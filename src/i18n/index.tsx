import React, { createContext, useContext, useMemo } from 'react';
import type { InterfaceLanguage, ProjectStatus, WorkflowStage } from '../types/creatorflow';
import { arDictionary } from './ar';
import { enDictionary } from './en';
import type { TranslationDictionary } from './types';

export type { TranslationDictionary } from './types';
export { arDictionary, enDictionary };

interface LocaleContextValue {
  locale: InterfaceLanguage;
  isRtl: boolean;
  dir: 'rtl' | 'ltr';
  dict: TranslationDictionary;
  setLocale: (next: InterfaceLanguage) => void;
  formatDate: (isoDate: string, options?: Intl.DateTimeFormatOptions) => string;
  formatNumber: (value: number) => string;
  getGreeting: () => string;
  getStageLabel: (stage: WorkflowStage, short?: boolean) => string;
  getStatusLabel: (status: ProjectStatus) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export interface LocaleProviderProps {
  locale: InterfaceLanguage;
  onChangeLocale: (next: InterfaceLanguage) => void;
  children: React.ReactNode;
}

export function getDictionary(locale: InterfaceLanguage): TranslationDictionary {
  return locale === 'ar-SA' ? arDictionary : enDictionary;
}

export function formatLocalizedDate(
  isoDate: string,
  locale: InterfaceLanguage,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!isoDate) return '';
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  const date =
    parts.length === 3 && !parts.some((n) => Number.isNaN(n))
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  try {
    return new Intl.DateTimeFormat(
      locale === 'ar-SA' ? 'ar-SA-u-nu-latn' : 'en-US',
      options || {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }
    ).format(date);
  } catch {
    return isoDate;
  }
}

export function formatLocalizedNumber(
  value: number,
  locale: InterfaceLanguage
): string {
  try {
    return new Intl.NumberFormat(
      locale === 'ar-SA' ? 'ar-SA-u-nu-latn' : 'en-US'
    ).format(value);
  } catch {
    return String(value);
  }
}

export const LocaleProvider: React.FC<LocaleProviderProps> = ({
  locale,
  onChangeLocale,
  children,
}) => {
  const value = useMemo<LocaleContextValue>(() => {
    const isRtl = locale === 'ar-SA';
    const dict = getDictionary(locale);

    return {
      locale,
      isRtl,
      dir: isRtl ? 'rtl' : 'ltr',
      dict,
      setLocale: onChangeLocale,
      formatDate: (isoDate, options) => formatLocalizedDate(isoDate, locale, options),
      formatNumber: (num) => formatLocalizedNumber(num, locale),
      getGreeting: () => {
        const hour = new Date().getHours();
        if (hour < 12) return dict.dashboard.greetingMorning;
        if (hour < 18) return dict.dashboard.greetingAfternoon;
        return dict.dashboard.greetingEvening;
      },
      getStageLabel: (stage, short = false) =>
        short ? dict.stages[stage].shortTitle : dict.stages[stage].title,
      getStatusLabel: (status) => {
        switch (status) {
          case 'Published':
            return dict.status.published;
          case 'Ready to Publish':
            return dict.status.readyToPublish;
          case 'In Progress':
            return dict.status.inProgress;
          default:
            return dict.status.draft;
        }
      },
    };
  }, [locale, onChangeLocale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

export function useI18n(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (ctx) return ctx;
  const dict = arDictionary;
  return {
    locale: 'ar-SA',
    isRtl: true,
    dir: 'rtl',
    dict,
    setLocale: () => {},
    formatDate: (isoDate, options) => formatLocalizedDate(isoDate, 'ar-SA', options),
    formatNumber: (num) => formatLocalizedNumber(num, 'ar-SA'),
    getGreeting: () => dict.dashboard.greetingMorning,
    getStageLabel: (stage, short = false) =>
      short ? dict.stages[stage].shortTitle : dict.stages[stage].title,
    getStatusLabel: (status) => {
      switch (status) {
        case 'Published':
          return dict.status.published;
        case 'Ready to Publish':
          return dict.status.readyToPublish;
        case 'In Progress':
          return dict.status.inProgress;
        default:
          return dict.status.draft;
      }
    },
  };
}
