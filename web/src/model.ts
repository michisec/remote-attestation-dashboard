import type { Check, Device, Result } from './api';

/** Latest real result. Anyone on the network can send rejected tokens, they say nothing about the device. */
export const latest = (d: Device) => d.results.find((r) => r.result !== 'rejected');

export type State = Result | 'none';

/** Short words that need no prior knowledge. */
export const RESULT: Record<State, string> = {
  trusted: 'Trusted',
  warning: 'Limited',
  untrusted: 'Not trusted',
  rejected: 'Response rejected',
  none: 'Never checked',
};

/** What the result means for the user, in one sentence. */
export const MEANING: Record<State, string> = {
  trusted: 'Runs exactly the software you allowed.',
  warning: 'Genuine, but not fully secured.',
  untrusted: 'Do not rely on this device until the findings are resolved.',
  rejected: 'A rejected response does not count, because anyone on the network can send one.',
  none: 'The first check is still pending.',
};

const ORDER: State[] = ['untrusted', 'none', 'warning', 'trusted'];
export const stateOf = (d: Device): State => latest(d)?.result ?? 'none';
export const byUrgency = (a: Device, b: Device) =>
  ORDER.indexOf(stateOf(a)) - ORDER.indexOf(stateOf(b)) || a.device_id.localeCompare(b.device_id);

export function headline(devices: Device[]): { state: State; title: string; text: string } {
  const count = (s: State) => devices.filter((d) => stateOf(d) === s);
  const bad = count('untrusted');
  if (bad.length === 1)
    return { state: 'untrusted', title: `${bad[0].device_id} needs your attention`, text: latest(bad[0])!.reasons.map((r) => `${r.text}.`)[0] ?? '' };
  if (bad.length > 1)
    return { state: 'untrusted', title: `${bad.length} devices need your attention`, text: `${bad.map((d) => d.device_id).join(', ')}.` };
  const open = count('none').length;
  const suffix = open ? `${open === 1 ? 'One device has' : `${open} devices have`} never been checked.` : '';
  if (open === devices.length) return { state: 'none', title: 'No checks yet', text: 'The result shows up here once a device has been checked.' };
  const soft = count('warning').length;
  if (soft)
    return {
      state: 'warning',
      title: 'No tampering found',
      text: `${soft === 1 ? 'One device is' : `${soft} devices are`} genuine but not fully secured. ${suffix}`.trim(),
    };
  return open
    ? { state: 'none', title: 'All checked devices are trusted', text: suffix }
    : { state: 'trusted', title: 'Everything is fine', text: 'Every device runs exactly the software you allowed.' };
}

/** What to do about a finding, by the code of the verifier. */
const UPDATE = 'Did you just update the device? Then add the new firmware. If not, disconnect it from the network.';
const HINTS: Record<string, string> = {
  unknown_app: UPDATE,
  unknown_tee: UPDATE,
  unknown_firmware: UPDATE,
  unknown_combination: UPDATE,
  unknown_key: 'Was the flash erased? Then add the device again and replace its key.',
  check_failed: 'The software was modified while running. Disconnect the device and flash it again.',
  violation: 'The software was modified while running. Disconnect the device and flash it again.',
  secure_boot_off: 'Secure Boot can only be enabled when the device is first set up.',
  key_storage: 'Fine for test devices. For permanent use, build the firmware in release mode.',
  reference_from_device: 'Only changes after that are noticed.',
};
export const hint = (code: string) => HINTS[code];

const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
export function ago(at: string, now: number): string {
  const seconds = Math.max(0, (now - Date.parse(at)) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return format.format(-Math.floor(seconds / 60), 'minute');
  if (seconds < 172800) return format.format(-Math.floor(seconds / 3600), 'hour');
  return format.format(-Math.floor(seconds / 86400), 'day');
}
export const clock = (at: string) =>
  new Date(at).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export interface Run {
  first: Check; // oldest
  last: Check; // newest
  count: number;
}
/** Groups consecutive equal results. Input and output: newest first. */
export function runs(results: Check[]): Run[] {
  const key = (c: Check) => [c.result, c.app_hash, c.tee_hash, ...c.reasons.map((r) => r.text)].join('|');
  const out: Run[] = [];
  for (const check of results) {
    const run = out.at(-1);
    if (run && key(run.first) === key(check)) {
      run.first = check;
      run.count++;
    } else out.push({ first: check, last: check, count: 1 });
  }
  return out;
}
