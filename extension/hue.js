const TIMEOUT_MS = 8000;

/** Maakt van '192.168.2.3' of 'https://192.168.2.3/' steeds 'https://192.168.2.3'. */
export function normalizeAddress(input) {

  const host = input.trim().replace(/^[a-z]+:\/\//i, '');

  return new URL(`https://${host}`).origin;
}

/** Het patroon waarvoor de extensie toestemming nodig heeft om de bridge te bereiken. */
export function permissionPattern(address) {

  return `https://${new URL(address).hostname}/*`;
}

/** Haalt alle lampen op via de Hue API v2, gesorteerd op naam. */
export async function fetchLights({ address, key }) {

  const response = await fetch(`${address}/clip/v2/resource/light`, {
    headers: { 'hue-application-key': key },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error('De bridge weigert de application key. Controleer de instellingen.');
  }

  if (!response.ok) {
    throw new Error(`De bridge antwoordde met status ${response.status}.`);
  }

  const body = await response.json();

  return body.data
    .map((light) => ({
      id: light.id,
      name: light.metadata.name,
      on: light.on.on,
      brightness: light.dimming?.brightness ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'nl', { numeric: true }));
}
