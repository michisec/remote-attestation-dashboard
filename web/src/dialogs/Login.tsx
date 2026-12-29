import { useState } from 'preact/hooks';
import { api, token } from '../api';
import { Modal } from '../ui';
import { Buttons, type DialogProps, Field, Message } from './form';

/** Asks once for the admin token before anything can be changed. */
export function Login({ onClose, onDone }: DialogProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: Event) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    // Pasting the whole line from verifier.env works too.
    const clean = value.trim().replace(/^ATT_ADMIN_TOKEN=/, '');
    try {
      await api.login(clean);
      token.set(clean);
      onDone();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  return (
    <Modal title="Sign in" onClose={onClose}>
      <form class="space-y-4" onSubmit={submit}>
        <p class="text-muted">You need the admin token to add or change anything. You find it in the file <code>verifier.env</code>.</p>
        <Field label="Admin token">
          <input class="input" type="password" autocomplete="current-password" autofocus value={value} onInput={(e) => setValue(e.currentTarget.value)} />
        </Field>
        {error && <Message outcome={{ state: 'untrusted', title: error }} />}
        <Buttons submit="Sign in" disabled={!value || busy} onCancel={onClose} />
      </form>
    </Modal>
  );
}
