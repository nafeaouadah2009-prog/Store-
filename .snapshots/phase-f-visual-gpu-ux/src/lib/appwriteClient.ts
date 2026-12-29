import {
  Account,
  Client,
  Functions,
  Storage,
  TablesDB,
} from 'appwrite';

export interface AppwriteAuthUser {
  $id: string;
  email: string;
  name: string;
  emailVerification: boolean;
  registration: string;
  status: boolean;
}

const DEFAULT_APPWRITE_ENDPOINT = 'https://fra.cloud.appwrite.io/v1';
const DEFAULT_APPWRITE_PROJECT_ID = '6afc688a003b464d1a91';
const DEFAULT_APPWRITE_DATABASE_ID = 'creatorflow_db';
const DEFAULT_APPWRITE_BUCKET_ID = 'creatorflow_media';

const PLACEHOLDER_VALUES = new Set([
  'MY_APPWRITE_ENDPOINT',
  'MY_APPWRITE_PROJECT_ID',
  'YOUR_APPWRITE_ENDPOINT',
  'YOUR_APPWRITE_PROJECT_ID',
  'https://cloud.appwrite.io/v1_PLACEHOLDER',
  '<project-id>',
]);

function isValidEndpointUrl(value: string): boolean {
  if (!value || PLACEHOLDER_VALUES.has(value) || value.includes('<')) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function isValidResourceId(value: string): boolean {
  if (!value || PLACEHOLDER_VALUES.has(value) || value.includes('<')) return false;
  if (value.startsWith('standard_') || value.length > 36) return false;
  return /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(value);
}

const envEndpointCandidate = (import.meta.env.VITE_APPWRITE_ENDPOINT ?? '').trim();
const envProjectCandidate = (import.meta.env.VITE_APPWRITE_PROJECT_ID ?? '').trim();
const envDatabaseCandidate = (import.meta.env.VITE_APPWRITE_DATABASE_ID ?? '').trim();
const envBucketCandidate = (import.meta.env.VITE_APPWRITE_BUCKET_ID ?? '').trim();
const envFunctionCandidate = (import.meta.env.VITE_APPWRITE_RENDER_FUNCTION_ID ?? '').trim();

const rawEndpoint = isValidEndpointUrl(envEndpointCandidate)
  ? envEndpointCandidate
  : DEFAULT_APPWRITE_ENDPOINT;
const rawProjectId = isValidResourceId(envProjectCandidate)
  ? envProjectCandidate
  : DEFAULT_APPWRITE_PROJECT_ID;
const rawDatabaseId = isValidResourceId(envDatabaseCandidate)
  ? envDatabaseCandidate
  : DEFAULT_APPWRITE_DATABASE_ID;
const rawBucketId = isValidResourceId(envBucketCandidate)
  ? envBucketCandidate
  : DEFAULT_APPWRITE_BUCKET_ID;
const rawRenderFunctionId = isValidResourceId(envFunctionCandidate)
  ? envFunctionCandidate
  : '';
const rawRedirectUrl = (import.meta.env.VITE_AUTH_REDIRECT_URL ?? '').trim();

export function isRunningInEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function getValidatedAuthRedirectUrl(): {
  url: string | null;
  source: 'env' | 'origin' | 'invalid';
} {
  const candidate =
    rawRedirectUrl ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : '');

  if (!candidate) {
    return { url: null, source: 'invalid' };
  }

  try {
    const parsed = new URL(candidate);
    const isLocalhost =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLocalhost)) {
      return {
        url: parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname),
        source: rawRedirectUrl ? 'env' : 'origin',
      };
    }
  } catch {
    // Fall through to invalid
  }

  return { url: null, source: 'invalid' };
}

export interface AppwriteConfigStatus {
  isConfigured: boolean;
  missingVars: (
    | 'VITE_APPWRITE_ENDPOINT'
    | 'VITE_APPWRITE_PROJECT_ID'
    | 'VITE_APPWRITE_DATABASE_ID'
    | 'VITE_APPWRITE_BUCKET_ID'
  )[];
  endpoint: string | null;
  projectId: string | null;
  databaseId: string;
  bucketId: string;
  renderFunctionId: string | null;
  redirectUrl: string | null;
  diagnosticMessage: string;
}

export const APPWRITE_IDS = {
  endpoint: isValidEndpointUrl(rawEndpoint) ? rawEndpoint.replace(/\/+$/, '') : '',
  projectId: isValidResourceId(rawProjectId) ? rawProjectId : '',
  databaseId: rawDatabaseId,
  bucketId: rawBucketId,
  renderFunctionId: rawRenderFunctionId,
};

export function getAppwriteConfigStatus(overrides?: {
  endpoint?: string;
  projectId?: string;
  databaseId?: string;
  bucketId?: string;
}): AppwriteConfigStatus {
  const effEndpoint = overrides?.endpoint !== undefined ? overrides.endpoint : rawEndpoint;
  const effProjectId = overrides?.projectId !== undefined ? overrides.projectId : rawProjectId;
  const effDatabaseId = overrides?.databaseId !== undefined ? overrides.databaseId : rawDatabaseId;
  const effBucketId = overrides?.bucketId !== undefined ? overrides.bucketId : rawBucketId;

  const missingVars: AppwriteConfigStatus['missingVars'] = [];

  if (!isValidEndpointUrl(effEndpoint)) {
    missingVars.push('VITE_APPWRITE_ENDPOINT');
  }
  if (!isValidResourceId(effProjectId)) {
    missingVars.push('VITE_APPWRITE_PROJECT_ID');
  }
  if (!isValidResourceId(effDatabaseId)) {
    missingVars.push('VITE_APPWRITE_DATABASE_ID');
  }
  if (!isValidResourceId(effBucketId)) {
    missingVars.push('VITE_APPWRITE_BUCKET_ID');
  }

  const isConfigured =
    isValidEndpointUrl(effEndpoint) &&
    isValidResourceId(effProjectId) &&
    isValidResourceId(effDatabaseId) &&
    isValidResourceId(effBucketId);

  const { url: redirectUrl } = getValidatedAuthRedirectUrl();

  return {
    isConfigured,
    missingVars,
    endpoint: isValidEndpointUrl(effEndpoint) ? effEndpoint.replace(/\/+$/, '') : null,
    projectId: isValidResourceId(effProjectId) ? effProjectId : null,
    databaseId: effDatabaseId,
    bucketId: effBucketId,
    renderFunctionId: isValidResourceId(rawRenderFunctionId) ? rawRenderFunctionId : null,
    redirectUrl,
    diagnosticMessage: isConfigured
      ? 'Appwrite Cloud environment variables are configured.'
      : `Appwrite Cloud is not configured (${missingVars.join(', ')}). Guest Mode remains fully functional with local browser storage (creatorflow_workspace_v2).`,
  };
}

const initialStatus = getAppwriteConfigStatus();

export const appwriteClient: Client | null =
  initialStatus.isConfigured && initialStatus.endpoint && initialStatus.projectId
    ? new Client()
        .setEndpoint(initialStatus.endpoint)
        .setProject(initialStatus.projectId)
    : null;

export const appwriteAccount: Account | null = appwriteClient
  ? new Account(appwriteClient)
  : null;

export const appwriteTablesDB: TablesDB | null = appwriteClient
  ? new TablesDB(appwriteClient)
  : null;

export const appwriteStorage: Storage | null = appwriteClient
  ? new Storage(appwriteClient)
  : null;

export const appwriteFunctions: Functions | null = appwriteClient
  ? new Functions(appwriteClient)
  : null;
