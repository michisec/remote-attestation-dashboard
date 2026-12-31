import { Package, Trash2 } from 'lucide-preact';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { type Device, type Firmware, type Reason, api, token } from './api';
import { MEANING, RESULT, type Run, type State, ago, clock, hint, latest, runs, stateOf } from './model';
import { List, Row, Section } from './Row';
import { Badge, ICON, Modal, TEXT } from './ui';

const Hash = ({ value }: { value: string }) => <code class="font-mono text-xs" title={value}>{value.slice(0, 12)}</code>;

const Facts = ({ facts }: { facts: [string, ComponentChildren][] }) => (
  <dl class="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
    {facts.map(([name, value]) => <><dt>{name}</dt><dd class="text-ink">{value}</dd></>)}
  </dl>
);

function StateIcon({ state }: { state: State }) {
  const Icon = ICON[state];
  return <Icon size={16} class={TEXT[state]} />;
}

const LEVELS: Record<Reason['level'], [name: string, effect: string]> = {
  untrusted: ['Serious', 'The device is not trusted.'],
  warning: ['Warning', 'The result is “Limited” at best.'],
  note: ['Note', 'Does not change the result.'],
};

const LevelIcon = ({ level }: { level: Reason['level'] }) =>
  level === 'note' ? <i class="size-2 rounded-full bg-off-fill" /> : <StateIcon state={level} />;

const Legend = () => (
  <ul class="space-y-1 pb-1">
    {(Object.keys(LEVELS) as Reason['level'][]).map((level) => (
      <li key={level} class="flex gap-2.5">
        <span class="flex h-5 w-4 shrink-0 items-center justify-center" aria-hidden="true"><LevelIcon level={level} /></span>
        <span><span class="text-ink">{LEVELS[level][0]}:</span> {LEVELS[level][1]}</span>
      </li>
    ))}
  </ul>
);

function Findings({ reasons: unsorted }: { reasons: Reason[] }) {
  const important = unsorted.filter((r) => r.level !== 'note');
  const reasons = [...important, ...unsorted.filter((r) => r.level === 'note')];
  const hints = reasons.map((r) => hint(r.code));
  return (
    <List visible={important.length} more={(n) => (n === 1 ? 'Show 1 note' : `Show ${n} notes`)}
      rows={reasons.map((r, i) => (
        <Row key={r.text} title={r.text} info={hints[i]}
          icon={<LevelIcon level={r.level} />} iconText={LEVELS[r.level][0]}
          // What to do about a device that is not trusted must not wait for a click. Once is enough.
          startOpen={r.level === 'untrusted' && hints.indexOf(hints[i]) === i} />
      ))} />
  );
}

function HistoryRow({ run: { first, last, count } }: { run: Run }) {
  const rejected = last.result === 'rejected';
  const [cause, ...others] = last.reasons.filter((r) => r.level === 'untrusted');
  const info = (count > 1 || last.reasons.length > 0) && (
    <>
      {count > 1 && <p>{count} equal results from {clock(first.at)} to {clock(last.at)}.</p>}
      {last.reasons.map((r) => <p key={r.text}>{r.text}.{rejected && hint(r.code) && ` ${hint(r.code)}`}</p>)}
      {rejected && <p>{MEANING.rejected}</p>}
    </>
  );
  return <Row icon={<StateIcon state={last.result} />} title={RESULT[last.result]} detail={cause && cause.text + (others.length ? ` and ${others.length} more` : '')}
    meta={`${count > 1 ? `${count} × · ` : ''}${clock(last.at)}`} info={info} />;
}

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
    <Row icon={<Package size={16} class="text-muted" />} title={`ESPHome ${f.version}`} meta={running ? 'running now' : undefined}
      action={!asking && (
        <button type="button" class="icon-btn" title="Remove this version" aria-label={`Remove ESPHome ${f.version}, app ${f.app_hash.slice(0, 12)}`}
          onClick={() => setAsking(true)}><Trash2 size={16} /></button>
      )}
      info={<Facts facts={[
        ['App', <Hash value={f.app_hash} />],
        ['TEE', <Hash value={f.tee_hash} />],
        ['Checks', f.required_checks.join(', ') || 'app and TEE only'],
        ['Source', f.source === 'device' ? 'taken from the device' : 'build file'],
      ]} />}>
      {asking && (
        <div class="pt-1 pb-3">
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
    </Row>
  );
}

export function DeviceDrawer({ device, now, onClose, onLogin, onChanged }: {
  device: Device; now: number; onClose: () => void; onLogin: () => void; onChanged: () => void;
}) {
  const last = latest(device);
  return (
    <Modal drawer title={device.device_id} onClose={onClose}>
      <p class="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge state={stateOf(device)} />
        <span class="text-muted">{last && `checked ${ago(last.at, now)}`}</span>
      </p>
      <p class="mt-1">{MEANING[stateOf(device)]}</p>

      {last && (
        <Section title="Findings" info={last.reasons.length > 0 && <Legend />}>
          {last.reasons.length === 0 ? <p class="text-muted">Nothing to report.</p> : <Findings reasons={last.reasons} />}
        </Section>
      )}

      <Section title="History">
        {device.results.length === 0 && <p class="text-muted">No checks yet.</p>}
        {/* The start of a run stays the same when the next equal result arrives, so an open row stays open. */}
        <List visible={3} more={(n) => `Show ${n} older`} rows={runs(device.results).slice(0, 8).map((run) => <HistoryRow key={run.first.at} run={run} />)} />
      </Section>

      <Section title="Allowed firmware" info="Only these versions are trusted. Add the new version before an update and remove the old one afterwards.">
        {device.firmware.length === 0 && <p class="text-muted">None. Use “Add firmware”.</p>}
        <List rows={device.firmware.map((f) => (
          <Version key={f.app_hash + f.tee_hash} device={device} firmware={f} onLogin={onLogin} onRemoved={onChanged} />
        ))} />
      </Section>

      <Section title="Technical details" info={<Facts facts={[
        ['Algorithm', device.profile.endsWith('ps256-v1') ? 'PS256 (RSA)' : 'ES256 (P-256)'],
        ['Key', <Hash value={device.kid} />],
        ['Secure Boot', device.secure_boot ? 'confirmed when added' : 'off'],
      ]} />} />
    </Modal>
  );
}
