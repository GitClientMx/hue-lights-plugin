import { normalizeAddress, permissionPattern } from './hue.js';

const form = document.querySelector('#settings-form');
const addressInput = document.querySelector('#address');
const keyInput = document.querySelector('#key');
const status = document.querySelector('#settings-status');
const title = document.querySelector('h1');
const openButton = document.querySelector('#settings');

async function open() {

  const { address, key } = await chrome.storage.local.get(['address', 'key']);

  addressInput.value = address ?? '';
  keyInput.value = key ?? '';
  status.textContent = '';
  title.textContent = 'Instellingen';
  document.body.classList.add('settings-open');
  window.scrollTo(0, 0);
  addressInput.focus();
}

function close() {

  title.textContent = 'Lampen';
  document.body.classList.remove('settings-open');
  openButton.focus();
}

async function save(event, onSaved) {

  event.preventDefault();

  let address;

  try {
    address = normalizeAddress(addressInput.value);
  } catch {
    status.textContent = 'Dit is geen geldig adres.';

    return;
  }

  // De vraag om toestemming moet direct uit de klik volgen, dus vóór ander wachtwerk.
  const granted = await chrome.permissions.request({ origins: [permissionPattern(address)] });

  if (!granted) {
    status.textContent = 'Zonder toestemming kan de extensie de bridge niet benaderen.';

    return;
  }

  await chrome.storage.local.set({ address, key: keyInput.value.trim() });
  close();
  onSaved();
}

/** Koppelt het instellingenscherm in het zijpaneel. onSaved loopt na een geslaagde opslag. */
export function initSettings(onSaved) {

  openButton.addEventListener('click', open);
  document.querySelector('#back').addEventListener('click', close);
  form.addEventListener('submit', (event) => save(event, onSaved));
}
