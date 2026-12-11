/*
 * Test van de demomodus: extension/demo.js en de aansluiting in hue.js. Alles draait zonder netwerk: fetch bestaat niet, dus een
 * verzoek naar een bridge zou meteen mislukken.
 *
 *   npm test
 */
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { messagesFor } from "./make-locales.mjs";

let stored = { language: "en" };

globalThis.chrome = {
  storage: { local: { get: async () => stored } },
  i18n: { getUILanguage: () => "en-US" },
  runtime: { getURL: (file) => file },
};

// Alleen de vertalingen mogen worden opgehaald; elk ander verzoek is een fout in de demo.
globalThis.fetch = async (url) => {
  const language = /_locales\/(\w+)\//.exec(String(url))?.[1];

  if (!language) {
    throw new Error(`de demo deed een verzoek: ${url}`);
  }

  return { json: async () => messagesFor(language) };
};

const load = (file) => import(pathToFileURL(path.resolve("extension", file)).href);
const { initI18n } = await load("i18n.js");
const hue = await load("hue.js");
const demo = await load("demo.js");

await initI18n();
const settings = { demo: true };

/** De lamp met deze naam. */
const named = async (name) => (await hue.fetchLights(settings)).find((light) => light.name === name);

// De vorm komt overeen met die van de echte bridge, en de kamers hebben een groep.
const lights = await hue.fetchLights(settings);
assert.equal(lights.length, 8);
assert.deepEqual(Object.keys(lights[0]).sort(), ["brightness", "id", "name", "on", "reachable", "room"]);
assert.ok(lights.every((light) => light.room?.groupId), "elke lamp zit in een kamer met een groep");
assert.deepEqual([...new Set(lights.map((light) => light.room.name))].sort(), ["Bedroom", "Garden", "Kitchen", "Living room"]);
assert.deepEqual(lights.map((light) => light.name), [...lights.map((light) => light.name)].sort((a, b) => a.localeCompare(b, "nl", { numeric: true })), "gesorteerd op naam");

// Schakelen en dimmen blijven bewaard.
const sofa = await named("Sofa");
assert.equal(sofa.on, true);
await hue.setLight(settings, sofa.id, false);
assert.equal((await named("Sofa")).on, false);
await hue.setBrightness(settings, (await named("Island")).id, 25);
assert.equal((await named("Island")).brightness, 25);

// Een hele kamer: alleen bereikbare lampen volgen.
const living = (await named("Ceiling light")).room.groupId;
await hue.setRoom(settings, living, false);
assert.ok((await hue.fetchLights(settings)).filter((light) => light.room.groupId === living).every((light) => !light.on));
await hue.setRoom(settings, living, true);
assert.ok((await hue.fetchLights(settings)).filter((light) => light.room.groupId === living).every((light) => light.on));

// De lamp in de tuin heeft geen stroom: dezelfde fout als de echte bridge, en hij telt niet als aan.
const garden = await named("Garden light");
assert.equal(garden.reachable, false);
assert.equal(garden.on, false, "een onbereikbare lamp telt niet als aan");
await assert.rejects(() => hue.setLight(settings, garden.id, false), /cannot reach this light/);
await assert.rejects(() => hue.setBrightness(settings, garden.id, 10), /cannot reach this light/);
await hue.setRoom(settings, garden.room.groupId, true);
assert.equal((await named("Garden light")).on, false, "een kamerschakelaar maakt een onbereikbare lamp niet aan");

// De eventstream meldt zich direct en blijft open tot hij wordt afgebroken.
const controller = new AbortController();
let calls = 0;
let finished = false;
const watching = hue.watchEvents(settings, controller.signal, () => calls++).then(() => { finished = true; });
await new Promise((resolve) => setTimeout(resolve, 50));
assert.equal(calls, 1, "meldt zich direct bij het verbinden");
assert.equal(finished, false, "blijft open");
controller.abort();
await watching;
assert.equal(finished, true, "stopt na afbreken");

// Opnieuw beginnen, en de namen volgen de taal.
demo.resetDemo();
assert.equal((await named("Sofa")).on, true, "na reset weer de beginstand");

stored = { language: "nl" };
await initI18n();
demo.resetDemo();
assert.deepEqual([...new Set((await hue.fetchLights(settings)).map((light) => light.room.name))].sort(), ["Keuken", "Slaapkamer", "Tuin", "Woonkamer"]);

console.log("ok  demo: lampen, kamers, schakelen, dimmen, onbereikbare lamp, eventstream en taal");
