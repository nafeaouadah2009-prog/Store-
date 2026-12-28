import React from 'react';
import {
  CheckCircle2,
  Cloud,
  Cpu,
  Database,
  HardDrive,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { CREATORFLOW_APP_VERSION } from '../../utils/settingsDataControlUtils';
import { getAppwriteConfigStatus } from '../../lib/appwriteClient';

export const AboutSection: React.FC = () => {
  const appwrite = getAppwriteConfigStatus();

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--cf-border-subtle)] pb-4">
        <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
          About CreatorFlow
        </h3>
        <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
          End-to-end visual and editorial production workspace built for independent creators and media teams.
        </p>
      </div>

      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-lg font-bold text-[var(--cf-text-primary)] tracking-tight">
              CreatorFlow Studio
            </h4>
            <p className="text-xs text-[var(--cf-text-muted)]">
              Account, Cloud Settings &amp; Data Control Center
            </p>
          </div>
          <span className="font-mono text-xs px-2.5 py-1 rounded-[var(--cf-radius-sm)] bg-[var(--cf-primary-soft)] border border-[var(--cf-primary-border)] text-[var(--cf-primary-text)] tabular-nums">
            v{CREATORFLOW_APP_VERSION}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--cf-text-primary)]">
              <Database className="h-4 w-4 text-[var(--cf-accent-text)]" />
              <span>Appwrite Cloud Backend</span>
            </div>
            <p className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
              Database:{' '}
              <code className="font-mono text-[var(--cf-text-primary)]">{appwrite.databaseId}</code>{' '}
              (13 owner-scoped TablesDB tables including{' '}
              <code className="font-mono text-[var(--cf-text-primary)]">analytics_records</code>).
            </p>
          </div>

          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--cf-text-primary)]">
              <HardDrive className="h-4 w-4 text-[var(--cf-primary)]" />
              <span>Private Media Storage &amp; Guest Mode</span>
            </div>
            <p className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
              Storage bucket:{' '}
              <code className="font-mono text-[var(--cf-text-primary)]">{appwrite.bucketId}</code> · Local guest storage key:{' '}
              <code className="font-mono text-[var(--cf-text-primary)]">creatorflow_workspace_v2</code>.
            </p>
          </div>

          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--cf-text-primary)]">
              <Cpu className="h-4 w-4 text-[var(--cf-accent-text)]" />
              <span>Server-Side AI Infrastructure</span>
            </div>
            <p className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
              Centralized Google Gemini SDK proxy routes with rate limiting, structured schemas, and zero browser API key exposure.
            </p>
          </div>

          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--cf-text-primary)]">
              <Layers className="h-4 w-4 text-[var(--cf-success)]" />
              <span>Integrated Creator Modules</span>
            </div>
            <p className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
              Dashboard, Projects, Productivity Hub, Idea Lab, Planner &amp; Calendar, Script Studio, Video Studio, Design Studio, Media Library, Publish Center, Analytics Lab, Templates, AI Assistant, and Settings Center.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-2.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[var(--cf-text-primary)]">
          <ShieldCheck className="h-4 w-4 text-[var(--cf-success)]" />
          <span>Data Safety &amp; Architectural Principles</span>
        </div>
        <ul className="space-y-1.5 text-[11px] text-[var(--cf-text-secondary)]">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cf-success)] shrink-0 mt-0.5" />
            <span>
              Guest Mode works offline-first and is never wiped during sign-in, sign-out, or sync failures.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cf-success)] shrink-0 mt-0.5" />
            <span>
              Every cloud row and storage file is verified against the authenticated Appwrite user ID.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Cloud className="h-3.5 w-3.5 text-[var(--cf-accent-text)] shrink-0 mt-0.5" />
            <span>
              Connection indicators, AI availability, and storage sizes reflect real backend responses—never placeholder metrics.
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
};
