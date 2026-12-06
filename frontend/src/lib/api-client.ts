import {
  ERROR_CODES,
  type ApiErrorResponse,
  type PaginationMeta,
  type PlanLimitDetailsDto,
} from '@/shared';
import { APP_CONFIG } from '@/constants';
import { useBillingStore } from '@/stores/billing-store';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function isPlanLimitDetails(details: unknown): details is PlanLimitDetailsDto {
  if (!details || typeof details !== 'object') {
    return false;
  }
  const candidate = details as Record<string, unknown>;
  return (
    typeof candidate['resource'] === 'string' &&
    typeof candidate['currentUsage'] === 'number' &&
    typeof candidate['limit'] === 'number'
  );
}

export interface ApiRequestOptions extends Omit<RequestInit, 'headers'> {
  token?: string | null;
  workspaceId?: string | null;
  headers?: Record<string, string>;
}

interface RawSuccessEnvelope {
  success: true;
  data: unknown;
  meta?: PaginationMeta;
}

type RawApiEnvelope = RawSuccessEnvelope | ApiErrorResponse;

async function performApiRequest(
  path: string,
  options: ApiRequestOptions = {},
): Promise<RawSuccessEnvelope | undefined> {
  const { token, workspaceId, headers = {}, ...init } = options;

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (token) {
    requestHeaders['Authorization'] = `Bearer ${token}`;
  }
  if (workspaceId) {
    requestHeaders['x-workspace-id'] = workspaceId;
  }

  const response = await fetch(`${APP_CONFIG.API_URL}${path}`, {
    ...init,
    headers: requestHeaders,
  });

  if (response.status === 204) {
    return undefined;
  }

  const body = (await response.json()) as RawApiEnvelope;
  if (!response.ok || !body.success) {
    const errorCode = !body.success ? body.error.code : 'HTTP_ERROR';
    const errorMessage = !body.success ? body.error.message : response.statusText;
    const errorDetails = !body.success ? body.error.details : undefined;
    if (errorCode === ERROR_CODES.PLAN_LIMIT_REACHED) {
      useBillingStore
        .getState()
        .openUpgradePrompt(errorMessage, isPlanLimitDetails(errorDetails) ? errorDetails : null);
    }
    throw new ApiClientError(response.status, errorCode, errorMessage, errorDetails);
  }

  return body;
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const body = await performApiRequest(path, options);
  if (!body) {
    return undefined as T;
  }
  return body.data as T;
}

export async function apiFetchVoid(path: string, options: ApiRequestOptions = {}): Promise<void> {
  await performApiRequest(path, options);
}

export async function apiFetchPaginated(
  path: string,
  options: ApiRequestOptions = {},
): Promise<{ items: unknown[]; meta: PaginationMeta }> {
  const body = await performApiRequest(path, options);
  if (!body?.meta || !Array.isArray(body.data)) {
    throw new ApiClientError(500, 'HTTP_ERROR', 'Missing paginated response');
  }
  return {
    items: body.data as unknown[],
    meta: body.meta,
  };
}
