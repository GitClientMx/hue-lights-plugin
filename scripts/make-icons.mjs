/*
 * Tekent het icoon (wit kattenkopje met een gloeilamp) en schrijft extension/icons/icon{16,32,48,128}.png en het winkellogo store/logo-300.png.
 *
 *   npm run icons
 *
 * Geen afhankelijkheden: de vormen worden met supersampling gerasterd en met node:zlib als PNG opgeslagen.
 * Dezelfde kat als in summarize en favorites; hier met een gloeilamp als teken voor "lampen".
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";

const FUR = [248, 248, 251];
const FUR_SHADE = [226, 228, 236];
const RIM = [96, 100, 118];
const PINK = [240, 156, 172];
const EYE = [86, 170, 236];
const PUPIL = [18, 22, 34];
const WHISKER = [140, 144, 160];
const GLASS = [255, 200, 48];
const GLASS_EDGE = [196, 128, 8];
const GLOW = [255, 241, 176];
const SCREW = [136, 140, 156];
const SCREW_EDGE = [70, 74, 92];

/** Tekent het icoon met vormen in eenheidscoördinaten (0–1) en zet het om naar PNG. */
class IconMaker {
  /** De groottes die geschreven worden. */
  static SIZES = [16, 32, 48, 128];

  /** Aantal deelpunten per richting per pixel, voor gladde randen. */
  static SAMPLES = 4;

  /**
   * Geeft een test of een punt in een ellips ligt.
   *
   * @param {number} cx Middelpunt x.
   * @param {number} cy Middelpunt y.
   * @param {number} rx Straal in x.
   * @param {number} ry Straal in y.
   * @returns {(x: number, y: number) => boolean} De test.
   */
  static ellipse(cx, cy, rx, ry) {

    return (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  }

  /**
   * Geeft een test of een punt in een driehoek ligt.
   *
   * @param {number[]} a Eerste hoek.
   * @param {number[]} b Tweede hoek.
   * @param {number[]} c Derde hoek.
   * @returns {(x: number, y: number) => boolean} De test.
   */
  static triangle(a, b, c) {

    const side = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);

    return (x, y) => {
      const d1 = side(a, b, x, y);
      const d2 = side(b, c, x, y);
      const d3 = side(c, a, x, y);

      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
  }

  /**
   * Geeft een test of een punt op een lijnstuk met dikte en ronde uiteinden ligt, voor de snorharen en tekstregels.
   *
   * @param {number[]} a Begin.
   * @param {number[]} b Eind.
   * @param {number} width Dikte.
   * @returns {(x: number, y: number) => boolean} De test.
   */
  static segment(a, b, width) {

    return (x, y) => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));

      return Math.hypot(x - (a[0] + t * dx), y - (a[1] + t * dy)) <= width / 2;
    };
  }

  /**
   * Geeft een test of een punt in een rechthoek met afgeronde hoeken ligt.
   *
   * @param {number} x0 Linkerkant.
   * @param {number} y0 Bovenkant.
   * @param {number} x1 Rechterkant.
   * @param {number} y1 Onderkant.
   * @param {number} r Straal van de hoeken.
   * @returns {(x: number, y: number) => boolean} De test.
   */
  static roundedRect(x0, y0, x1, y1, r) {

    return (x, y) => {
      // Afstand tot de binnenrechthoek die r kleiner is; binnen r daarvan ligt het punt in de afgeronde vorm.
      const dx = Math.max(x0 + r - x, 0, x - (x1 - r));
      const dy = Math.max(y0 + r - y, 0, y - (y1 - r));

      return dx * dx + dy * dy <= r * r;
    };
  }

  /**
   * Spiegelt een punt in de verticale middenlijn.
   *
   * @param {number[]} p Het punt.
   * @returns {number[]} Het gespiegelde punt.
   */
  static mirror(p) {

    return [1 - p[0], p[1]];
  }

  /**
   * Geeft alle vormen van onder naar boven.
   *
   * @returns {{ color: number[]; contains: (x: number, y: number) => boolean; minSize?: number }[]} De vormen; `minSize` is de kleinste grootte waarop ze getekend worden.
   */
  static shapes() {

    const { ellipse, triangle, segment, roundedRect, mirror } = IconMaker;
    const ear = [[0.08, 0.04], [0.1, 0.52], [0.44, 0.26]];
    const earInner = [[0.11, 0.1], [0.125, 0.48], [0.4, 0.27]];
    const earPink = [[0.15, 0.18], [0.16, 0.42], [0.33, 0.3]];

    return [
      // Oren: een donkere rand, dan wit, dan roze; zonder rand valt een witte kat weg op een lichte werkbalk
      { color: RIM, contains: triangle(...ear) },
      { color: RIM, contains: triangle(...ear.map(mirror)) },
      { color: FUR, contains: triangle(...earInner) },
      { color: FUR, contains: triangle(...earInner.map(mirror)) },
      { color: PINK, contains: triangle(...earPink) },
      { color: PINK, contains: triangle(...earPink.map(mirror)) },
      // Kop met rand, en een lichte schaduw onderin voor wat diepte
      { color: RIM, contains: ellipse(0.5, 0.6, 0.42, 0.36) },
      { color: FUR_SHADE, contains: ellipse(0.5, 0.6, 0.395, 0.335) },
      { color: FUR, contains: ellipse(0.5, 0.575, 0.38, 0.305) },
      // Blauwe ogen met een smalle pupil, neus en grijze snorharen
      { color: EYE, contains: ellipse(0.34, 0.56, 0.07, 0.09) },
      { color: EYE, contains: ellipse(0.66, 0.56, 0.07, 0.09) },
      { color: PUPIL, minSize: 32, contains: ellipse(0.34, 0.56, 0.02, 0.075) },
      { color: PUPIL, minSize: 32, contains: ellipse(0.66, 0.56, 0.02, 0.075) },
      { color: PINK, contains: triangle([0.45, 0.67], [0.55, 0.67], [0.5, 0.73]) },
      { color: WHISKER, minSize: 32, contains: segment([0.14, 0.7], [0.36, 0.7], 0.025) },
      { color: WHISKER, minSize: 32, contains: segment([0.16, 0.78], [0.37, 0.74], 0.025) },
      { color: WHISKER, minSize: 32, contains: segment(mirror([0.14, 0.7]), mirror([0.36, 0.7]), 0.025) },
      { color: WHISKER, minSize: 32, contains: segment(mirror([0.16, 0.78]), mirror([0.37, 0.74]), 0.025) },
      // Gloeilamp rechtsonder: een gouden bol met donkere rand en een lichte glans, op een grijze schroefvoet
      { color: SCREW_EDGE, contains: roundedRect(0.675, 0.8, 0.835, 0.955, 0.035) },
      { color: SCREW, contains: roundedRect(0.7, 0.825, 0.81, 0.93, 0.02) },
      { color: SCREW_EDGE, minSize: 32, contains: segment([0.7, 0.865], [0.81, 0.865], 0.022) },
      { color: SCREW_EDGE, minSize: 32, contains: segment([0.7, 0.9], [0.81, 0.9], 0.022) },
      { color: GLASS_EDGE, contains: roundedRect(0.69, 0.72, 0.82, 0.82, 0.03) },
      { color: GLASS_EDGE, contains: ellipse(0.755, 0.6, 0.215, 0.205) },
      { color: GLASS, contains: roundedRect(0.705, 0.73, 0.805, 0.81, 0.02) },
      { color: GLASS, contains: ellipse(0.755, 0.6, 0.185, 0.175) },
      { color: GLOW, contains: ellipse(0.695, 0.545, 0.055, 0.075) },
    ];
  }

  /**
   * Rastert het icoon naar RGBA-pixels.
   *
   * @param {number} size De breedte en hoogte in pixels.
   * @returns {Buffer} De pixels, vier bytes per pixel.
   */
  static render(size) {

    const shapes = IconMaker.shapes().filter(s => size >= (s.minSize ?? 0));
    const pixels = Buffer.alloc(size * size * 4);
    const samples = IconMaker.SAMPLES;

    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        let r = 0;
        let g = 0;
        let b = 0;
        let covered = 0;

        for (let sy = 0; sy < samples; sy++) {
          for (let sx = 0; sx < samples; sx++) {
            const x = (px + (sx + 0.5) / samples) / size;
            const y = (py + (sy + 0.5) / samples) / size;
            const top = [...shapes].reverse().find(s => s.contains(x, y));

            if (top) {
              r += top.color[0];
              g += top.color[1];
              b += top.color[2];
              covered++;
            }
          }
        }

        const i = (py * size + px) * 4;

        if (covered) {
          pixels[i] = Math.round(r / covered);
          pixels[i + 1] = Math.round(g / covered);
          pixels[i + 2] = Math.round(b / covered);
          pixels[i + 3] = Math.round((covered / (samples * samples)) * 255);
        }
      }
    }

    return pixels;
  }

  /**
   * Maakt een PNG-blok.
   *
   * @param {string} type De naam van het blok (vier tekens).
   * @param {Buffer} data De inhoud.
   * @returns {Buffer} Het blok met lengte en controlegetal.
   */
  static chunk(type, data) {

    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);

    return out;
  }

  /**
   * Zet RGBA-pixels om naar een PNG-bestand.
   *
   * @param {number} size De breedte en hoogte in pixels.
   * @param {Buffer} rgba De pixels.
   * @returns {Buffer} Het PNG-bestand.
   */
  static encodePng(size, rgba) {

    const header = Buffer.alloc(13);
    header.writeUInt32BE(size, 0);
    header.writeUInt32BE(size, 4);
    header[8] = 8; // bitdiepte
    header[9] = 6; // RGBA

    const stride = size * 4;
    const raw = Buffer.alloc((stride + 1) * size);

    for (let y = 0; y < size; y++) {
      rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride); // filtertype 0 per rij
    }

    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      IconMaker.chunk("IHDR", header),
      IconMaker.chunk("IDAT", deflateSync(raw, { level: 9 })),
      IconMaker.chunk("IEND", Buffer.alloc(0)),
    ]);
  }

  /** Schrijft de extensie-iconen naar `extension/icons` (in het pakket) en het logo voor de winkel naar `store/` (niet in het pakket). */
  static async run() {

    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const outDir = path.join(root, "extension", "icons");
    const storeDir = path.join(root, "store");
    await mkdir(outDir, { recursive: true });
    await mkdir(storeDir, { recursive: true });

    for (const size of IconMaker.SIZES) {
      await writeFile(path.join(outDir, `icon${size}.png`), IconMaker.encodePng(size, IconMaker.render(size)));
      console.log(`icon${size}.png`);
    }

    // Edge Add-ons vraagt een logo van 300 x 300 pixels voor de vermelding.
    await writeFile(path.join(storeDir, "logo-300.png"), IconMaker.encodePng(300, IconMaker.render(300)));
    console.log("store/logo-300.png");
  }
}

await IconMaker.run();
