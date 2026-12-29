import { Lightbulb, Trash2 } from 'lucide-preact';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { type Device, type Firmware, type Reason, api, token } from './api';
import { ago, clock, hint, latest, runs, stateOf } from './model';
import { Badge, Modal } from './ui';

const Hash = ({ value }: { value: string }) => <code class="font-mono text-xs" title={value}>{value.slice(0, 12)}</code>;

const Section = ({ title, children }: { title: string; children: ComponentChildren }) => (
  <section class="mt-6">
    <h3 class="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">{title}</h3>
    {children}
  </section>
);

const DOT: Record<Reason['level'], string> = { untrusted: 'bg-bad-fill', warning: 'bg-warn-fill', note: 'bg-off-fill' };

/** One allowed version. Removing it takes a second click. */
function Version({ device, firmware: f, onLogin, onRemoved }: { device: Device; firmware: Firmware; onLogin: () => void; onRemoved: () => void }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const last = latest(device);
  const running = last?.app_hash === f.app_hash && last.tee_hash === f.tee_hash;
  const remove = async () => {
    if (!token.get()) return onLogin();
    setBusy(true);
    setError('');
    try {
      await api.removeFirmware(device.device_id, f.app_hash, f.tee_hash);
      onRemoved();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <li class="rounded-lg border border-line p-3">
      <div class="flex items-center gap-3">
        <p class="mr-auto font-medium">ESPHome {f.version}</p>
        {running && <span class="text-xs text-accent">running now</span>}
        {!asking && (
          <button type="button" class="icon-btn -my-2 -mr-2" title="Remove this version" aria-label={`Remove ESPHome ${f.version}, app ${f.app_hash.slice(0, 12)}`}
            onClick={() => setAsking(true)}><Trash2 size={16} /></button>
        )}
      </div>
      <p class="mt-1 text-muted">App <Hash value={f.app_hash} /> · TEE <Hash value={f.tee_hash} /></p>
      <p class="text-xs text-muted">Checks: {f.required_checks.join(', ') || 'app and TEE only'}</p>
      {f.source === 'device' && <p class="text-xs text-muted">Taken from the device, not from a build file.</p>}
      {asking && (
        <div class="mt-3 border-t border-line pt-3">
          <p>
            {running ? 'The device is running this version. It will be “Not trusted” at its next check.'
              : device.firmware.length === 1 ? 'This is the only allowed version. Without it the device cannot be trusted.'
              : 'The device will no longer be trusted with this version.'}
          </p>
          {error && <p role="alert" class="mt-2 text-bad">{error}</p>}
          <div class="mt-3 flex justify-end gap-2">
            <button type="button" class="btn-secondary" onClick={() => (setAsking(false), setError(''))}>Keep</button>
            <button type="button" class="btn-primary" disabled={busy} onClick={remove}>Remove version</button>
          </div>
        </div>
      )}
    </li>
  );
}

export function DeviceDrawer({ device, now, onClose, onLogin, onChanged }: {
  device: Device; now: number; onClose: () => void; onLogin: () => void; onChanged: () => void;
}) {
  const last = latest(device);
  const hints = [...new Set(last?.reasons.map((r) => hint(r.code)).filter(Boolean))];
  return (
    <Modal drawer title={device.device_id} onClose={onClose}>
      <p class="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge state={stateOf(device)} />
        <span class="text-muted">{last ? `checked ${ago(last.at, now)}` : 'The first check is still pending.'}</span>
      </p>
      {device.results[0]?.result === 'rejected' && (
        <p class="mt-3 rounded-lg bg-raised p-3 text-muted">An invalid response arrived afterwards. It does not count, because anyone on the network can send one.</p>
      )}

      {last && (
        <Section title="Findings">
          {last.reasons.length === 0 && <p>Nothing to report.</p>}
          <ul class="space-y-2">
            {last.reasons.map((r) => (
              <li key={r.text} class="flex gap-2.5"><i class={`mt-1.5 size-2 shrink-0 rounded-full ${DOT[r.level]}`} />{r.text}</li>
            ))}
          </ul>
          {hints.map((h) => (
            <p key={h} class="mt-3 flex gap-2.5 rounded-lg bg-raised p-3"><Lightbulb size={16} class="mt-0.5 shrink-0 text-accent" aria-hidden="true" />{h}</p>
          ))}
        </Section>
      )}

      <Section title="History">
        {device.results.length === 0 && <p class="text-muted">No checks yet.</p>}
        <ol class="divide-y divide-line">
          {runs(device.results).slice(0, 8).map((run) => (
            <li key={run.last.at} class="py-2">
              <div class="flex flex-wrap items-center justify-between gap-x-3">
                <Badge state={run.last.result} />
                <span class="text-xs text-muted">{run.count > 1 ? `${run.count} ×, ${clock(run.first.at)} to ${clock(run.last.at)}` : clock(run.last.at)}</span>
              </div>
              {run.last.result !== 'warning' && run.last.reasons.map((r) => <p key={r.text} class="mt-0.5 pl-5.5 text-muted">{r.text}</p>)}
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Allowed firmware">
        {device.firmware.length === 0 && <p>None. Use “Add firmware”.</p>}
        {device.firmware.length > 1 && (
          <p class="mb-2 text-muted">
            {device.firmware.length} versions are allowed at the same time. When the update is done, remove the old one.
          </p>
        )}
        <ul class="space-y-2">
          {device.firmware.map((f) => (
            <Version key={f.app_hash + f.tee_hash} device={device} firmware={f} onLogin={onLogin} onRemoved={onChanged} />
          ))}
        </ul>
      </Section>

      <details class="mt-6 text-muted">
        <summary class="cursor-pointer font-medium">Technical details</summary>
        <dl class="mt-2 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
          <dt>Algorithm</dt><dd class="text-ink">{device.profile.endsWith('ps256-v1') ? 'PS256 (RSA)' : 'ES256 (P-256)'}</dd>
          <dt>Key</dt><dd class="text-ink"><Hash value={device.kid} /></dd>
          <dt>Secure Boot</dt><dd class="text-ink">{device.secure_boot ? 'confirmed when added' : 'off'}</dd>
        </dl>
      </details>
    </Modal>
  );
}
