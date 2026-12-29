import { ChevronRight, Plus, Search } from 'lucide-preact';
import { useState } from 'preact/hooks';
import type { Device } from './api';
import { Steps } from './Steps';
import { RESULT, type State, ago, clock, headline, latest, stateOf } from './model';
import { Badge, FILL, ICON, TEXT } from './ui';

const FILTERS: [State, string][] = [['trusted', 'Trusted'], ['warning', 'Limited'], ['untrusted', 'Not trusted'], ['none', 'Unchecked']];

/** The latest checks, oldest on the left. */
function Strip({ device }: { device: Device }) {
  const checks = device.results.filter((r) => r.result !== 'rejected').slice(0, 30).reverse();
  return (
    <div class="flex h-6 items-stretch gap-0.5" role="img" aria-label={`The last ${checks.length} checks`}>
      {checks.map((c) => <i key={c.at} class={`w-1 rounded-sm ${FILL[c.result]}`} title={`${clock(c.at)}: ${RESULT[c.result]}`} />)}
    </div>
  );
}

export function DeviceList({ devices, now, onOpen, onEnroll }: {
  devices: Device[]; now: number; onOpen: (id: string) => void; onEnroll: () => void;
}) {
  const [filter, setFilter] = useState<State>();
  const [query, setQuery] = useState('');

  if (devices.length === 0)
    return (
      <div class="card px-5 py-10 text-center">
        <img src="/icon.svg" alt="" class="mx-auto size-10" />
        <h2 class="mt-3 text-lg font-semibold">No devices yet</h2>
        <p class="mx-auto mt-1 max-w-md text-muted">In a few minutes you will see whether your ESPHome device runs the right software.</p>
        <button type="button" class="btn-primary mt-5" onClick={onEnroll}><Plus size={16} /> Add your first device</button>
        <div class="mt-8"><Steps /></div>
      </div>
    );

  const top = headline(devices);
  const TopIcon = ICON[top.state];
  const newest = devices.map((d) => latest(d)?.at).filter((a) => a !== undefined).sort().at(-1);
  const count = (s: State) => devices.filter((d) => stateOf(d) === s).length;
  // If the selected group disappears on reload, everything is shown again.
  const active = filter && count(filter) ? filter : undefined;
  const shown = devices.filter((d) => (!active || stateOf(d) === active) && d.device_id.includes(query.trim().toLowerCase()));

  return (
    <>
      <section class="card flex items-start gap-4 p-5" aria-live="polite">
        <span class={`flex size-12 shrink-0 items-center justify-center rounded-full bg-raised ${TEXT[top.state]}`}><TopIcon size={26} aria-hidden="true" /></span>
        <div class="min-w-0 break-words">
          <h2 class="text-lg font-semibold">{top.title}</h2>
          <p class="text-muted">{top.text}</p>
          {newest && <p class="mt-1 text-xs text-muted">Last check {ago(newest, now)}</p>}
        </div>
      </section>

      <div class="flex flex-wrap items-center gap-2">
        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by result">
          {FILTERS.filter(([s]) => count(s)).map(([s, label]) => (
            <button key={s} type="button" aria-pressed={active === s} onClick={() => setFilter(active === s ? undefined : s)}
              class={`inline-flex h-9 items-center gap-2 rounded-full border px-3.5 ${active === s ? 'border-accent bg-raised' : 'border-line bg-panel hover:bg-raised'}`}>
              <span class={`font-semibold tabular-nums ${TEXT[s]}`}>{count(s)}</span> {label}
            </button>
          ))}
        </div>
        <label class="relative ml-auto w-full sm:w-56">
          <Search size={16} class="absolute top-3 left-3 text-muted" aria-hidden="true" />
          <input type="search" class="input bg-panel pl-9" placeholder="Search devices" aria-label="Search devices" value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
        </label>
      </div>

      <ul class="card divide-y divide-line overflow-hidden">
        {shown.map((d) => {
          const last = latest(d);
          return (
            <li key={d.device_id}>
              <button type="button" onClick={() => onOpen(d.device_id)}
                class="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 text-left hover:bg-raised focus-visible:-outline-offset-2 md:grid-cols-[minmax(0,1.4fr)_12rem_11rem_7rem_1rem]">
                <span class="min-w-0">
                  <span class="block truncate text-base font-medium">{d.device_id}</span>
                  <span class="block text-xs text-muted">{!last ? 'no data yet' : last.version ? `ESPHome ${last.version}` : 'unknown firmware'}</span>
                </span>
                <span class="justify-self-end md:justify-self-start"><Badge state={stateOf(d)} /></span>
                <span class="hidden md:block"><Strip device={d} /></span>
                <span class="text-xs text-muted max-md:hidden">{last && ago(last.at, now)}</span>
                <ChevronRight size={16} class="text-muted max-md:hidden" aria-hidden="true" />
              </button>
            </li>
          );
        })}
        {shown.length === 0 && <li class="px-4 py-8 text-center text-muted">No device matches your search.</li>}
      </ul>
    </>
  );
}
