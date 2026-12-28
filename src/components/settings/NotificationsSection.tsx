import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  Info,
} from 'lucide-react';
import type { UserSettings } from '../../types/creatorflow';
import {
  getBrowserNotificationState,
  requestBrowserNotificationPermission,
  type BrowserNotificationState,
} from '../../utils/settingsDataControlUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface NotificationsSectionProps {
  formState: UserSettings;
  onChangeFormState: (updater: (prev: UserSettings) => UserSettings) => void;
  onStatusMessage: (msg: string, tone?: 'success' | 'error') => void;
}

export const NotificationsSection: React.FC<NotificationsSectionProps> = ({
  formState,
  onChangeFormState,
  onStatusMessage,
}) => {
  const [browserPerm, setBrowserPerm] = useState<BrowserNotificationState>(() =>
    getBrowserNotificationState()
  );

  const handleRequestBrowserPermission = async () => {
    const next = await requestBrowserNotificationPermission();
    setBrowserPerm(next);
    if (next === 'granted') {
      onChangeFormState((prev) => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          browserNotificationsEnabled: true,
        },
      }));
      onStatusMessage(
        'Browser notifications permission granted. Save Changes to persist preference.'
      );
    } else if (next === 'denied') {
      onChangeFormState((prev) => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          browserNotificationsEnabled: false,
        },
      }));
      onStatusMessage(
        'Browser notification permission was denied. In-app alerts remain active; re-enable in browser site settings if needed.',
        'error'
      );
    } else {
      onStatusMessage('Browser Notifications API is not supported in this browser.', 'error');
    }
  };

  const categories: Array<{
    key:
      | 'plannerReminders'
      | 'publishingReminders'
      | 'reviewRequests'
      | 'projectUpdates'
      | 'syncWarnings'
      | 'aiErrors';
    title: string;
    desc: string;
    channel: string;
  }> = [
    {
      key: 'plannerReminders',
      title: 'Planner Reminders',
      desc: 'In-app reminders for upcoming planned content calendar slots.',
      channel: 'In-App Banner & Optional Browser Notification',
    },
    {
      key: 'publishingReminders',
      title: 'Publishing Reminders',
      desc: 'Alerts when scheduled posts approach their target publication date.',
      channel: 'In-App Banner & Optional Browser Notification',
    },
    {
      key: 'reviewRequests',
      title: 'Review Requests & Approval Status',
      desc: 'Notifications when items enter Review Center or need revisions.',
      channel: 'In-App Workspace Alert',
    },
    {
      key: 'projectUpdates',
      title: 'Project Updates & Stage Milestones',
      desc: 'Subtle studio feedback when advancing workflow stages or completing drafts.',
      channel: 'In-App Toast',
    },
    {
      key: 'syncWarnings',
      title: 'Cloud Synchronization Warnings',
      desc: 'Immediate alerts if Appwrite sync fails or conflicts require your review.',
      channel: 'In-App Alert Banner',
    },
    {
      key: 'aiErrors',
      title: 'AI Operation Errors & Rate-Limit Warnings',
      desc: 'Clear notices when Gemini API is unconfigured, rate-limited, or returns an error.',
      channel: 'In-App Alert Banner',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--cf-border-subtle)] pb-4">
        <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
          Notification Preferences
        </h3>
        <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
          Control in-app studio notifications and optional native browser notifications. Background push notifications and automated email digests are not active without external messaging infrastructure.
        </p>
      </div>

      {/* Real Browser Notification Channel Card */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          {browserPerm === 'granted' ? (
            <CheckCircle2 className="h-5 w-5 text-[var(--cf-success)] shrink-0 mt-0.5" />
          ) : browserPerm === 'denied' ? (
            <BellOff className="h-5 w-5 text-[var(--cf-danger)] shrink-0 mt-0.5" />
          ) : (
            <Bell className="h-5 w-5 text-[var(--cf-accent-text)] shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--cf-text-primary)]">
              Browser Notification Channel — Status:{' '}
              <span
                className={
                  browserPerm === 'granted'
                    ? 'text-[var(--cf-success-text)]'
                    : browserPerm === 'denied'
                    ? 'text-[var(--cf-danger-text)]'
                    : 'text-[var(--cf-accent-text)]'
                }
              >
                {browserPerm === 'granted'
                  ? 'Permission Granted'
                  : browserPerm === 'denied'
                  ? 'Blocked by Browser'
                  : browserPerm === 'unsupported'
                  ? 'Unsupported in This Browser'
                  : 'Not Requested Yet'}
              </span>
            </p>
            <p className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
              {browserPerm === 'denied'
                ? 'Notifications are blocked in your browser settings for this site. CreatorFlow respects this denial and falls back cleanly to in-app notices.'
                : browserPerm === 'unsupported'
                ? 'This browser environment does not expose the Notification API. All enabled categories remain active as in-app banners.'
                : 'Optionally allow native browser notifications while CreatorFlow is open in your browser.'}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {browserPerm === 'default' && (
            <button
              type="button"
              onClick={() => void handleRequestBrowserPermission()}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Bell className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
              <span>Request Permission</span>
            </button>
          )}
          {browserPerm === 'granted' && (
            <label className="inline-flex items-center gap-2 min-h-[40px] text-xs text-[var(--cf-text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(formState.notifications.browserNotificationsEnabled)}
                onChange={(e) =>
                  onChangeFormState((prev) => ({
                    ...prev,
                    notifications: {
                      ...prev.notifications,
                      browserNotificationsEnabled: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 accent-[var(--cf-primary)] cursor-pointer"
              />
              <span>Enable Browser Alerts</span>
            </label>
          )}
        </div>
      </div>

      {/* Category Toggles */}
      <div className="space-y-2.5">
        {categories.map((cat) => (
          <label
            key={cat.key}
            className="flex items-center justify-between gap-4 p-3.5 min-h-[56px] rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] hover:border-[var(--cf-border-default)] transition-colors cursor-pointer"
          >
            <div>
              <p className="text-xs font-semibold text-[var(--cf-text-primary)]">{cat.title}</p>
              <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5 leading-relaxed">
                {cat.desc}
              </p>
              <p className="text-[10px] font-mono text-[var(--cf-accent-text)] mt-1">
                Channel: {cat.channel}
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(formState.notifications[cat.key] ?? true)}
              onChange={(e) =>
                onChangeFormState((prev) => ({
                  ...prev,
                  notifications: {
                    ...prev.notifications,
                    [cat.key]: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 accent-[var(--cf-primary)] rounded cursor-pointer shrink-0"
            />
          </label>
        ))}
      </div>

      {/* Honest Unavailable Channels Disclosure */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3.5 text-[11px] flex items-start gap-2.5">
        <AlertTriangle className="h-4 w-4 text-[var(--cf-warning)] shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-[var(--cf-warning-text)]">
            Unavailable Channels (Not Simulated)
          </p>
          <p className="text-[var(--cf-text-secondary)] mt-0.5 leading-relaxed">
            Background Web Push (VAPID / Service Worker) and automated email digests require server push keys and an Appwrite Messaging SMTP/provider setup. CreatorFlow does not simulate fake push notifications.
          </p>
        </div>
      </div>

      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3 text-[11px] text-[var(--cf-text-muted)] flex items-center gap-2">
        <Info className="h-3.5 w-3.5 text-[var(--cf-accent-text)] shrink-0" />
        <span>
          Notification preferences persist locally in Guest Mode and synchronize to Appwrite{' '}
          <code className="font-mono text-[var(--cf-text-primary)]">user_settings</code> when signed in.
        </span>
      </div>
    </div>
  );
};
