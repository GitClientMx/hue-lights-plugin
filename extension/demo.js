/*
 * Een nagebootste bridge voor de demomodus: verzonnen kamers en lampen in het geheugen, zodat de extensie te proberen is zonder Hue Bridge.
 * Dezelfde functies als de echte bridge in hue.js; hue.js schakelt hierheen als de verbinding `demo` is. Er gaat niets over het netwerk.
 * De stand blijft bewaard zolang het zijpaneel open is; opnieuw openen begint weer met dezelfde lampen.
 */
import { t } from './i18n.js';

/** Een korte wachttijd, zodat opdrachten aanvoelen zoals bij een echte bridge. */
const DELAY_MS = 150;

let house = null;

/** Maakt de verzonnen kamers en lampen, in de taal van het paneel. De derde waarde van een lamp is de helderheid. */
function build() {

  const rooms = [
    ['living', t('demo_room_living'), [[t('demo_light_ceiling'), true, 80], [t('demo_light_sofa'), true, 45], [t('demo_light_dining'), false, 100]]],
    ['kitchen', t('demo_room_kitchen'), [[t('demo_light_counter'), true, 100], [t('demo_light_island'), false, 60]]],
    ['bedroom', t('demo_room_bedroom'), [[t('demo_light_bedside_left'), false, 30], [t('demo_light_bedside_right'), false, 30]]],
    // Eén lamp zonder stroom, zodat je ook ziet hoe de extensie met een onbereikbare lamp omgaat.
    ['garden', t('demo_room_garden'), [[t('demo_light_garden'), true, 100, false]]],
  ];

  return rooms.map(([key, name, lamps]) => ({
    info: { id: `demo-room-${key}`, name, groupId: `demo-group-${key}` },
    lights: lamps.map(([lamp, on, brightness, reachable = true], index) => ({ id: `demo-light-${key}-${index}`, name: lamp, on, brightness, reachable })),
  }));
}

function state() {

  house ??= build();

  return house;
}

function find(id) {

  return state().flatMap((room) => room.lights).find((light) => light.id === id);
}

function pause() {

  return new Promise((resolve) => setTimeout(resolve, DELAY_MS));
}

/** Zet de demo terug naar het begin. */
export function resetDemo() {

  house = null;
}

/** De lampen, in dezelfde vorm als fetchLights in hue.js. */
export async function demoLights() {

  await pause();

  return state()
    .flatMap((room) => room.lights.map((light) => ({
      id: light.id,
      name: light.name,
      room: room.info,
      reachable: light.reachable,
      on: light.on && light.reachable,
      brightness: light.brightness,
    })))
    .sort((a, b) => a.name.localeCompare(b.name, 'nl', { numeric: true }));
}

/** Zet één lamp aan of uit. Een lamp zonder stroom geeft dezelfde fout als de echte bridge. */
export async function demoSetLight(id, on) {

  await pause();
  const light = find(id);

  if (!light.reachable) {
    throw new Error(t('error_light_unreachable'));
  }

  light.on = on;
}

/** Zet de helderheid van een lamp. */
export async function demoSetBrightness(id, brightness) {

  await pause();
  const light = find(id);

  if (!light.reachable) {
    throw new Error(t('error_light_unreachable'));
  }

  light.brightness = brightness;
}

/** Zet alle bereikbare lampen van een kamer aan of uit. */
export async function demoSetRoom(groupId, on) {

  await pause();

  for (const light of state().find((room) => room.info.groupId === groupId).lights) {
    if (light.reachable) {
      light.on = on;
    }
  }
}

/** Doet alsof er een eventstream is: meldt zich direct en blijft open tot signal wordt afgebroken. */
export async function demoWatch(signal, onChange) {

  onChange();

  await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
}
