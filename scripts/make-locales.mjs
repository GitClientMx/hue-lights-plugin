/*
 * Maakt extension/_locales/<taal>/messages.json uit locales/index.mjs. Het manifest en de code lezen die bestanden.
 *
 *   npm run locales
 *
 * De bestanden staan wel in git, zodat de extensie zonder bouwstap te laden is; `npm test` controleert dat ze bij de bron passen.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { LANGUAGES, MESSAGES } from "../locales/index.mjs";

/** Zet de teksten om naar het formaat van chrome.i18n: { sleutel: { message } }. */
export function messagesFor(language) {

  return Object.fromEntries(Object.entries(MESSAGES).map(([key, texts]) => [key, { message: texts[language] }]));
}

/** Schrijft de bestanden. */
function run() {

  for (const language of LANGUAGES) {
    const dir = path.join("extension", "_locales", language);

    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "messages.json"), `${JSON.stringify(messagesFor(language), null, 2)}\n`);
  }

  console.log(`extension/_locales: ${Object.keys(MESSAGES).length} teksten in ${LANGUAGES.join(" en ")}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  run();
}
