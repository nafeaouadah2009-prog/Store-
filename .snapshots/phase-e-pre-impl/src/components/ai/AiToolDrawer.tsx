import React from 'react';
import type {
  ContentLanguage,
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
} from '../../types/creatorflow';
import type {
  AiContextScope,
  AiModelId,
  AiProviderStatus,
  AiToolId,
  AiUsageRecord,
} from '../../types/ai';
import { ModalDialog } from '../ui/ModalDialog';
import {
  AiToolkitPanel,
  type AiToolkitTransferPayload,
} from './AiToolkitPanel';

interface AiToolDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialToolId: AiToolId;
  initialProjectId: string | null;
  projects: Project[];
  ideas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  defaultScope: AiContextScope;
  preferredModel: AiModelId;
  defaultLanguage: ContentLanguage;
  defaultTone: string;
  providerStatus: AiProviderStatus | null;
  onRecordUsage: (record: AiUsageRecord) => void;
  onTransferResult: (payload: AiToolkitTransferPayload) => void;
  onNavigate: (page: PageId) => void;
}

export const AiToolDrawer: React.FC<AiToolDrawerProps> = ({
  isOpen,
  onClose,
  initialToolId,
  initialProjectId,
  projects,
  ideas,
  plannerItems,
  mediaAssets,
  defaultScope,
  preferredModel,
  defaultLanguage,
  defaultTone,
  providerStatus,
  onRecordUsage,
  onTransferResult,
  onNavigate,
}) => {
  return (
    <ModalDialog
      isOpen={isOpen}
      size="xl"
      title="CreatorFlow AI Toolkit"
      subtitle="Run any of the 20 shared Gemini-powered creator tools with optional scoped project context and send results directly into your studios."
      onClose={onClose}
    >
      <AiToolkitPanel
        projects={projects}
        ideas={ideas}
        plannerItems={plannerItems}
        mediaAssets={mediaAssets}
        initialToolId={initialToolId}
        initialProjectId={initialProjectId}
        defaultScope={defaultScope}
        preferredModel={preferredModel}
        defaultLanguage={defaultLanguage}
        defaultTone={defaultTone}
        providerStatus={providerStatus}
        onRecordUsage={onRecordUsage}
        onTransferResult={onTransferResult}
        onNavigate={(page) => {
          onClose();
          onNavigate(page);
        }}
        compact
      />
    </ModalDialog>
  );
};
