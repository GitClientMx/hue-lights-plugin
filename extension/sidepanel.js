import { fetchLights, permissionPattern, setBrightness, setLight, setRoom, watchEvents } from './hue.js';
import { initI18n, t, tn, translatePage } from './i18n.js';
import { closeSettings, initSettings, openSettings } from './settings.js';

const RECONNECT_MS = 5000;
const REFRESH_DELAY_MS = 300;

const status = document.querySelector('#status');
const problem = document.querySelector('#error');
const help = document.querySelector('#help');
const list = document.querySelector('#lights');
const openBridge = document.querySelector('#open-bridge');
const hiddenBox = document.querySelector('#hidden-rooms');
const demoBanner = document.querySelector('#demo-banner');
const hiddenList = document.querySelector('#hidden-list');

// Een doorgestreept oog.
const HIDE_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">'
  + '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/><path d="M4 20 20 4"/></svg>';

let lights = [];
let rooms = [];
let settings = null;
let stream = null;
let refreshing = false;
let outdated = false;
let roomOrder = [];
let hiddenRooms = [];
let dragged = null;

// Alleen het antwoord op de laatste aanvraag mag het paneel bijwerken.
let latestRequest = 0;

function showSummary() {

  for (const room of rooms) {
    const on = room.lights.filter((light) => light.on).length;
    const none = room.lights.every((light) => !light.reachable);
    room.counter.textContent = on ? t('count_on', on) : none ? t('room_unreachable') : t('room_all_off');

    // Tijdens een eigen opdracht blijft de schakelaar staan zoals je hem zette.
    if (room.input && !room.busy) {
      room.input.checked = on > 0;
      room.input.disabled = none;
    }
  }

  showHidden();

  const parts = [tn('count_lights', lights.length), t('count_on', lights.filter((light) => light.on).length)];
  const unreachable = lights.filter((light) => !light.reachable).length;

  if (unreachable) {
    parts.push(t('count_unreachable', unreachable));
  }

  status.textContent = parts.join(', ');
}

// Verborgen kamers staan onderaan, met het aantal lampen dat daar nog brandt.
function showHidden() {

  let count = 0;
  let on = 0;

  for (const room of rooms) {
    const hidden = hiddenRooms.includes(room.key);
    const roomOn = room.lights.filter((light) => light.on).length;

    room.section.hidden = hidden;
    room.restore.hidden = !hidden;
    room.restore.querySelector('.state').textContent = room.counter.textContent;

    if (hidden) {
      count++;
      on += roomOn;
    }
  }

  hiddenBox.hidden = !count;
  hiddenBox.querySelector('summary').textContent = t('hidden_rooms', count) + (on ? ` · ${t('count_on', on)}` : '');
}

function setHidden(key, hidden) {

  hiddenRooms = hiddenRooms.filter((other) => other !== key);

  if (hidden) {
    hiddenRooms.push(key);
  }

  chrome.storage.local.set({ hiddenRooms });
  showHidden();
}

function renderRestore(key, name) {

  const item = document.createElement('li');

  const title = document.createElement('span');
  title.className = 'name';
  title.textContent = name;

  const state = document.createElement('span');
  state.className = 'state';

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = t('show');
  button.setAttribute('aria-label', t('show_label', name));
  button.addEventListener('click', () => setHidden(key, false));

  item.append(title, state, button);

  return item;
}

function renderHideButton(key, name) {

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'hide';
  button.innerHTML = HIDE_ICON;
  button.title = t('hide_room');
  button.setAttribute('aria-label', t('hide_room_label', name));
  button.addEventListener('click', () => {
    setHidden(key, true);
    hiddenBox.querySelector('summary').focus();
  });

  return button;
}

// Fouten staan los van het overzicht, zodat automatisch bijwerken ze niet meteen wist.
function clearError() {

  problem.textContent = '';
  help.hidden = true;
}

function showError(error, address, prefix = '') {

  problem.textContent = prefix + describeError(error);
  help.hidden = !(error instanceof TypeError) || !address;

  if (address) {
    openBridge.href = address;
  }
}

function describeState(light, brightness = light.brightness) {

  if (!light.reachable) {
    return t('state_unreachable');
  }

  if (!light.on) {
    return t('state_off');
  }

  return brightness === null ? t('state_on') : t('state_on_percent', Math.round(brightness));
}

function showState(item, light) {

  item.classList.toggle('on', light.on);
  item.classList.toggle('unreachable', !light.reachable);

  const input = item.querySelector('[role="switch"]');
  input.checked = light.on;
  input.disabled = !light.reachable;

  const slider = item.querySelector('[type="range"]');

  // Een schuif die je vasthoudt of die nog verstuurd wordt, verspringt niet onder je handen.
  const held = light.dragging || light.dimming;

  if (slider) {
    slider.hidden = !light.on;

    if (!held) {
      slider.value = light.brightness;
    }
  }

  item.querySelector('.state').textContent = describeState(light, held ? Number(slider.value) : light.brightness);
}

async function toggle(item, light, settings) {

  const input = item.querySelector('[role="switch"]');
  const on = input.checked;

  input.disabled = true;
  light.busy = true;

  try {
    await setLight(settings, light.id, on);
    light.on = on;
    clearError();
    showSummary();
  } catch (error) {
    showError(error, settings.address, `${light.name}: `);
  }

  // Bij een fout springt de schakelaar zo terug naar de laatst bekende stand.
  light.busy = false;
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

    clearError();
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
  slider.setAttribute('aria-label', t('brightness_label', light.name));
  slider.addEventListener('input', () => {
    light.dragging = true;
    item.querySelector('.state').textContent = describeState(light, Number(slider.value));
  });
  slider.addEventListener('change', () => {
    light.dragging = false;
    dim(item, light, settings);
  });

  // Laat je los op de beginwaarde, dan komt er geen change.
  slider.addEventListener('pointerup', () => light.dragging = false);
  slider.addEventListener('blur', () => light.dragging = false);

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
    return t('error_timeout');
  }

  // fetch meldt een onbereikbare host en een geweigerd certificaat allebei als TypeError.
  if (error instanceof TypeError) {
    return t('error_no_connection');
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
    clearError();
    showSummary();
  } catch (error) {
    room.busy = false;
    showSummary();
    showError(error, settings.address, `${info.name}: `);
  }
}

function roomKey(info) {

  return info?.id ?? 'none';
}

// Eerst je eigen volgorde. Nieuwe kamers volgen op naam, met de lampen zonder kamer onderaan.
function groupByRoom(all) {

  const groups = Map.groupBy(all, (light) => light.room);
  const rank = (info) => (roomOrder.indexOf(roomKey(info)) + 1) || roomOrder.length + 1;

  return [...groups].sort(([a], [b]) => rank(a) - rank(b) || !a - !b || a.name.localeCompare(b.name, 'nl', { numeric: true }));
}

function saveOrder() {

  roomOrder = [...list.children].map((section) => section.dataset.room);
  chrome.storage.local.set({ roomOrder });
}

// Met de pijltjestoetsen op de greep verplaats je een kamer zonder muis.
function moveByKey(event, section) {

  const up = event.key === 'ArrowUp';

  if (!up && event.key !== 'ArrowDown') {
    return;
  }

  event.preventDefault();

  let neighbour = up ? section.previousElementSibling : section.nextElementSibling;

  while (neighbour?.hidden) {
    neighbour = up ? neighbour.previousElementSibling : neighbour.nextElementSibling;
  }

  if (neighbour) {
    // De buurman verplaatsen in plaats van deze kamer, zodat de focus op de greep blijft.
    list.insertBefore(neighbour, up ? section.nextElementSibling : section);
    saveOrder();
    event.target.scrollIntoView({ block: 'nearest' });
  }
}

function makeMovable(section, heading, name) {

  const grip = document.createElement('span');
  grip.className = 'grip';
  grip.textContent = '⠿';
  grip.tabIndex = 0;
  grip.setAttribute('role', 'button');
  grip.setAttribute('aria-label', t('grip_label', name));
  grip.title = t('grip_title');
  grip.addEventListener('keydown', (event) => moveByKey(event, section));
  heading.prepend(grip);

  heading.draggable = true;
  heading.addEventListener('dragstart', (event) => {
    dragged = section;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', name);
    section.classList.add('dragging');
  });
  heading.addEventListener('dragend', (event) => {
    section.classList.remove('dragging');
    dragged = null;

    // Afgebroken met Escape of buiten de lijst losgelaten: terug naar de bewaarde volgorde.
    if (event.dataTransfer.dropEffect === 'none') {
      render(lights);
    } else {
      saveOrder();
    }
  });
}

// De kamer schuift tijdens het slepen al op zijn nieuwe plek.
function dragOver(event) {

  if (!dragged) {
    return;
  }

  event.preventDefault();

  const target = event.target.closest('section');

  if (!target || target === dragged) {
    return;
  }

  const box = target.getBoundingClientRect();
  const below = event.clientY > box.top + box.height / 2;

  list.insertBefore(dragged, below ? target.nextElementSibling : target);
}

function renderRoom([info, members], settings) {

  const section = document.createElement('section');
  const heading = document.createElement('h2');

  const title = document.createElement('span');
  title.className = 'name';
  title.textContent = info?.name ?? t('no_room');

  const counter = document.createElement('span');
  counter.className = 'state';
  heading.append(title, counter);

  const entries = members.map((light) => ({ light, item: renderLight(light, settings) }));
  const room = { lights: members, entries, counter, input: null, busy: false };

  if (info?.groupId) {
    room.input = document.createElement('input');
    room.input.type = 'checkbox';
    room.input.setAttribute('role', 'switch');
    room.input.setAttribute('aria-label', t('room_switch_label', info.name));
    room.input.addEventListener('change', () => toggleRoom(room, info, settings));
    heading.append(room.input);
  }

  room.key = roomKey(info);
  room.section = section;
  room.restore = renderRestore(room.key, title.textContent);
  hiddenList.append(room.restore);
  rooms.push(room);

  section.dataset.room = room.key;
  makeMovable(section, heading, title.textContent);
  counter.after(renderHideButton(room.key, title.textContent));

  const items = document.createElement('ul');
  items.append(...entries.map((entry) => entry.item));
  section.append(heading, items);

  return section;
}

function render(all) {

  lights = all;
  rooms = [];
  hiddenList.replaceChildren();
  list.replaceChildren(...groupByRoom(lights).map((group) => renderRoom(group, settings)));
  showSummary();
}

// Alles waarvoor de regels opnieuw opgebouwd moeten worden, in plaats van alleen bijgewerkt.
function layoutOf(all) {

  return JSON.stringify(all.map((light) => [light.id, light.name, light.room?.name, light.room?.groupId, light.brightness === null]));
}

function update(fresh) {

  if (layoutOf(fresh) !== layoutOf(lights)) {
    render(fresh);

    return;
  }

  const byId = new Map(fresh.map((light) => [light.id, light]));

  for (const { item, light } of rooms.flatMap((room) => room.entries)) {

    if (!light.busy && !light.dimming) {
      Object.assign(light, byId.get(light.id), { room: light.room });
      showState(item, light);
    }
  }

  showSummary();
}

// Veel gebeurtenissen vlak na elkaar leiden samen tot één keer ophalen.
async function refresh() {

  outdated = true;

  if (refreshing) {
    return;
  }

  refreshing = true;

  while (outdated) {
    await new Promise((resolve) => setTimeout(resolve, REFRESH_DELAY_MS));
    outdated = false;
    const request = latestRequest;

    try {
      const fresh = await fetchLights(settings);

      if (request === latestRequest) {
        update(fresh);
      }
    } catch (error) {
      showError(error, settings.address);
    }
  }

  refreshing = false;
}

async function watch() {

  stream?.abort();
  stream = new AbortController();
  const { signal } = stream;

  try {
    await watchEvents(settings, signal, () => {
      clearError();
      refresh();
    });
  } catch {
    // De melding hieronder is voor een verbroken en een geweigerde verbinding hetzelfde.
  }

  if (signal.aborted) {
    return;
  }

  problem.textContent = t('stream_interrupted');

  setTimeout(() => {

    if (!signal.aborted) {
      watch();
    }
  }, RECONNECT_MS);
}

async function load() {

  const request = ++latestRequest;

  stream?.abort();
  clearError();
  status.textContent = t('loading');

  const stored = await chrome.storage.local.get(['address', 'key', 'roomOrder', 'hiddenRooms', 'demo']);
  const { address, key } = stored;
  roomOrder = stored.roomOrder ?? [];
  hiddenRooms = stored.hiddenRooms ?? [];

  // In de demo bestaat de bridge alleen in het geheugen: geen adres, key of toestemming nodig.
  const demo = Boolean(stored.demo);
  demoBanner.hidden = !demo;

  if (!demo && (!address || !key)) {
    list.replaceChildren();
    hiddenBox.hidden = true;
    status.textContent = t('need_pairing');

    // Bij een eerste start meteen naar het instellingenscherm.
    openSettings();

    return;
  }

  if (!demo && !await chrome.permissions.contains({ origins: [permissionPattern(address)] })) {
    list.replaceChildren();
    hiddenBox.hidden = true;
    status.textContent = t('need_access');

    return;
  }

  try {
    const connection = demo ? { demo: true } : { address, key };
    const result = await fetchLights(connection);

    if (request !== latestRequest) {
      return;
    }

    settings = connection;
    render(result);
    watch();
  } catch (error) {

    if (request !== latestRequest) {
      return;
    }

    list.replaceChildren();
    hiddenBox.hidden = true;
    status.textContent = '';
    showError(error, address);
  }
}

document.querySelector('#refresh').addEventListener('click', load);
document.querySelector('#demo-leave').addEventListener('click', () => chrome.storage.local.remove('demo'));
initSettings(load);
list.addEventListener('dragover', dragOver);
list.addEventListener('drop', (event) => event.preventDefault());

// Alleen andere instellingen vragen om opnieuw laden; de volgorde van de kamers niet.
chrome.storage.onChanged.addListener((changes) => {

  if (changes.address || changes.key || changes.demo) {
    // Ook als de instellingen in een ander venster zijn aangepast, hoort dit paneel dan weer de lampen te tonen.
    closeSettings();
    load();
  }
});

await initI18n();
translatePage();
load();
