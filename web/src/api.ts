export type Result = 'trusted' | 'warning' | 'untrusted' | 'rejected';

export interface Reason {
  code: string;
  level: 'note' | 'warning' | 'untrusted';
  text: string;
}

export interface Check {
  at: string;
  result: Result;
  version: string;
  app_hash: string;
  tee_hash: string;
  reasons: Reason[];
}

export interface Firmware {
  version: string;
  app_hash: string;
  tee_hash: string;
  required_checks: string[];
  source?: 'device';
}

export interface Device {
  device_id: string;
  secure_boot: boolean;
  profile: string;
  kid: string;
  firmware: Firmware[];
  results: Check[];
}

export interface Overview {
  now: string;
  version?: string; // of the verifier, missing if it is older than this field
  dashboard_version: string;
  update: { dashboard: string; server: string }; // newer versions, empty if there is none
  devices: Device[];
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message.charAt(0).toUpperCase() + message.slice(1));
  }
}

// The admin token stays in this tab and is gone once it is closed.
const TOKEN = 'admin-token';
export const token = {
  get: () => sessionStorage.getItem(TOKEN) ?? '',
  set: (value: string) => (value ? sessionStorage.setItem(TOKEN, value) : sessionStorage.removeItem(TOKEN)),
};

async function call<T>(method: string, path: string, body?: object | Blob, auth = token.get()): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: auth ? { Authorization: `Bearer ${auth}` } : {},
      body: body instanceof Blob ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('The dashboard is not reachable.', 0);
  }
  const answer = await response.json().catch(() => ({ error: `Unexpected response (HTTP ${response.status})` }));
  if (!response.ok) throw new ApiError(answer.error, response.status);
  return answer;
}

export const api = {
  devices: () => call<Overview>('GET', 'devices'),
  login: (value: string) => call('POST', 'login', {}, value),
  enroll: (address: string, api_key: string, replace: boolean) =>
    call<{ device_id: string }>('POST', 'enroll', { address, api_key, replace }),
  check: (address: string, api_key: string) =>
    call<{ result: Result; reasons: Check['reasons'] }>('POST', 'check', { address, api_key }),
  learn: (address: string, api_key: string) => call('POST', 'learn', { address, api_key }),
  removeFirmware: (device_id: string, app_hash: string, tee_hash: string) =>
    call('DELETE', 'firmware', { device_id, app_hash, tee_hash }),
  firmware: (file: File, replace: boolean, device = '') =>
    call<Firmware & { device_id: string }>('POST', `firmware?${new URLSearchParams({ replace: replace ? '1' : '0', device })}`, file),
};
