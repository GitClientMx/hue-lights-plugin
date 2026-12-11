import { fetchLights, permissionPattern, setBrightness, setLight, setRoom } from './hue.js';

const status = document.querySelector('#status');
const help = document.querySelector('#help');
const list = document.querySelector('#lights');
const openBridge = document.querySelector('#open-bridge');

let lights = [];
let rooms = [];

// Alleen het antwoord op de laatste aanvraag mag het paneel bijwerken.
let latestRequest = 0;

function showSummary() {

  for (const room of rooms) {
    const on = room.lights.filter((light) => light.on).length;
    const none = room.lights.every((light) => !light.reachable);
    room.counter.textContent = on ? `${on} aan` : none ? 'niet bereikbaar' : 'alles uit';

    if (room.input) {
      room.input.checked = on > 0;
      room.input.disabled = none || room.busy;
    }
  }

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

function describeState(light, brightness = light.brightness) {

  if (!light.reachable) {
    return 'Niet bereikbaar';
  }

  if (!light.on) {
    return 'Uit';
  }

  return brightness === null ? 'Aan' : `Aan · ${Math.round(brightness)}%`;
}

function showState(item, light) {

  item.classList.toggle('on', light.on);
  item.classList.toggle('unreachable', !light.reachable);

  const input = item.querySelector('[role="switch"]');
  input.checked = light.on;
  input.disabled = !light.reachable;

  item.querySelector('.state').textContent = describeState(light);

  const slider = item.querySelector('[type="range"]');

  if (slider) {
    slider.hidden = !light.on;
    slider.value = light.brightness;
  }
}

async function toggle(item, light, settings) {

  const input = item.querySelector('[role="switch"]');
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

// Er loopt per lamp één opdracht tegelijk; daarna gaat alleen de nieuwste stand van de schuif nog mee.
async function dim(item, light, settings) {

  if (light.dimming) {
    return;
  }

  const slider = item.querySelector('[type="range"]');
  light.dimming = true;

  try {

    while (Number(slider.value) !== light.brightness) {
      const brightness = Number(slider.value);
      await setBrightness(settings, light.id, brightness);
      light.brightness = brightness;
    }

    showSummary();
  } catch (error) {
    showError(error, settings.address, `${light.name}: `);
  }

  light.dimming = false;
  showState(item, light);
}

function renderSlider(item, light, settings) {

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = 1;
  slider.max = 100;
  slider.setAttribute('aria-label', `Helderheid van ${light.name}`);
  slider.addEventListener('input', () => item.querySelector('.state').textContent = describeState(light, Number(slider.value)));
  slider.addEventListener('change', () => dim(item, light, settings));

  return slider;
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

  // Lampen en stekkers zonder dimfunctie krijgen geen schuif.
  if (light.brightness !== null) {
    item.append(renderSlider(item, light, settings));
  }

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

async function toggleRoom(room, info, settings) {

  const on = room.input.checked;

  room.busy = true;
  room.input.disabled = true;

  try {
    await setRoom(settings, info.groupId, on);

    for (const { item, light } of room.entries) {
      light.on = on && light.reachable;
      showState(item, light);
    }

    room.busy = false;
    showSummary();
  } catch (error) {
    room.busy = false;
    showSummary();
    showError(error, settings.address, `${info.name}: `);
  }
}

// Kamers op naam, met de lampen zonder kamer onderaan.
function groupByRoom(all) {

  const groups = Map.groupBy(all, (light) => light.room);

  return [...groups].sort(([a], [b]) => !a - !b || a.name.localeCompare(b.name, 'nl', { numeric: true }));
}

function renderRoom([info, members], settings) {

  const section = document.createElement('section');
  const heading = document.createElement('h2');

  const title = document.createElement('span');
  title.className = 'name';
  title.textContent = info?.name ?? 'Zonder kamer';

  const counter = document.createElement('span');
  counter.className = 'state';
  heading.append(title, counter);

  const entries = members.map((light) => ({ light, item: renderLight(light, settings) }));
  const room = { lights: members, entries, counter, input: null, busy: false };

  if (info?.groupId) {
    room.input = document.createElement('input');
    room.input.type = 'checkbox';
    room.input.setAttribute('role', 'switch');
    room.input.setAttribute('aria-label', `Alle lampen in ${info.name}`);
    room.input.addEventListener('change', () => toggleRoom(room, info, settings));
    heading.append(room.input);
  }

  rooms.push(room);

  const items = document.createElement('ul');
  items.append(...entries.map((entry) => entry.item));
  section.append(heading, items);

  return section;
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
    rooms = [];
    list.replaceChildren(...groupByRoom(lights).map((group) => renderRoom(group, { address, key })));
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
