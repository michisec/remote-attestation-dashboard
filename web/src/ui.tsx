import { CircleAlert, CircleCheck, CircleDashed, TriangleAlert, X } from 'lucide-preact';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { RESULT, type State } from './model';

export const ICON = { trusted: CircleCheck, warning: TriangleAlert, untrusted: CircleAlert, rejected: CircleDashed, none: CircleDashed };
export const TEXT: Record<State, string> = { trusted: 'text-ok', warning: 'text-warn', untrusted: 'text-bad', rejected: 'text-off', none: 'text-off' };
export const FILL: Record<State, string> = { trusted: 'bg-ok-fill', warning: 'bg-warn-fill', untrusted: 'bg-bad-fill', rejected: 'bg-off-fill', none: 'bg-off-fill' };

export function Badge({ state }: { state: State }) {
  const Icon = ICON[state];
  return (
    <span class={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${TEXT[state]}`}>
      <Icon size={16} aria-hidden="true" /> {RESULT[state]}
    </span>
  );
}

/** Dialog in the middle or as a drawer on the right. */
export function Modal({ title, drawer, onClose, children }: { title: string; drawer?: boolean; onClose: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current!.showModal(), []);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose}
      // A click beside the dialog hits the element itself, everything inside is in its children.
      onPointerDown={(e) => e.target === e.currentTarget && ref.current!.close()}
      class={`bg-panel p-0 shadow-2xl ${drawer ? 'drawer w-full max-w-lg border-l border-line' : 'w-[min(30rem,calc(100%-2rem))] rounded-2xl border border-line'}`}>
      <div class="flex items-center gap-3 px-6 pt-5">
        <h2 class="min-w-0 flex-1 truncate text-lg font-semibold">{title}</h2>
        <button type="button" class="icon-btn -mr-2" aria-label="Close" onClick={() => ref.current!.close()}><X size={18} /></button>
      </div>
      <div class="px-6 pt-3 pb-6">{children}</div>
    </dialog>
  );
}
