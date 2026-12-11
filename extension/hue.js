import { demoLights, demoSetBrightness, demoSetLight, demoSetRoom, demoWatch } from './demo.js';
import { t } from './i18n.js';

const TIMEOUT_MS = 8000;

// Wijzigingen aan deze resources veranderen wat het paneel toont; sensoren en knoppen niet.
const WATCHED_TYPES = new Set(['light', 'zigbee_connectivity', 'room']);

/** Maakt van '192.168.2.3' of 'https://192.168.2.3/' steeds 'https://192.168.2.3'. */
export function normalizeAddress(input) {

  const host = input.trim().replace(/^[a-z]+:\/\//i, '');

  return new URL(`https://${host}`).origin;
}

/** Het patroon waarvoor de extensie toestemming nodig heeft om de bridge te bereiken. */
export function permissionPattern(address) {

  return `https://${new URL(address).hostname}/*`;
}

/** Vraagt de zoekdienst van Philips welke bridges er op dit netwerk zijn. */
export async function discoverBridges() {

  const response = await fetch('https://discovery.meethue.com/', { signal: AbortSignal.timeout(TIMEOUT_MS) });

  if (response.status === 429) {
    throw new Error(t('error_discovery_rate'));
  }

  if (!response.ok) {
    throw new Error(t('error_discovery_status', response.status));
  }

  const bridges = await response.json();

  return bridges.map((bridge) => normalizeAddress(bridge.internalipaddress));
}

/** Vraagt de bridge om een application key. Geeft null zolang de knop op de bridge niet is ingedrukt. */
export async function createKey(address) {

  const response = await fetch(`${address}/api`, {
    method: 'POST',
    body: JSON.stringify({ devicetype: 'hue_lights#edge' }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  const [result] = await response.json();

  if (result.success) {
    return result.success.username;
  }

  // 101: de knop op de bridge is (nog) niet ingedrukt.
  if (result.error.type === 101) {
    return null;
  }

  throw new Error(result.error.description);
}

async function request({ address, key }, path, options = {}) {

  const response = await fetch(`${address}/clip/v2/resource/${path}`, {
    ...options,
    headers: { 'hue-application-key': key },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error(t('error_key_rejected'));
  }

  const body = await response.json().catch(() => null);

  // De bridge kan ook bij een geslaagde status fouten melden, bijvoorbeeld voor een lamp zonder stroom.
  if (body?.errors?.length) {
    const description = body.errors.map((error) => error.description).join(' ');

    if (description.includes('communication issues')) {
      throw new Error(t('error_light_unreachable'));
    }

    throw new Error(description);
  }

  if (!response.ok || !body) {
    throw new Error(t('error_bridge_status', response.status));
  }

  return body.data;
}

/** Zet één lamp aan of uit. */
export async function setLight(settings, id, on) {

  if (settings.demo) {
    return demoSetLight(id, on);
  }

  await request(settings, `light/${id}`, { method: 'PUT', body: JSON.stringify({ on: { on } }) });
}

/** Zet de helderheid van een lamp, als percentage van 1 tot 100. */
export async function setBrightness(settings, id, brightness) {

  if (settings.demo) {
    return demoSetBrightness(id, brightness);
  }

  await request(settings, `light/${id}`, { method: 'PUT', body: JSON.stringify({ dimming: { brightness } }) });
}

/** Zet alle lampen van een kamer in één keer aan of uit. */
export async function setRoom(settings, groupId, on) {

  if (settings.demo) {
    return demoSetRoom(groupId, on);
  }

  await request(settings, `grouped_light/${groupId}`, { method: 'PUT', body: JSON.stringify({ on: { on } }) });
}

function isRelevant(line) {

  if (!line.startsWith('data:')) {
    return false;
  }

  return JSON.parse(line.slice(5)).some((event) => event.data.some((resource) => WATCHED_TYPES.has(resource.type)));
}

/**
 * Luistert naar de eventstream van de bridge en roept onChange aan zodra er iets kan zijn veranderd,
 * ook direct na het verbinden. Eindigt als de bridge de verbinding sluit of signal wordt afgebroken.
 */
export async function watchEvents(settings, signal, onChange) {

  if (settings.demo) {
    return demoWatch(signal, onChange);
  }

  const { address, key } = settings;

  // EventSource kan geen headers meesturen, dus lezen we de stream zelf. Hier hoort geen timeout op.
  const response = await fetch(`${address}/eventstream/clip/v2`, {
    headers: { 'hue-application-key': key, accept: 'text/event-stream' },
    signal,
  });

  if (!response.ok) {
    throw new Error(t('error_bridge_status', response.status));
  }

  onChange();

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';

  for (;;) {
    const { value, done } = await reader.read();

    if (done) {
      return;
    }

    const lines = (buffer + value).split('\n');
    buffer = lines.pop();

    if (lines.some(isRelevant)) {
      onChange();
    }
  }
}

/** Haalt alle lampen op via de Hue API v2, gesorteerd op naam. */
export async function fetchLights(settings) {

  if (settings.demo) {
    return demoLights();
  }

  const [data, connections, rooms] = await Promise.all(['light', 'zigbee_connectivity', 'room'].map((path) => request(settings, path)));

  // Een kamer bevat apparaten, dus ook deze koppeling loopt via de eigenaar van de lamp.
  // Lampen uit dezelfde kamer delen hetzelfde object, zodat het paneel erop kan groeperen.
  const roomByDevice = new Map(rooms.flatMap((room) => {
    const info = { id: room.id, name: room.metadata.name, groupId: room.services.find((service) => service.rtype === 'grouped_light')?.rid ?? null };

    return room.children.map((child) => [child.rid, info]);
  }));

  // Bereikbaarheid hoort bij het apparaat waar de lamp deel van is, niet bij de lamp zelf.
  const unreachable = new Set(connections
    .filter((connection) => connection.status === 'disconnected' || connection.status === 'connectivity_issue')
    .map((connection) => connection.owner.rid));

  return data
    .map((light) => ({
      id: light.id,
      name: light.metadata.name,
      room: roomByDevice.get(light.owner.rid) ?? null,
      reachable: !unreachable.has(light.owner.rid),
      // De bridge onthoudt de laatste stand, ook als de lamp al lang geen stroom meer heeft.
      on: light.on.on && !unreachable.has(light.owner.rid),
      brightness: light.dimming?.brightness ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'nl', { numeric: true }));
}
