import { fetchLights, permissionPattern } from './hue.js';

const status = document.querySelector('#status');
const help = document.querySelector('#help');
const list = document.querySelector('#lights');
const openBridge = document.querySelector('#open-bridge');

// Alleen het antwoord op de laatste aanvraag mag het paneel bijwerken.
let latestRequest = 0;

function renderLight(light) {

  const item = document.createElement('li');
  item.classList.toggle('on', light.on);

  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = light.name;

  const state = document.createElement('span');
  state.className = 'state';
  state.textContent = light.on ? 'Aan' : 'Uit';

  if (light.on && light.brightness !== null) {
    state.textContent += ` · ${Math.round(light.brightness)}%`;
  }

  item.append(name, state);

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
    const lights = await fetchLights({ address, key });

    if (request !== latestRequest) {
      return;
    }

    list.replaceChildren(...lights.map(renderLight));
    status.textContent = `${lights.length} lampen, ${lights.filter((light) => light.on).length} aan`;
  } catch (error) {

    if (request !== latestRequest) {
      return;
    }

    list.replaceChildren();
    status.textContent = describeError(error);
    openBridge.href = address;
    help.hidden = !(error instanceof TypeError);
  }
}

document.querySelector('#refresh').addEventListener('click', load);
document.querySelector('#settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
chrome.storage.onChanged.addListener(load);

load();
