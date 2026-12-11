/*
 * Controleert de vertalingen: elke sleutel die in extension/ of het manifest gebruikt wordt bestaat in beide talen, en en nl hebben
 * dezelfde invulwaarden, de naam en omschrijving passen in de winkel, de _locales-bestanden komen overeen met locales/index.mjs,
 * en i18n.js doet wat het belooft (taalkeuze, invulwaarden, aantallen, terugval).
 *
 *   npm test
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { LANGUAGES, MESSAGES } from "../locales/index.mjs";
import { messagesFor } from "./make-locales.mjs";

/** Zoekt de gebruikte vertaalsleutels en vergelijkt ze met de teksten. */
class I18nTest {
  /** De langste omschrijving en naam die de winkel toestaat. */
  static MAX_DESCRIPTION = 132;

  static MAX_NAME = 45;

  /**
   * Geeft de invulwaarden ({0}, {1}, …) in een tekst.
   *
   * @param {string} text De tekst.
   * @returns {string[]} De gesorteerde, unieke nummers.
   */
  static tokens(text) {

    return [...new Set([...text.matchAll(/\{(\d+)\}/g)].map((match) => match[1]))].sort();
  }

  /**
   * Zoekt de gebruikte sleutels in de bestanden van de extensie.
   *
   * @returns {{ used: Set<string>, plural: Set<string> }} De sleutels, en de voorvoegsels van telwoorden (tn).
   */
  static usedKeys() {

    const used = new Set();
    const plural = new Set();

    for (const name of readdirSync("extension")) {
      const file = path.join("extension", name);
      const text = /\.(js|html)$/.test(name) && name !== "i18n.js" ? readFileSync(file, "utf8") : "";

      for (const match of text.matchAll(/\bt\(\s*'([A-Za-z0-9_]+)'/g)) {
        used.add(match[1]);
      }

      for (const match of text.matchAll(/\btn\(\s*'([A-Za-z0-9_]+)'/g)) {
        plural.add(match[1]);
        used.add(`${match[1]}_one`);
        used.add(`${match[1]}_other`);
      }

      for (const match of text.matchAll(/data-i18n(?:-[a-z]+)?="([A-Za-z0-9_]+)"/g)) {
        used.add(match[1]);
      }
    }

    for (const match of readFileSync("extension/manifest.json", "utf8").matchAll(/__MSG_([A-Za-z0-9_]+)__/g)) {
      used.add(match[1]);
    }

    return { used, plural };
  }

  /** Controleert de sleutels en teksten en stopt met een fout als er iets niet klopt. */
  static run() {

    const { used } = I18nTest.usedKeys();
    const problems = [];

    for (const key of used) {
      if (!MESSAGES[key]) {
        problems.push(`sleutel zonder vertaling: ${key}`);
      }
    }

    for (const [key, texts] of Object.entries(MESSAGES)) {
      for (const language of LANGUAGES) {
        if (!texts[language]) {
          problems.push(`${key}: ontbrekende tekst (${language})`);
        } else if (texts[language].includes("$")) {
          problems.push(`${key}: een dollarteken heeft in een messages.json een eigen betekenis (${language})`);
        }
      }

      if (texts.nl && texts.en && I18nTest.tokens(texts.nl).join() !== I18nTest.tokens(texts.en).join()) {
        problems.push(`${key}: en en nl hebben niet dezelfde invulwaarden`);
      }
    }

    for (const language of LANGUAGES) {
      const description = MESSAGES.app_description[language].length;
      const name = MESSAGES.app_name[language].length;

      if (description > I18nTest.MAX_DESCRIPTION) {
        problems.push(`app_description (${language}) is ${description} tekens, de winkel staat er ${I18nTest.MAX_DESCRIPTION} toe`);
      }

      if (name > I18nTest.MAX_NAME) {
        problems.push(`app_name (${language}) is ${name} tekens, de winkel staat er ${I18nTest.MAX_NAME} toe`);
      }

      const file = `extension/_locales/${language}/messages.json`;
      let stored = "";

      try {
        stored = readFileSync(file, "utf8");
      } catch {
        problems.push(`${file} ontbreekt; draai npm run locales`);
      }

      if (stored && stored !== `${JSON.stringify(messagesFor(language), null, 2)}\n`) {
        problems.push(`${file} komt niet overeen met locales/index.mjs; draai npm run locales`);
      }
    }

    const unused = Object.keys(MESSAGES).filter((key) => !used.has(key));

    if (unused.length) {
      problems.push(`ongebruikte sleutel(s): ${unused.join(", ")}`);
    }

    if (problems.length) {
      throw new Error(`Vertalingen kloppen niet:\n- ${problems.join("\n- ")}`);
    }

    console.log(`ok  vertalingen: ${used.size} sleutels in ${LANGUAGES.join(" en ")}, _locales actueel`);
  }

  /** Draait i18n.js met een nagebootste browser: taalkeuze, invulwaarden, aantallen en terugval. */
  static async runtime() {

    const { currentLanguage, initI18n, t, tn } = await import(pathToFileURL(path.resolve("extension/i18n.js")).href);
    let stored = {};
    let browserLanguage = "nl-NL";

    globalThis.chrome = {
      storage: { local: { get: async () => stored } },
      i18n: { getUILanguage: () => browserLanguage },
      runtime: { getURL: (file) => file },
    };
    globalThis.fetch = async (url) => {
      const language = /_locales\/(\w+)\//.exec(url)[1];

      return { json: async () => messagesFor(language) };
    };

    await initI18n();
    assert.equal(currentLanguage(), "nl", "de taal van de browser");
    assert.equal(t("count_on", 3), "3 aan");
    assert.equal(tn("count_lights", 1), "1 lamp");
    assert.equal(tn("count_lights", 19), "19 lampen");
    assert.equal(t("bestaat_niet"), "bestaat_niet", "een ontbrekende sleutel valt op");

    stored = { language: "en" };
    await initI18n();
    assert.equal(currentLanguage(), "en", "de gekozen taal wint van die van de browser");
    assert.equal(t("count_on", 3), "3 on");
    assert.equal(tn("count_lights", 1), "1 light");
    assert.equal(tn("count_lights", 0), "0 lights");
    assert.equal(t("hidden_rooms", 2), "Hidden rooms (2)");

    stored = {};
    browserLanguage = "fr-FR";
    await initI18n();
    assert.equal(currentLanguage(), "en", "een andere browsertaal valt terug op Engels");

    console.log("ok  i18n.js: taalkeuze, invulwaarden, aantallen en terugval");
  }
}

I18nTest.run();
await I18nTest.runtime();
