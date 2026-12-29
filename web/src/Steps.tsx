const STEPS = [
  ['Add a device', 'Enter the IP address, API key and firmware file.'],
  ['Check regularly', 'The Home Assistant integration or attctl checks the device. Results show up here.'],
  ['Before every update', 'Add the new firmware first, then install it. The old version stays allowed during the switch.'],
];

export function Steps() {
  return (
    <ol class="grid gap-3 sm:grid-cols-3">
      {STEPS.map(([title, text], i) => (
        <li key={title} class="card p-4 text-left">
          <span class="flex size-7 items-center justify-center rounded-full bg-raised font-semibold text-accent">{i + 1}</span>
          <h3 class="mt-3 font-semibold">{title}</h3>
          <p class="mt-1 text-muted">{text}</p>
        </li>
      ))}
    </ol>
  );
}
