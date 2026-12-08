import type {
  ApiErrorBody,
  ErrorCode,
  GuessResponse,
  ShareResponse,
  StateResponse,
  TodayResponse,
} from '../../shared/api';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: ErrorCode | 'NETWORK',
    readonly httpStatus: number
  ) {
    super(message);
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError('Network error. Check your connection.', 'NETWORK', 0);
  }
  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    // fall through
  }
  const err = json as Partial<ApiErrorBody> | null;
  if (!res.ok || err?.status === 'error') {
    throw new ApiError(
      err?.message ?? `Request failed (${res.status})`,
      err?.code ?? 'INTERNAL',
      res.status
    );
  }
  return json as T;
}

export interface Api {
  today(): Promise<TodayResponse>;
  start(): Promise<StateResponse>;
  skip(): Promise<StateResponse>;
  guess(word: string): Promise<GuessResponse>;
  share(): Promise<ShareResponse>;
}

export const httpApi: Api = {
  today: () => request('/api/day/today'),
  start: () => request('/api/day/start', {}),
  skip: () => request('/api/day/skip', {}),
  guess: (guess) => request('/api/day/guess', { guess }),
  share: () => request('/api/day/share', {}),
};
