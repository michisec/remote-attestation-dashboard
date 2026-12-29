import { useState } from 'preact/hooks';
import { ApiError, api } from '../api';
import { RESULT } from '../model';
import { Modal } from '../ui';
import { Busy, Buttons, Choice, type DialogProps, Field, FirmwareField, Message, type Outcome, Toggle } from './form';

export function EnrollDialog({ onClose, onDone }: DialogProps) {
  const [address, setAddress] = useState('');
  const [key, setKey] = useState('');
  const [file, setFile] = useState<File>();
  const [fromDevice, setFromDevice] = useState(false);
  const [replace, setReplace] = useState(false);
  const [known, setKnown] = useState(false);
  const [enrolled, setEnrolled] = useState(''); // already added, only the firmware is missing
  const [step, setStep] = useState('');
  const [outcome, setOutcome] = useState<Outcome>();
  const finished = outcome && outcome.state !== 'untrusted';

  const submit = async (e: Event) => {
    e.preventDefault();
    if (finished) return onClose();
    setOutcome(undefined);
    try {
      let device_id = enrolled;
      if (!device_id) {
        setStep('Asking the device for its key …');
        ({ device_id } = await api.enroll(address, key, replace));
        setEnrolled(device_id);
        onDone();
      }
      if (!fromDevice && !file) {
        setOutcome({ state: 'warning', title: `${device_id} has been added.`, text: 'It only counts as trusted once its firmware has been added too.' });
      } else {
        if (fromDevice) {
          setStep('Taking over the firmware of the device …');
          await api.learn(address, key);
        } else {
          setStep('Adding the firmware …');
          await api.firmware(file!, false, device_id);
        }
        setStep('Checking the device …');
        const { result, reasons } = await api.check(address, key);
        setOutcome({ state: result, title: `${device_id} has been added: ${RESULT[result]}.`,
          text: reasons.map((r) => `${r.text}.`).join(' ') });
        onDone();
      }
    } catch (e) {
      const conflict = e instanceof ApiError && e.status === 409;
      setKnown(known || conflict);
      setOutcome({ state: 'untrusted', title: conflict ? 'This device already exists.' : (e as Error).message,
        text: conflict ? 'After erasing the flash it has a new key. In that case select “Replace key” below.' : undefined });
    }
    setStep('');
  };
  return (
    <Modal title="Add device" onClose={onClose}>
      <form class="space-y-4" onSubmit={submit}>
        {!finished && (
          <>
            <p class="text-muted">Add a device while you are sure which software it is running.</p>
            <Field label="IP address">
              <input class="input" autofocus value={address} disabled={!!step || !!enrolled}
                onInput={(e) => setAddress(e.currentTarget.value)} />
            </Field>
            <Field label="API key" help={<>Found in the YAML file under <code>api: encryption: key</code>. It is not stored.</>}>
              <input class="input" type="password" autocomplete="off" value={key} disabled={!!step || !!enrolled}
                onInput={(e) => setKey(e.currentTarget.value)} />
            </Field>
            <fieldset class="space-y-2" disabled={!!step}>
              <legend class="mb-1.5 font-medium">Allowed firmware</legend>
              <Choice label="Upload the firmware file" help="Checks that the device runs what you built."
                checked={!fromDevice} onSelect={() => setFromDevice(false)} />
              <Choice label="Take over what the device runs now" checked={fromDevice} onSelect={() => setFromDevice(true)}
                help="No file needed, but only later changes are noticed. Only for a device you have just flashed yourself." />
            </fieldset>
            {!fromDevice && <FirmwareField file={file} onChange={setFile} disabled={!!step} />}
            {known && !enrolled && <Toggle label="Replace key" checked={replace} onChange={setReplace} />}
          </>
        )}
        {step ? <Busy text={step} /> : outcome && <Message outcome={outcome} />}
        <Buttons submit={finished ? 'Done' : 'Add'} disabled={!address || !!step} onCancel={finished ? undefined : onClose} />
      </form>
    </Modal>
  );
}
