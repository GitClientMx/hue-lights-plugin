import { createKey, discoverBridges, normalizeAddress, permissionPattern } from './hue.js';

// De bridge geeft na een druk op de knop 30 seconden de tijd; we wachten iets langer.
const PAIR_ATTEMPTS = 20;
const PAIR_INTERVAL_MS = 2000;

const form = document.querySelector('#settings-form');
const addressInput = document.querySelector('#address');
const keyInput = document.querySelector('#key');
const searchButton = document.querySelector('#search');
const pairButton = document.querySelector('#pair');
const status = document.querySelector('#settings-status');
const help = document.querySelector('#pair-help');
const openBridge = document.querySelector('#pair-bridge');
const title = document.querySelector('h1');
const openButton = document.querySelector('#settings');

// Weggaan of opnieuw koppelen breekt een lopende koppeling af.
let pairing = 0;

function stopPairing() {

  pairing++;
  pairButton.disabled = false;
}

// state: info, busy, ok of error; het bepaalt de kleur en of er een draaiend pictogram bij staat.
function showStatus(message, state = 'info') {

  status.textContent = message;
  status.dataset.state = state;
  help.hidden = true;
}

/** Toont het instellingenscherm in het zijpaneel. */
export async function openSettings() {

  const { address, key } = await chrome.storage.local.get(['address', 'key']);

  addressInput.value = address ?? '';
  keyInput.value = key ?? '';
  showStatus('');
  title.textContent = 'Instellingen';
  document.body.classList.add('settings-open');
  window.scrollTo(0, 0);
  addressInput.focus();
}

function close() {

  stopPairing();
  title.textContent = 'Lampen';
  document.body.classList.remove('settings-open');
  openButton.focus();
}

function readAddress() {

  try {
    return normalizeAddress(addressInput.value);
  } catch {
    showStatus('Vul een geldig adres in, of klik op Zoek.', 'error');

    return null;
  }
}

// De vraag om toestemming moet direct uit de klik volgen, dus vóór ander wachtwerk.
async function askAccess(address) {

  const granted = await chrome.permissions.request({ origins: [permissionPattern(address)] });

  if (!granted) {
    showStatus('Zonder toestemming kan de extensie de bridge niet benaderen.', 'error');
  }

  return granted;
}

async function store(address, key, onSaved) {

  await chrome.storage.local.set({ address, key });
  close();
  onSaved();
}

async function search() {

  stopPairing();
  searchButton.disabled = true;
  showStatus('Zoeken…', 'busy');

  try {
    const addresses = await discoverBridges();

    if (!addresses.length) {
      showStatus('Geen bridge gevonden. Staat hij aan en zit je op hetzelfde netwerk? Anders vul je het adres zelf in.', 'error');
    } else {
      addressInput.value = addresses[0];

      if (addresses.length === 1) {
        showStatus('Bridge gevonden. Klik nu op Koppel.', 'ok');
      } else {
        showStatus(`Meer bridges gevonden: ${addresses.join(', ')}. Kies het juiste adres.`);
      }
    }
  } catch (error) {
    showStatus(error instanceof TypeError || error.name === 'TimeoutError' ? 'De zoekdienst is niet bereikbaar. Vul het adres zelf in.' : error.message, 'error');
  }

  searchButton.disabled = false;
}

async function pair(onSaved) {

  const address = readAddress();

  if (!address || !await askAccess(address)) {
    return;
  }

  const attempt = ++pairing;
  pairButton.disabled = true;
  showStatus('Druk nu op de ronde knop op de bridge. Ik wacht…', 'busy');

  try {

    for (let i = 0; i < PAIR_ATTEMPTS; i++) {
      const key = await createKey(address);

      if (attempt !== pairing) {
        return;
      }

      if (key) {
        await store(address, key, onSaved);

        return;
      }

      await new Promise((resolve) => setTimeout(resolve, PAIR_INTERVAL_MS));

      if (attempt !== pairing) {
        return;
      }
    }

    showStatus('De knop is niet ingedrukt. Klik op Koppel om het opnieuw te proberen.', 'error');
  } catch (error) {

    if (attempt !== pairing) {
      return;
    }

    // Een geweigerd certificaat en een onbereikbare bridge geven allebei een TypeError.
    if (error instanceof TypeError) {
      showStatus('Geen verbinding met de bridge. Meestal vertrouwt Edge het certificaat nog niet.', 'error');
      openBridge.href = address;
      help.hidden = false;
    } else {
      showStatus(error.name === 'TimeoutError' ? 'De bridge geeft geen antwoord. Klopt het adres?' : error.message, 'error');
    }
  }

  pairButton.disabled = false;
}

async function save(event, onSaved) {

  event.preventDefault();
  stopPairing();

  const address = readAddress();
  const key = keyInput.value.trim();

  if (!address) {
    return;
  }

  if (!key) {
    showStatus('Klik op Koppel, of vul bij Handmatig instellen een key in.', 'error');

    return;
  }

  if (await askAccess(address)) {
    await store(address, key, onSaved);
  }
}

/** Koppelt het instellingenscherm in het zijpaneel. onSaved loopt na een geslaagde opslag. */
export function initSettings(onSaved) {

  openButton.addEventListener('click', openSettings);
  searchButton.addEventListener('click', search);
  pairButton.addEventListener('click', () => pair(onSaved));
  document.querySelector('#back').addEventListener('click', close);
  form.addEventListener('submit', (event) => save(event, onSaved));
}
