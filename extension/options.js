import { normalizeAddress, permissionPattern } from './hue.js';

const form = document.querySelector('#form');
const addressInput = document.querySelector('#address');
const keyInput = document.querySelector('#key');
const status = document.querySelector('#status');

async function restore() {

  const { address, key } = await chrome.storage.local.get(['address', 'key']);

  addressInput.value = address ?? '';
  keyInput.value = key ?? '';
}

async function save(event) {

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
  addressInput.value = address;
  status.textContent = 'Opgeslagen.';
}

form.addEventListener('submit', save);
restore();
