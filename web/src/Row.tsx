import { Info } from 'lucide-preact';
import type { ComponentChildren } from 'preact';
import { useId, useState } from 'preact/hooks';

/** The button and the explanation it shows. Not a tooltip, because those do not work on phones. */
function useInfo(label: string, info: ComponentChildren, startOpen = false) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  const text = `More about: ${label}`;
  return {
    button: info && (
      <button type="button" class={`icon-btn -mr-2 ${open ? 'bg-raised text-ink' : ''}`} title={text} aria-label={text} aria-expanded={open} aria-controls={id}
        onClick={() => setOpen(!open)}><Info size={16} /></button>
    ),
    panel: info && <div id={id} hidden={!open} class="space-y-1 pr-7 pb-2 text-muted">{info}</div>,
  };
}

export function Section({ title, info, children }: { title: string; info?: ComponentChildren; children?: ComponentChildren }) {
  const { button, panel } = useInfo(title, info);
  return (
    <section class="mt-4">
      <div class="flex min-h-9 items-center justify-between">
        <h3 class="text-xs font-semibold tracking-wide text-muted uppercase">{title}</h3>
        {button}
      </div>
      {panel}
      {children}
    </section>
  );
}

/** One line of a list: icon, title, short detail on the right. Everything longer belongs in info. iconText is for screen readers, if the title does not say it. */
export function Row({ icon, iconText, title, meta, action, info, startOpen, children }: {
  icon: ComponentChildren; iconText?: string; title: string; meta?: string; action?: ComponentChildren; info?: ComponentChildren; startOpen?: boolean; children?: ComponentChildren;
}) {
  const { button, panel } = useInfo(title, info, startOpen);
  return (
    <li class="grid grid-cols-[1rem_minmax(0,1fr)] gap-x-2.5 py-0.5">
      <span class="flex h-9 items-center justify-center" aria-hidden="true">{icon}</span>
      <div>
        <div class="flex min-h-9 items-center">
          <p class="min-w-0 flex-1 py-1 break-words">{iconText && <span class="sr-only">{iconText}: </span>}{title}</p>
          {meta && <span class="mx-2 text-xs whitespace-nowrap text-muted">{meta}</span>}
          {action}
          {button || <span class="w-7 shrink-0" />}
        </div>
        {panel}
        {children}
      </div>
    </li>
  );
}
