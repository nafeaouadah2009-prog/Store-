import React from 'react';
import {
  Accessibility,
  Globe,
  Monitor,
  Moon,
  Sliders,
  Sun,
} from 'lucide-react';
import type {
  AspectRatioOption,
  ContentLanguage,
  ContentPlatform,
  InterfaceLanguage,
  UserSettings,
} from '../../types/creatorflow';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import { useI18n } from '../../i18n';

interface WorkspacePreferencesSectionProps {
  formState: UserSettings;
  onChangeFormState: (updater: (prev: UserSettings) => UserSettings) => void;
}

export const WorkspacePreferencesSection: React.FC<WorkspacePreferencesSectionProps> = ({
  formState,
  onChangeFormState,
}) => {
  const { isRtl, setLocale } = useI18n();
  const currentTheme = formState.appearance.theme ?? 'dark';

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--cf-border-subtle)] pb-4">
        <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
          {isRtl ? 'تفضيلات مساحة العمل' : 'Workspace Preferences'}
        </h3>
        <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
          {isRtl
            ? 'خصّص المظهر واللغة العربية واتجاه الشاشة وصيغة التاريخ والوقت وإمكانية الوصول.'
            : 'Customize theme, Arabic RTL / English LTR direction, date & time formats, default studio views, and accessibility.'}
        </p>
      </div>

      {/* Theme Selector */}
      <div className="space-y-2.5">
        <label className="block text-xs font-semibold text-[var(--cf-text-primary)]">
          {isRtl ? 'مظهر الواجهة' : 'Interface Theme'}
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                id: 'dark',
                label: isRtl ? 'الوضع الداكن' : 'Dark Studio',
                desc: isRtl ? 'خلفية هادئة مريحة للتركيز والتحرير الطويل' : 'Calm charcoal-indigo workspace for focused editing',
                icon: <Moon className="h-4 w-4 text-[var(--cf-accent-text)]" />,
              },
              {
                id: 'light',
                label: isRtl ? 'الوضع الفاتح' : 'Light Mode',
                desc: isRtl ? 'تباين واضح ومشرق للعمل النهاري' : 'Crisp high-clarity daytime studio contrast',
                icon: <Sun className="h-4 w-4 text-[var(--cf-warning)]" />,
              },
              {
                id: 'system',
                label: isRtl ? 'حسب النظام' : 'System Theme',
                desc: isRtl ? 'يتبع تلقائياً وضع الجهاز أو المتصفح' : 'Automatically follows OS color scheme',
                icon: <Monitor className="h-4 w-4 text-[var(--cf-primary)]" />,
              },
            ] as const
          ).map((opt) => {
            const active = currentTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChangeFormState((prev) => ({
                    ...prev,
                    appearance: { ...prev.appearance, theme: opt.id },
                  }))
                }
                className={`p-3.5 rounded-[var(--cf-radius-md)] border text-start transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                  active
                    ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                    : 'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-default)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <div className="flex items-center gap-2">
                  {opt.icon}
                  <span className="text-xs font-semibold">{opt.label}</span>
                </div>
                <p className="text-[11px] text-[var(--cf-text-muted)] mt-1 leading-relaxed">
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Language, Direction, Date & Time */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
          <Globe className="h-4 w-4 text-[var(--cf-accent-text)]" />
          <span>
            {isRtl
              ? 'اللغة واتجاه العرض (RTL / LTR) والتنسيق الإقليمي'
              : 'Language, Direction (LTR / RTL) & Regional Formats'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pref-language" className={STUDIO_TOKENS.labelField}>
              {isRtl ? 'لغة الواجهة واتجاه التخطيط' : 'Interface Language & Layout Direction'}
            </label>
            <select
              id="pref-language"
              value={formState.localization.language}
              onChange={(e) => {
                const nextLang = e.target.value as InterfaceLanguage;
                setLocale(nextLang);
                onChangeFormState((prev) => ({
                  ...prev,
                  localization: {
                    ...prev.localization,
                    language: nextLang,
                  },
                  defaults: {
                    ...prev.defaults,
                    defaultLanguage: nextLang === 'ar-SA' ? 'Arabic' : 'English',
                  },
                }));
              }}
              className={STUDIO_TOKENS.inputField}
            >
              <option value="ar-SA">العربية (Arabic — RTL Layout)</option>
              <option value="en-US">English (LTR Layout)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-timezone" className={STUDIO_TOKENS.labelField}>
              Planning Timezone
            </label>
            <select
              id="pref-timezone"
              value={formState.localization.timezone}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  localization: { ...prev.localization, timezone: e.target.value },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              <option value="UTC-07:00 (Pacific Time)">UTC-07:00 (Pacific Time)</option>
              <option value="UTC-04:00 (Eastern Time)">UTC-04:00 (Eastern Time)</option>
              <option value="UTC+00:00 (London / GMT)">UTC+00:00 (London / GMT)</option>
              <option value="UTC+03:00 (Riyadh / AST)">UTC+03:00 (Riyadh / AST)</option>
              <option value="UTC+04:00 (Dubai / GST)">UTC+04:00 (Dubai / GST)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-date-format" className={STUDIO_TOKENS.labelField}>
              Date Format
            </label>
            <select
              id="pref-date-format"
              value={formState.localization.dateFormat}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  localization: {
                    ...prev.localization,
                    dateFormat: e.target.value as UserSettings['localization']['dateFormat'],
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-12)</option>
              <option value="MMM DD, YYYY">MMM DD, YYYY (Dec 12, 2026)</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY (12/12/2026)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-time-format" className={STUDIO_TOKENS.labelField}>
              Time Format
            </label>
            <select
              id="pref-time-format"
              value={formState.localization.timeFormat ?? '24h'}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  localization: {
                    ...prev.localization,
                    timeFormat: e.target.value as '12h' | '24h',
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              <option value="24h">24-hour (14:30)</option>
              <option value="12h">12-hour (2:30 PM)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-week-start" className={STUDIO_TOKENS.labelField}>
              Week Starting Day
            </label>
            <select
              id="pref-week-start"
              value={formState.localization.startWeekOnMonday ? 'monday' : 'sunday'}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  localization: {
                    ...prev.localization,
                    startWeekOnMonday: e.target.value === 'monday',
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              <option value="monday">Monday</option>
              <option value="sunday">Sunday</option>
            </select>
          </div>
        </div>
      </div>

      {/* Studio & Workspace Defaults */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
          <Sliders className="h-4 w-4 text-[var(--cf-accent-text)]" />
          <span>Default Studio Views &amp; Content Defaults</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="pref-default-platform" className={STUDIO_TOKENS.labelField}>
              Default Content Platform
            </label>
            <select
              id="pref-default-platform"
              value={formState.defaults.defaultPlatform}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  defaults: {
                    ...prev.defaults,
                    defaultPlatform: e.target.value as ContentPlatform,
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              {(
                ['YouTube', 'TikTok', 'Instagram', 'LinkedIn', 'X / Twitter', 'Newsletter', 'Podcast'] as ContentPlatform[]
              ).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pref-default-ratio" className={STUDIO_TOKENS.labelField}>
              Default Aspect Ratio
            </label>
            <select
              id="pref-default-ratio"
              value={formState.defaults.defaultAspectRatio}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  defaults: {
                    ...prev.defaults,
                    defaultAspectRatio: e.target.value as AspectRatioOption,
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              {(['16:9', '9:16', '1:1', '4:5'] as AspectRatioOption[]).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pref-content-lang" className={STUDIO_TOKENS.labelField}>
              Default Content Language
            </label>
            <select
              id="pref-content-lang"
              value={formState.defaults.defaultLanguage}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  defaults: {
                    ...prev.defaults,
                    defaultLanguage: e.target.value as ContentLanguage,
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              <option value="English">English</option>
              <option value="Arabic">Arabic (العربية)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-cal-view" className={STUDIO_TOKENS.labelField}>
              Default Calendar View
            </label>
            <select
              id="pref-cal-view"
              value={formState.defaults.defaultCalendarView ?? 'month'}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  defaults: {
                    ...prev.defaults,
                    defaultCalendarView: e.target.value as 'month' | 'week' | 'list',
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              <option value="month">Month Grid</option>
              <option value="week">Week Schedule</option>
              <option value="list">Agenda List</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-proj-view" className={STUDIO_TOKENS.labelField}>
              Default Project View
            </label>
            <select
              id="pref-proj-view"
              value={formState.defaults.defaultProjectView ?? 'grid'}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  defaults: {
                    ...prev.defaults,
                    defaultProjectView: e.target.value as 'grid' | 'list',
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              <option value="grid">Card Grid</option>
              <option value="list">Compact Table List</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-workspace-behavior" className={STUDIO_TOKENS.labelField}>
              Startup Workspace Behavior
            </label>
            <select
              id="pref-workspace-behavior"
              value={formState.defaults.defaultWorkspaceBehavior ?? 'resume-last'}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  defaults: {
                    ...prev.defaults,
                    defaultWorkspaceBehavior: e.target.value as
                      | 'resume-last'
                      | 'open-dashboard'
                      | 'open-projects',
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              <option value="resume-last">Resume Last Active Project</option>
              <option value="open-dashboard">Always Open Dashboard</option>
              <option value="open-projects">Always Open Projects</option>
            </select>
          </div>
        </div>
      </div>

      {/* Density, Glow & Accessibility */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
          <Accessibility className="h-4 w-4 text-[var(--cf-accent-text)]" />
          <span>Visual Density &amp; Accessibility Preferences</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pref-glow-intensity" className={STUDIO_TOKENS.labelField}>
              Ambient Glow Intensity
            </label>
            <select
              id="pref-glow-intensity"
              value={formState.appearance.glowIntensity}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  appearance: {
                    ...prev.appearance,
                    glowIntensity: e.target.value as 'subtle' | 'balanced' | 'vibrant',
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              <option value="subtle">Subtle (Focus)</option>
              <option value="balanced">Balanced (Default)</option>
              <option value="vibrant">Vibrant</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-density" className={STUDIO_TOKENS.labelField}>
              Layout Spacing Density
            </label>
            <select
              id="pref-density"
              value={formState.appearance.density}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  appearance: {
                    ...prev.appearance,
                    density: e.target.value as 'comfortable' | 'compact',
                  },
                }))
              }
              className={STUDIO_TOKENS.inputField}
            >
              <option value="comfortable">Comfortable Spacing</option>
              <option value="compact">Compact Density</option>
            </select>
          </div>
        </div>

        <div className="space-y-2.5">
          {[
            {
              key: 'reducedMotion' as const,
              title: 'Reduce Interface Motion',
              desc: 'Disables animations and transitions across studio screens.',
            },
            {
              key: 'highContrastFocus' as const,
              title: 'Enhanced High-Contrast Keyboard Focus Rings',
              desc: 'Increases focus ring visibility when navigating via keyboard.',
            },
            {
              key: 'largerText' as const,
              title: 'Larger Reading Text Scale',
              desc: 'Slightly scales base workspace readability for long editing sessions.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-4 p-3 min-h-[52px] rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] hover:border-[var(--cf-border-default)] transition-colors cursor-pointer"
            >
              <div>
                <p className="text-xs font-semibold text-[var(--cf-text-primary)]">{item.title}</p>
                <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5 leading-relaxed">
                  {item.desc}
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(formState.appearance[item.key])}
                onChange={(e) =>
                  onChangeFormState((prev) => ({
                    ...prev,
                    appearance: { ...prev.appearance, [item.key]: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[var(--cf-primary)] rounded cursor-pointer shrink-0"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};
