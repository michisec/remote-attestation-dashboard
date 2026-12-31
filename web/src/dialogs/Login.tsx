import { useState } from 'preact/hooks';
import { api, token } from '../api';
import { Modal } from '../ui';
import { Buttons, type DialogProps, Field, Message } from './form';

/** Where the token is depends on the installation, and the dashboard does not know which one it is. */
const TokenHelp = () => (
  <section class="space-y-3 rounded-lg bg-raised p-3">
    <h3 class="font-medium">Where do I find the token?</h3>
    <div>
      <p class="text-muted"><span class="text-ink">Docker:</span> run this in the folder with your <code>compose.yaml</code>:</p>
      {/* One click selects everything. A copy button would need HTTPS. */}
      <code class="mt-1.5 block rounded-md border border-line bg-bg px-2.5 py-2 text-xs break-words select-all">docker compose exec verifier /verifier token</code>
    </div>
    <p class="text-muted"><span class="text-ink">Home Assistant app:</span> <code>admin_token</code> in the configuration of the app</p>
    <p class="text-muted"><span class="text-ink">Chosen yourself:</span> <code>ATT_ADMIN_TOKEN</code>, usually in <code>verifier.env</code></p>
  </section>
);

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
        <p class="text-muted">You need the admin token to add or change anything.</p>
        <Field label="Admin token">
          <input class="input" type="password" autocomplete="current-password" autofocus value={value} onInput={(e) => setValue(e.currentTarget.value)} />
        </Field>
        {error && <Message outcome={{ state: 'untrusted', title: error }} />}
        <TokenHelp />
        <Buttons submit="Sign in" disabled={!value || busy} onCancel={onClose} />
      </form>
    </Modal>
  );
}
