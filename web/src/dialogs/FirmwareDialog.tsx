import { useState } from 'preact/hooks';
import { ApiError, api } from '../api';
import { Modal } from '../ui';
import { Busy, Buttons, type DialogProps, FirmwareField, Message, type Outcome, Toggle } from './form';

export function FirmwareDialog({ onClose, onDone }: DialogProps) {
  const [file, setFile] = useState<File>();
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();
  const finished = outcome?.state === 'trusted';
  const submit = async (e: Event) => {
    e.preventDefault();
    if (finished) return onClose();
    setBusy(true);
    setOutcome(undefined);
    try {
      const f = await api.firmware(file!, replace);
      setOutcome({ state: 'trusted', title: `Firmware for ${f.device_id} is now allowed.`,
        text: replace ? `ESPHome ${f.version} is now the only allowed version.` : `ESPHome ${f.version}. Older versions stay allowed. You can update the device now.` });
      onDone();
    } catch (e) {
      const missing = e instanceof ApiError && e.status === 404;
      setOutcome({ state: 'untrusted', title: missing ? 'The device for this firmware has not been added yet.' : (e as Error).message });
    }
    setBusy(false);
  };
  return (
    <Modal title="Add firmware" onClose={onClose}>
      <form class="space-y-4" onSubmit={submit}>
        {!finished && (
          <>
            <p class="text-muted">Add new firmware <strong class="text-ink">before</strong> you update the device. Older versions stay allowed, so the device is trusted before and after the update.</p>
            <FirmwareField file={file} onChange={setFile} disabled={busy} />
            <Toggle label="Remove all other versions for this device" help="Only select this once the new firmware is running on the device."
              checked={replace} onChange={setReplace} />
          </>
        )}
        {busy ? <Busy text="Reading the file …" /> : outcome && <Message outcome={outcome} />}
        <Buttons submit={finished ? 'Done' : 'Add'} disabled={!file || busy} onCancel={finished ? undefined : onClose} />
      </form>
    </Modal>
  );
}
