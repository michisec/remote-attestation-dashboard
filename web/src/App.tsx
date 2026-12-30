import { CircleArrowUp, LogOut, Monitor, Moon, Plus, Sun, Upload } from 'lucide-preact';
import { useCallback, useEffect, useState } from 'preact/hooks';
import { type Device, api, token } from './api';
import { DeviceDrawer } from './DeviceDrawer';
import { DeviceList } from './DeviceList';
import { EnrollDialog } from './dialogs/EnrollDialog';
import { FirmwareDialog } from './dialogs/FirmwareDialog';
import { Login } from './dialogs/Login';
import { byUrgency } from './model';
import { type Theme, applyTheme, theme } from './theme';

const THEMES = { system: ['System', Monitor, 'light'], light: ['Light', Sun, 'dark'], dark: ['Dark', Moon, 'system'] } as const;

function ThemeButton() {
  const [current, setCurrent] = useState<Theme>(theme);
  const [label, Icon, next] = THEMES[current];
  return (
    <button type="button" class="icon-btn" title={`Theme: ${label}`} aria-label={`Theme: ${label}. Switch`}
      onClick={() => { applyTheme(next); setCurrent(next); }}><Icon size={18} /></button>
  );
}

type Dialog = 'enroll' | 'firmware' | 'login';
type Release = { name: string; version: string; latest: string };

export function App() {
  const [devices, setDevices] = useState<Device[]>();
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [versions, setVersions] = useState<Release[]>([]);
  const [open, setOpen] = useState<string>();
  const [dialog, setDialog] = useState<Dialog>();
  const [loggedIn, setLoggedIn] = useState(!!token.get());

  const load = useCallback(async () => {
    try {
      const answer = await api.devices();
      setDevices(answer.devices.sort(byUrgency));
      setNow(Date.parse(answer.now));
      // A verifier from before this field existed does not say which version it is.
      setVersions([
        { name: 'Dashboard', version: answer.dashboard_version, latest: answer.update.dashboard },
        { name: 'Server', version: answer.version ?? 'unknown', latest: answer.update.server },
      ]);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(load, 30_000);
    return () => clearInterval(timer);
  }, [load]);

  const close = () => setDialog(undefined);
  const Shown = dialog === 'enroll' ? EnrollDialog : FirmwareDialog;
  const opened = devices?.find((d) => d.device_id === open);
  return (
    <div class="flex min-h-dvh flex-col">
      <header class="border-b border-line bg-panel">
        <div class="mx-auto flex h-14 max-w-5xl items-center gap-1 px-4 md:px-8">
          <div class="mr-auto flex items-center gap-2.5 font-semibold">
            <img src="/icon.svg" alt="" class="size-7" />
            Remote Attestation for ESPHome
          </div>
          <ThemeButton />
          {loggedIn && (
            <button type="button" class="icon-btn" title="Sign out" aria-label="Sign out" onClick={() => { token.set(''); setLoggedIn(false); }}><LogOut size={18} /></button>
          )}
        </div>
      </header>

      <main class="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-6 md:px-8 md:py-8">
        <header class="flex flex-wrap items-end gap-3">
          <div class="mr-auto">
            <h1 class="text-2xl font-semibold">Devices</h1>
            <p class="mt-1 text-muted">Are your devices running what they should?</p>
          </div>
          <button type="button" class="btn-secondary max-sm:flex-1" onClick={() => setDialog('firmware')}><Upload size={16} /> Add firmware</button>
          <button type="button" class="btn-primary max-sm:flex-1" onClick={() => setDialog('enroll')}><Plus size={16} /> Add device</button>
        </header>
        {error && (
          <p role="alert" class="rounded-lg border border-bad-fill bg-panel p-3">
            <strong class="text-bad">No connection.</strong> {error}{devices && ' The list is out of date.'}
          </p>
        )}
        {devices ? <DeviceList devices={devices} now={now} onOpen={setOpen} onEnroll={() => setDialog('enroll')} />
          : !error && <div class="card h-40 animate-pulse" role="status" aria-label="Loading devices" />}
      </main>

      <footer class="flex flex-wrap justify-center gap-x-4 px-4 pb-4 text-xs text-muted">
        {versions.map((v) => (
          <span key={v.name} class="inline-flex items-center gap-1">
            {v.name} {v.version}
            {v.latest && (
              <span class="inline-flex items-center gap-0.5 text-accent" title={`Update available: rebuild the ${v.name.toLowerCase()} image to get ${v.latest}`}>
                <CircleArrowUp size={14} aria-hidden="true" /> {v.latest}<span class="sr-only"> is available</span>
              </span>
            )}
          </span>
        ))}
      </footer>

      {opened && <DeviceDrawer device={opened} now={now} onClose={() => setOpen(undefined)} onLogin={() => setDialog('login')} onChanged={load} />}
      {dialog && (!loggedIn ? <Login onClose={close} onDone={() => { setLoggedIn(true); if (dialog === 'login') close(); }} />
        : dialog !== 'login' && <Shown onClose={close} onDone={load} />)}
    </div>
  );
}
