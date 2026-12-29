// Building blocks shared by the dialogs.
import { FileCheck2, LoaderCircle, Upload, X } from 'lucide-preact';
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { State } from '../model';
import { ICON, TEXT } from '../ui';

export type Outcome = { state: State; title: string; text?: string };

export interface DialogProps {
  onClose: () => void;
  onDone: () => void;
}

export function Field({ label, help, children }: { label: string; help?: ComponentChildren; children: ComponentChildren }) {
  return (
    <label class="block">
      <span class="mb-1.5 block font-medium">{label}</span>
      {children}
      {help && <span class="mt-1.5 block text-xs text-muted">{help}</span>}
    </label>
  );
}

export function Toggle({ label, help, checked, onChange }: { label: string; help?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label class="flex cursor-pointer gap-3">
      <input type="checkbox" class="mt-0.5 size-4 shrink-0 accent-accent" checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
      <span>{label}{help && <span class="mt-0.5 block text-xs text-muted">{help}</span>}</span>
    </label>
  );
}

export function Choice({ label, help, checked, onSelect }: { label: string; help: string; checked: boolean; onSelect: () => void }) {
  return (
    <label class="flex cursor-pointer gap-3">
      <input type="radio" name="reference" class="mt-0.5 size-4 shrink-0 accent-accent" checked={checked} onChange={onSelect} />
      <span>{label}<span class="mt-0.5 block text-xs text-muted">{help}</span></span>
    </label>
  );
}

export function Buttons({ submit, disabled, onCancel }: { submit: string; disabled?: boolean; onCancel?: () => void }) {
  return (
    <div class="flex justify-end gap-2 pt-2">
      {onCancel && <button type="button" class="btn-secondary" onClick={onCancel}>Cancel</button>}
      <button type="submit" class="btn-primary" disabled={disabled}>{submit}</button>
    </div>
  );
}

export const Busy = ({ text }: { text: string }) => (
  <p role="status" class="flex items-center gap-2 text-muted"><LoaderCircle size={16} class="animate-spin" /> {text}</p>
);

export function Message({ outcome }: { outcome: Outcome }) {
  const Icon = ICON[outcome.state];
  return (
    <div role="alert" class="flex gap-3 rounded-lg bg-raised p-3" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}>
      <Icon size={20} class={`shrink-0 ${TEXT[outcome.state]}`} aria-hidden="true" />
      <div class="min-w-0 break-words">
        <p class="font-medium">{outcome.title}</p>
        {outcome.text && <p class="mt-0.5 text-muted">{outcome.text}</p>}
      </div>
    </div>
  );
}

export function FirmwareField({ file, onChange, disabled }: { file?: File; onChange: (f?: File) => void; disabled: boolean }) {
  const [over, setOver] = useState(false);
  return (
    <div>
      <p class="mb-1.5 font-medium">Firmware file</p>
      {file ? (
        <div class="flex items-center gap-3 rounded-lg border border-line py-1.5 pr-1.5 pl-3">
          <FileCheck2 size={18} class="shrink-0 text-accent" aria-hidden="true" />
          <span class="min-w-0 flex-1 truncate">{file.name}</span>
          <button type="button" class="icon-btn" aria-label="Remove file" disabled={disabled} onClick={() => onChange(undefined)}><X size={16} /></button>
        </div>
      ) : (
        <label class={`flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed p-5 text-center text-muted hover:border-accent hover:text-ink focus-within:border-accent ${over ? 'border-accent bg-raised' : 'border-line'}`}
          onDragOver={(e) => (e.preventDefault(), setOver(true))} onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            if (!disabled) onChange(e.dataTransfer?.files[0]);
          }}>
          <Upload size={20} aria-hidden="true" />
          <span>Drop the file here or <span class="font-medium text-accent">browse</span></span>
          <input type="file" accept=".bin" class="sr-only" disabled={disabled} onChange={(e) => onChange(e.currentTarget.files?.[0])} />
        </label>
      )}
      <p class="mt-1.5 text-xs text-muted"><code>firmware.ota.bin</code> or <code>firmware.factory.bin</code> from the ESPHome build</p>
    </div>
  );
}
