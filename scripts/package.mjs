/*
 * Maakt het pakket voor de winkel: controleert het manifest, de vertalingen en de iconen, en zipt extension/ naar release/edge-lights-<versie>.zip.
 * De zip heeft het manifest in de root, zoals Edge Add-ons en de Chrome Web Store willen.
 *
 *   npm run package
 *
 * Er is geen bouwstap: de extensie is gewone JavaScript. Geen afhankelijkheden: de zip wordt met node:zlib geschreven
 * (bestandsvolgorde en tijdstempels vast, dus herhaalbaar). De zip-schrijver komt uit summarize en favorites.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { crc32, deflateRawSync } from "node:zlib";
import { LANGUAGES, MESSAGES } from "../locales/index.mjs";

/** Controleert en zipt het pakket. */
class Packager {
  /** Hoogstens zo veel tekens voor de naam van de extensie (Chrome Web Store; Edge houdt zich aan dezelfde grens). */
  static MAX_NAME = 45;

  /** Hoogstens zo veel tekens voor de omschrijving in het manifest. */
  static MAX_DESCRIPTION = 132;

  /** De map met de extensie. */
  static DIR = "extension";

  /** Bestanden die in elk pakket moeten zitten. */
  static REQUIRED = [
    "manifest.json",
    "background.js",
    "sidepanel.html",
    "sidepanel.js",
    "settings.js",
    "hue.js",
    "demo.js",
    "i18n.js",
    "styles.css",
    "icons/icon16.png",
    "icons/icon32.png",
    "icons/icon48.png",
    "icons/icon128.png",
    ...LANGUAGES.map((language) => `_locales/${language}/messages.json`),
  ];

  /**
   * Geeft alle bestanden onder een map, gesorteerd, met paden die met `/` gescheiden zijn.
   *
   * @param {string} dir De map.
   * @param {string} prefix Het pad van de map binnen de zip.
   * @returns {string[]} De paden, relatief aan `dir`.
   */
  static files(dir, prefix = "") {

    return readdirSync(dir, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : 1))
      .flatMap((entry) => (entry.isDirectory() ? Packager.files(path.join(dir, entry.name), `${prefix}${entry.name}/`) : [`${prefix}${entry.name}`]));
  }

  /**
   * Leest de breedte en hoogte van een PNG.
   *
   * @param {string} file Het bestand.
   * @returns {string} Bijvoorbeeld "128x128".
   */
  static pngSize(file) {

    const data = readFileSync(file);

    return `${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`;
  }

  /**
   * Controleert het manifest, de versie, de teksten en de iconen; stopt met een fout bij een probleem.
   *
   * @returns {{ version: string }} De versie van de extensie.
   */
  static check() {

    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    const manifest = JSON.parse(readFileSync(path.join(Packager.DIR, "manifest.json"), "utf8"));
    const problems = [];

    if (pkg.version !== manifest.version) {
      problems.push(`versies verschillen: package.json ${pkg.version}, manifest.json ${manifest.version}`);
    }

    if (!/^\d+(\.\d+){0,3}$/.test(manifest.version)) {
      problems.push(`versie ${manifest.version} is geen geldige extensieversie (1 tot 4 getallen met punten)`);
    }

    const text = (key) => MESSAGES[String(key).replace(/^__MSG_|__$/g, "")];
    const name = text(manifest.name);
    const description = text(manifest.description);

    for (const language of LANGUAGES) {
      if (!name?.[language] || name[language].length > Packager.MAX_NAME) {
        problems.push(`naam (${language}) ontbreekt of is langer dan ${Packager.MAX_NAME} tekens`);
      }

      if (!description?.[language] || description[language].length > Packager.MAX_DESCRIPTION) {
        problems.push(`omschrijving (${language}) ontbreekt of is langer dan ${Packager.MAX_DESCRIPTION} tekens`);
      }
    }

    if (manifest.default_locale !== LANGUAGES[0]) {
      problems.push(`default_locale in manifest.json moet "${LANGUAGES[0]}" zijn`);
    }

    for (const size of [16, 32, 48, 128]) {
      const found = Packager.pngSize(path.join(Packager.DIR, "icons", `icon${size}.png`));

      if (found !== `${size}x${size}`) {
        problems.push(`icons/icon${size}.png is ${found}, verwacht ${size}x${size}`);
      }
    }

    if (Packager.pngSize(path.join("store", "logo-300.png")) !== "300x300") {
      problems.push("store/logo-300.png is geen 300x300; draai npm run icons");
    }

    if (problems.length) {
      throw new Error(`Het pakket klopt niet:\n- ${problems.join("\n- ")}`);
    }

    return { version: manifest.version };
  }

  /**
   * Controleert de inhoud: alle vereiste bestanden, geen sourcemaps, en geen code die van buiten geladen wordt.
   *
   * @param {string[]} names De bestanden in extension/.
   */
  static checkContents(names) {

    const problems = [];
    const maps = names.filter((n) => n.endsWith(".map"));

    if (maps.length) {
      problems.push(`sourcemaps horen niet in het pakket: ${maps.join(", ")}`);
    }

    for (const required of Packager.REQUIRED) {
      if (!names.includes(required)) {
        problems.push(`ontbrekend in het pakket: ${required}`);
      }
    }

    // Winkels weigeren extensies die code van internet laden; alles hoort in het pakket te zitten.
    for (const name of names.filter((n) => n.endsWith(".html"))) {
      const html = readFileSync(path.join(Packager.DIR, name), "utf8");

      if (/<script[^>]+src=["']?(https?:)?\/\//i.test(html) || /<link[^>]+href=["']?(https?:)?\/\//i.test(html)) {
        problems.push(`${name} laadt een script of stylesheet van internet`);
      }
    }

    for (const name of names.filter((n) => n.endsWith(".js"))) {
      const code = readFileSync(path.join(Packager.DIR, name), "utf8");

      if (/\bimport\s*\(\s*["']https?:|\bimport\s[^;]*from\s*["']https?:|importScripts\s*\(\s*["']https?:/.test(code) || /\beval\s*\(/.test(code)) {
        problems.push(`${name} laadt code van internet of gebruikt eval`);
      }
    }

    if (problems.length) {
      throw new Error(`Het pakket klopt niet:\n- ${problems.join("\n- ")}`);
    }
  }

  /**
   * Schrijft een zip met de gegeven bestanden (deflate, UTF-8-namen, vaste tijdstempel 1980-01-01).
   *
   * @param {string} dir De map met de bestanden.
   * @param {string[]} names De paden binnen de zip.
   * @returns {Buffer} De zip.
   */
  static zip(dir, names) {

    const DOS_TIME = 0;
    const DOS_DATE = (0 << 9) | (1 << 5) | 1;
    const parts = [];
    const central = [];
    let offset = 0;

    for (const name of names) {
      const data = readFileSync(path.join(dir, name));
      const packed = deflateRawSync(data, { level: 9 });
      const nameBytes = Buffer.from(name, "utf8");
      const sum = crc32(data);

      const local = Buffer.alloc(30);
      local.writeUInt32LE(0x04034b50, 0);
      local.writeUInt16LE(20, 4);
      local.writeUInt16LE(0x0800, 6);
      local.writeUInt16LE(8, 8);
      local.writeUInt16LE(DOS_TIME, 10);
      local.writeUInt16LE(DOS_DATE, 12);
      local.writeUInt32LE(sum, 14);
      local.writeUInt32LE(packed.length, 18);
      local.writeUInt32LE(data.length, 22);
      local.writeUInt16LE(nameBytes.length, 26);
      parts.push(local, nameBytes, packed);

      const entry = Buffer.alloc(46);
      entry.writeUInt32LE(0x02014b50, 0);
      entry.writeUInt16LE(20, 4);
      entry.writeUInt16LE(20, 6);
      entry.writeUInt16LE(0x0800, 8);
      entry.writeUInt16LE(8, 10);
      entry.writeUInt16LE(DOS_TIME, 12);
      entry.writeUInt16LE(DOS_DATE, 14);
      entry.writeUInt32LE(sum, 16);
      entry.writeUInt32LE(packed.length, 20);
      entry.writeUInt32LE(data.length, 24);
      entry.writeUInt16LE(nameBytes.length, 28);
      entry.writeUInt32LE(offset, 42);
      central.push(entry, nameBytes);

      offset += local.length + nameBytes.length + packed.length;
    }

    const directory = Buffer.concat(central);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(names.length, 8);
    end.writeUInt16LE(names.length, 10);
    end.writeUInt32LE(directory.length, 12);
    end.writeUInt32LE(offset, 16);
    return Buffer.concat([...parts, directory, end]);
  }

  /** Voert alles uit en meldt het resultaat. */
  static run() {

    execFileSync(process.execPath, ["scripts/make-locales.mjs"], { stdio: "inherit" });

    const { version } = Packager.check();
    const names = Packager.files(Packager.DIR);
    Packager.checkContents(names);

    mkdirSync("release", { recursive: true });
    const target = path.join("release", `edge-lights-${version}.zip`);
    writeFileSync(target, Packager.zip(Packager.DIR, names));

    const size = statSync(target).size;
    console.log(`\n${target}: ${names.length} bestanden, ${(size / 1024).toFixed(0)} KB`);

    for (const name of names) {
      console.log(`  ${name}  (${(statSync(path.join(Packager.DIR, name)).size / 1024).toFixed(1)} KB)`);
    }
  }
}

Packager.run();
