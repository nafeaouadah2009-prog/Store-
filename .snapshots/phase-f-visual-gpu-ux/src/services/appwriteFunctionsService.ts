import { ExecutionMethod, type Models } from 'appwrite';
import {
  APPWRITE_IDS,
  appwriteAccount,
  appwriteFunctions,
  getAppwriteConfigStatus,
} from '../lib/appwriteClient';
import {
  requireAuthenticatedUser,
  type AccountClientLike,
} from './appwriteAuthService';

export interface FunctionsLike {
  createExecution(params: {
    functionId: string;
    body?: string;
    async?: boolean;
    xpath?: string;
    method?: ExecutionMethod;
  }): Promise<Models.Execution>;
  getExecution(params: {
    functionId: string;
    executionId: string;
  }): Promise<Models.Execution>;
}

export interface RenderWorkerResponse {
  ok: boolean;
  mp4Encoded?: boolean;
  manifestFileId?: string;
  renderJob?: Record<string, unknown>;
  message?: string;
  error?: string;
}

export function createAppwriteFunctionsService(deps?: {
  functions?: FunctionsLike | null;
  account?: AccountClientLike | null;
  renderFunctionId?: string;
}) {
  const getFunctions = (): FunctionsLike | null =>
    deps?.functions !== undefined ? deps.functions : appwriteFunctions;

  const getAccount = (): AccountClientLike | null =>
    deps?.account !== undefined ? deps.account : appwriteAccount;

  const getFunctionId = (): string =>
    deps?.renderFunctionId !== undefined
      ? deps.renderFunctionId
      : APPWRITE_IDS.renderFunctionId;

  async function executeRenderWorker(params: {
    projectId: string;
    renderJobId?: string;
    action: 'prepare-manifest' | 'render-mp4';
    resolution: string;
    durationSec: number;
    specSnapshot: Record<string, unknown>;
  }): Promise<RenderWorkerResponse> {
    await requireAuthenticatedUser(getAccount());

    const fnService = getFunctions();
    const functionId = getFunctionId();

    if (!fnService || !functionId) {
      throw new Error(
        `Appwrite Function ID (VITE_APPWRITE_RENDER_FUNCTION_ID) is not configured. ${getAppwriteConfigStatus().diagnosticMessage}`
      );
    }

    const execution = await fnService.createExecution({
      functionId,
      body: JSON.stringify(params),
      async: false,
      xpath: '/',
      method: ExecutionMethod.POST,
    });

    let parsed: RenderWorkerResponse = { ok: false };
    if (execution.responseBody) {
      try {
        parsed = JSON.parse(execution.responseBody) as RenderWorkerResponse;
      } catch {
        parsed = {
          ok: execution.responseStatusCode >= 200 && execution.responseStatusCode < 300,
          message: execution.responseBody,
        };
      }
    }

    if (execution.status === 'failed' || !parsed.ok) {
      throw new Error(
        parsed.error ||
          execution.errors ||
          `Render worker execution failed with status ${execution.responseStatusCode}.`
      );
    }

    return parsed;
  }

  return {
    executeRenderWorker,
  };
}

export const appwriteFunctionsService = createAppwriteFunctionsService();
