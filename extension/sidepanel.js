import { fetchLights, permissionPattern, setLight } from './hue.js';

const status = document.querySelector('#status');
const help = document.querySelector('#help');
const list = document.querySelector('#lights');
const openBridge = document.querySelector('#open-bridge');

let lights = [];

// Alleen het antwoord op de laatste aanvraag mag het paneel bijwerken.
let latestRequest = 0;

function showSummary() {

  help.hidden = true;
  status.textContent = `${lights.length} lampen, ${lights.filter((light) => light.on).length} aan`;

  const unreachable = lights.filter((light) => !light.reachable).length;

  if (unreachable) {
    status.textContent += `, ${unreachable} niet bereikbaar`;
  }
}

function showError(error, address, prefix = '') {

  status.textContent = prefix + describeError(error);
  openBridge.href = address;
  help.hidden = !(error instanceof TypeError);
}

function showState(item, light) {

  item.classList.toggle('on', light.on);
  item.classList.toggle('unreachable', !light.reachable);

  const input = item.querySelector('input');
  input.checked = light.on;
  input.disabled = !light.reachable;

  const state = item.querySelector('.state');

  if (!light.reachable) {
    state.textContent = 'Niet bereikbaar';

    return;
  }

  state.textContent = light.on ? 'Aan' : 'Uit';

  if (light.on && light.brightness !== null) {
    state.textContent += ` · ${Math.round(light.brightness)}%`;
  }
}

async function toggle(item, light, settings) {

  const input = item.querySelector('input');
  const on = input.checked;

  input.disabled = true;

  try {
    await setLight(settings, light.id, on);
    light.on = on;
    showSummary();
  } catch (error) {
    showError(error, settings.address, `${light.name}: `);
  }

  // Bij een fout springt de schakelaar zo terug naar de laatst bekende stand.
  showState(item, light);
}

function renderLight(light, settings) {

  const item = document.createElement('li');
  const label = document.createElement('label');

  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = light.name;

  const state = document.createElement('span');
  state.className = 'state';

  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('role', 'switch');
  input.addEventListener('change', () => toggle(item, light, settings));

  label.append(name, state, input);
  item.append(label);
  showState(item, light);

  return item;
}

function describeError(error) {

  if (error.name === 'TimeoutError') {
    return 'De bridge geeft geen antwoord. Zit je op hetzelfde netwerk?';
  }

  // fetch meldt een onbereikbare host en een geweigerd certificaat allebei als TypeError.
  if (error instanceof TypeError) {
    return 'Geen verbinding met de bridge. Meestal vertrouwt Edge het certificaat nog niet.';
  }

  return error.message;
}

async function load() {

  const request = ++latestRequest;

  help.hidden = true;
  status.textContent = 'Laden…';

  const { address, key } = await chrome.storage.local.get(['address', 'key']);

  if (!address || !key) {
    list.replaceChildren();
    status.textContent = 'Vul eerst bij Instellingen het adres en de application key in.';

    return;
  }

  if (!await chrome.permissions.contains({ origins: [permissionPattern(address)] })) {
    list.replaceChildren();
    status.textContent = 'De extensie mag de bridge niet benaderen. Sla de instellingen opnieuw op.';

    return;
  }

  try {
    const result = await fetchLights({ address, key });

    if (request !== latestRequest) {
      return;
    }

    lights = result;
    list.replaceChildren(...lights.map((light) => renderLight(light, { address, key })));
    showSummary();
  } catch (error) {

    if (request !== latestRequest) {
      return;
    }

    list.replaceChildren();
    showError(error, address);
  }
}

document.querySelector('#refresh').addEventListener('click', load);
document.querySelector('#settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
chrome.storage.onChanged.addListener(load);

load();
