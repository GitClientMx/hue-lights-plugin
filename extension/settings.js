import { createKey, discoverBridges, normalizeAddress, permissionPattern } from './hue.js';
import { STORAGE_KEY, t } from './i18n.js';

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
const languageSelect = document.querySelector('#language');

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

  const { address, key, [STORAGE_KEY]: language } = await chrome.storage.local.get(['address', 'key', STORAGE_KEY]);

  languageSelect.value = language ?? '';
  addressInput.value = address ?? '';
  keyInput.value = key ?? '';
  showStatus('');
  title.textContent = t('title_settings');
  document.body.classList.add('settings-open');
  window.scrollTo(0, 0);
  addressInput.focus();
}

/** Sluit het instellingenscherm en toont weer de lampen. */
export function closeSettings() {

  stopPairing();
  title.textContent = t('title_lights');
  document.body.classList.remove('settings-open');
  openButton.focus();
}

function readAddress() {

  try {
    return normalizeAddress(addressInput.value);
  } catch {
    showStatus(t('invalid_address'), 'error');

    return null;
  }
}

// De vraag om toestemming moet direct uit de klik volgen, dus vóór ander wachtwerk.
async function askAccess(address) {

  const granted = await chrome.permissions.request({ origins: [permissionPattern(address)] });

  if (!granted) {
    showStatus(t('no_permission'), 'error');
  }

  return granted;
}

async function store(address, key, onSaved) {

  await chrome.storage.local.set({ address, key });
  await chrome.storage.local.remove('demo');
  closeSettings();
  onSaved();
}

async function search() {

  stopPairing();
  searchButton.disabled = true;
  showStatus(t('searching'), 'busy');

  try {
    const addresses = await discoverBridges();

    if (!addresses.length) {
      showStatus(t('no_bridge_found'), 'error');
    } else {
      addressInput.value = addresses[0];

      if (addresses.length === 1) {
        showStatus(t('bridge_found'), 'ok');
      } else {
        showStatus(t('bridges_found', addresses.join(', ')));
      }
    }
  } catch (error) {
    showStatus(error instanceof TypeError || error.name === 'TimeoutError' ? t('discovery_unreachable') : error.message, 'error');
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
  showStatus(t('pair_waiting'), 'busy');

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

    showStatus(t('pair_timeout'), 'error');
  } catch (error) {

    if (attempt !== pairing) {
      return;
    }

    // Een geweigerd certificaat en een onbereikbare bridge geven allebei een TypeError.
    if (error instanceof TypeError) {
      showStatus(t('error_no_connection'), 'error');
      openBridge.href = address;
      help.hidden = false;
    } else {
      showStatus(error.name === 'TimeoutError' ? t('pair_no_answer') : error.message, 'error');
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
    showStatus(t('key_missing'), 'error');

    return;
  }

  if (await askAccess(address)) {
    await store(address, key, onSaved);
  }
}

/** Koppelt het instellingenscherm in het zijpaneel. onSaved loopt na een geslaagde opslag. */
export function initSettings(onSaved) {

  openButton.addEventListener('click', openSettings);
  languageSelect.addEventListener('change', async () => {

    if (languageSelect.value) {
      await chrome.storage.local.set({ [STORAGE_KEY]: languageSelect.value });
    } else {
      await chrome.storage.local.remove(STORAGE_KEY);
    }

    location.reload();
  });
  document.querySelector('#demo').addEventListener('click', async () => {

    await chrome.storage.local.set({ demo: true });
    closeSettings();
    onSaved();
  });
  searchButton.addEventListener('click', search);
  pairButton.addEventListener('click', () => pair(onSaved));
  document.querySelector('#back').addEventListener('click', closeSettings);
  form.addEventListener('submit', (event) => save(event, onSaved));
}
