/*
 * Maakt de schermafbeeldingen voor de winkel: store/screenshots/*.png (1280 x 800), in het Engels en het Nederlands.
 *
 *   npm run screenshots
 *
 * Microsoft Edge (headless) laat de echte extensie draaien met een nagebootste bridge met verzonnen kamers en lampen. Het zijpaneel wordt
 * gefotografeerd en naast een bijschrift gezet. Het zijn dus echte afbeeldingen van de interface, maar niet van de extensie in een echte Edge,
 * en er komt niets van een echte bridge in voor. Pas je de interface aan, draai het script dan opnieuw.
 *
 * Geen afhankelijkheden; Edge moet geïnstalleerd zijn (of zet EDGE_PATH).
 */
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

/** Een verbinding met één tabblad van Edge via het DevTools-protocol. */
class Tab {
  /** @param {WebSocket} socket De verbinding. */
  constructor(socket) {

    this.socket = socket;
    this.id = 0;
  }

  /**
   * Stuurt een opdracht en wacht op het antwoord.
   *
   * @param {string} method De naam van de opdracht.
   * @param {object} params De parameters.
   * @returns {Promise<object>} Het resultaat.
   */
  send(method, params = {}) {

    return new Promise((resolve) => {
      const id = ++this.id;
      const listen = (event) => {
        const message = JSON.parse(event.data);

        if (message.id === id) {
          this.socket.removeEventListener("message", listen);
          resolve(message.result);
        }
      };

      this.socket.addEventListener("message", listen);
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  /**
   * Voert JavaScript uit in de pagina.
   *
   * @param {string} expression De code.
   * @returns {Promise<unknown>} De uitkomst.
   */
  async evaluate(expression) {

    const reply = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });

    if (reply.exceptionDetails) {
      throw new Error(reply.exceptionDetails.exception?.description ?? "fout in de pagina");
    }

    return reply.result.value;
  }

  /**
   * Wacht tot een uitdrukking waar is.
   *
   * @param {string} expression De uitdrukking.
   * @param {number} seconds De wachttijd.
   */
  async waitFor(expression, seconds = 15) {

    for (let i = 0; i < seconds * 5; i++) {
      if (await this.evaluate(expression).catch(() => false)) {
        return;
      }

      await sleep(200);
    }

    throw new Error(`Time-out bij: ${expression}`);
  }

  /**
   * Klikt echt met de muis, zodat de browser het als gebruikersactie ziet (nodig voor toestemmingsvragen).
   *
   * @param {string} selector Het element.
   */
  async click(selector) {

    const point = await this.evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({ block: "nearest" }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);

    for (const type of ["mousePressed", "mouseReleased"]) {
      await this.send("Input.dispatchMouseEvent", { type, ...point, button: "left", clickCount: 1 });
    }
  }

  /**
   * Maakt een schermafbeelding.
   *
   * @param {number} width De breedte.
   * @param {number} height De hoogte.
   * @returns {Promise<Buffer>} De PNG.
   */
  async shot(width, height) {

    await this.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await sleep(400);

    return Buffer.from((await this.send("Page.captureScreenshot")).data, "base64");
  }
}

/** Maakt de winkelafbeeldingen. */
class Screenshots {
  /** De poort voor het DevTools-protocol. */
  static PORT = 9344;

  /** Het adres van de nagebootste bridge; de testkopie van de extensie krijgt er toegang toe. */
  static BRIDGE = "192.168.1.10";

  /** De verzonnen lampen per taal: [kamer, [[lamp, aan, helderheid, bereikbaar]]]. */
  static HOUSES = {
    en: [
      ["Living room", [["Ceiling light", true, 80, true], ["Sofa", true, 45, true], ["Dining table", false, 100, true]]],
      ["Kitchen", [["Counter", true, 100, true], ["Island", false, 60, true]]],
      ["Bedroom", [["Bedside left", false, 30, true], ["Bedside right", false, 30, true]]],
      ["Garden", [["Garden light", true, 100, false]]],
    ],
    nl: [
      ["Woonkamer", [["Plafondlamp", true, 80, true], ["Bank", true, 45, true], ["Eettafel", false, 100, true]]],
      ["Keuken", [["Aanrecht", true, 100, true], ["Kookeiland", false, 60, true]]],
      ["Slaapkamer", [["Nachtlampje links", false, 30, true], ["Nachtlampje rechts", false, 30, true]]],
      ["Tuin", [["Tuinlamp", true, 100, false]]],
    ],
  };

  /** De afbeeldingen: scène, taal, bestandsnaam, kop en onderschrift. */
  static SHOTS = [
    ["lights", "en", "01-lights-en", "All your lights, grouped by room", "Switch, dim and arrange them in your own order."],
    ["pairing", "en", "02-pairing-en", "Set up in two steps", "Search for your bridge, press its button, and you are done."],
    ["dark", "en", "03-dark-en", "Light or dark, always in view", "Hide rooms you do not need and bring them back at the bottom."],
    ["lights", "nl", "01-lampen-nl", "Al je lampen, per kamer", "Schakel, dim en ordenen ze in je eigen volgorde."],
    ["pairing", "nl", "02-koppelen-nl", "In twee stappen ingesteld", "Zoek je bridge, druk op de knop en klaar."],
    ["dark", "nl", "03-donker-nl", "Licht of donker, altijd in beeld", "Verberg kamers die je niet nodig hebt en haal ze onderaan terug."],
  ];

  /**
   * Zoekt Microsoft Edge.
   *
   * @returns {string} Het pad naar msedge.exe.
   */
  static edge() {

    const candidates = [
      process.env.EDGE_PATH,
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
      "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    ];
    const found = candidates.find((candidate) => candidate && existsSync(candidate));

    if (!found) {
      throw new Error("Microsoft Edge niet gevonden; zet EDGE_PATH");
    }

    return found;
  }

  /**
   * Maakt het script dat de bridge nabootst, voor één taal. Het draait vóór de code van de pagina.
   *
   * @param {string} language De taal van de namen.
   * @returns {string} De code.
   */
  static fakeBridge(language) {

    return `(() => {
      const houses = ${JSON.stringify(Screenshots.HOUSES[language])};
      const lights = [];
      const connections = [];
      const rooms = [];
      let n = 0;

      for (const [name, members] of houses) {
        const room = { id: 'room-' + name, children: [], services: [{ rtype: 'grouped_light', rid: 'group-' + name }], metadata: { name } };

        for (const [lamp, on, brightness, reachable] of members) {
          const device = 'device-' + (++n);
          room.children.push({ rid: device, rtype: 'device' });
          lights.push({ id: 'light-' + n, owner: { rid: device }, metadata: { name: lamp }, on: { on }, dimming: { brightness } });
          connections.push({ owner: { rid: device }, status: reachable ? 'connected' : 'connectivity_issue' });
        }

        rooms.push(room);
      }

      const data = { light: lights, zigbee_connectivity: connections, room: rooms };

      const realFetch = window.fetch.bind(window);

      window.fetch = async (url, options) => {
        const address = String(url);

        // Bestanden van de extensie zelf, zoals de vertalingen, komen gewoon uit het pakket.
        if (address.startsWith('chrome-extension:')) {
          return realFetch(url, options);
        }

        if (address.includes('/eventstream/')) {
          return new Response(new ReadableStream({ start() {} }));
        }

        // De knop op de bridge wordt nooit ingedrukt: de bridge blijft "nog niet" zeggen.
        if (address.endsWith('/api')) {
          return new Response(JSON.stringify([{ error: { type: 101, description: 'link button not pressed' } }]));
        }

        return new Response(JSON.stringify({ errors: [], data: data[address.split('resource/')[1]] }));
      };
    })()`;
  }

  /**
   * Zet het paneel in een pagina met een kop en onderschrift, in 1280 x 800.
   *
   * @param {string} panel Het pad naar de PNG van het paneel.
   * @param {string} title De kop.
   * @param {string} caption Het onderschrift.
   * @param {boolean} dark Of de achtergrond donker is.
   * @returns {string} De HTML.
   */
  static compose(panel, title, caption, dark) {

    const [from, to, text, soft] = dark ? ["#14171f", "#232a3a", "#f3f5fa", "#aab3c8"] : ["#eaf1fb", "#d3e2f7", "#142033", "#4a5a73"];

    return `<!doctype html><meta charset="utf-8"><style>
      html, body { margin: 0; width: 1280px; height: 800px; overflow: hidden; font-family: "Segoe UI", system-ui, sans-serif; }
      body { display: flex; background: linear-gradient(135deg, ${from}, ${to}); color: ${text}; }
      .copy { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 0 80px; }
      h1 { margin: 0 0 18px; font-size: 56px; line-height: 1.1; }
      p { margin: 0; font-size: 26px; line-height: 1.4; color: ${soft}; max-width: 640px; }
      img { width: 360px; height: 800px; display: block; box-shadow: -12px 0 40px rgba(0, 0, 0, ${dark ? 0.5 : 0.18}); }
    </style><div class="copy"><h1>${title}</h1><p>${caption}</p></div><img src="${pathToFileURL(panel).href}">`;
  }

  /**
   * Opent een tabblad.
   *
   * @param {string} url Het adres.
   * @returns {Promise<Tab>} Het tabblad.
   */
  static async open(url) {

    const target = await (await fetch(`http://127.0.0.1:${Screenshots.PORT}/json/new?${url}`, { method: "PUT" })).json();
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve) => socket.addEventListener("open", resolve));

    const tab = new Tab(socket);
    await tab.send("Page.enable");

    return tab;
  }

  /** Maakt alle afbeeldingen. */
  static async run() {

    const work = mkdtempSync(path.join(tmpdir(), "lights-shots-"));
    const extension = path.join(work, "extension");
    const outDir = path.join("store", "screenshots");

    // Een testkopie van de extensie met vooraf toegang tot de nagebootste bridge; de echte extensie blijft ongemoeid.
    cpSync("extension", extension, { recursive: true });
    const manifest = JSON.parse(readFileSync(path.join(extension, "manifest.json"), "utf8"));
    manifest.host_permissions = [...manifest.host_permissions, `https://${Screenshots.BRIDGE}/*`];
    writeFileSync(path.join(extension, "manifest.json"), JSON.stringify(manifest));
    mkdirSync(outDir, { recursive: true });

    const edge = spawn(Screenshots.edge(), [
      "--headless=new", `--user-data-dir=${path.join(work, "profile")}`, `--remote-debugging-port=${Screenshots.PORT}`,
      `--load-extension=${extension}`, "--no-first-run", "about:blank",
    ], { stdio: "ignore" });

    try {
      await sleep(4000);
      const targets = await (await fetch(`http://127.0.0.1:${Screenshots.PORT}/json/list`)).json();
      let panel = null;

      for (const target of targets.filter((t) => t.type === "service_worker" && t.url.endsWith("/background.js"))) {
        const tab = await Screenshots.open(`${target.url.replace("/background.js", "")}/sidepanel.html`);
        await sleep(1500);

        if (/Kaas/.test(await tab.evaluate("document.title"))) {
          panel = tab;
          break;
        }
      }

      if (!panel) {
        throw new Error("De extensie is niet geladen");
      }

      const compose = await Screenshots.open("about:blank");
      let script = null;
      let language = null;

      for (const [scene, lang, name, title, caption] of Screenshots.SHOTS) {
        if (lang !== language) {
          language = lang;

          if (script) {
            await panel.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: script });
          }

          script = (await panel.send("Page.addScriptToEvaluateOnNewDocument", { source: Screenshots.fakeBridge(lang) })).identifier;
        }

        const dark = scene === "dark";
        await panel.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
        await panel.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 1, mobile: false });

        const house = Screenshots.HOUSES[lang];
        const order = house.map(([room]) => `room-${room}`);
        const hidden = dark ? [order[3]] : [];
        const settings = scene === "pairing" ? { language: lang } : {
          language: lang,
          address: `https://${Screenshots.BRIDGE}`,
          key: "example",
          roomOrder: order,
          hiddenRooms: hidden,
        };

        await panel.evaluate("chrome.storage.local.clear()");
        await panel.evaluate(`chrome.storage.local.set(${JSON.stringify(settings)})`);
        await panel.send("Page.reload");

        if (scene === "pairing") {
          await panel.waitFor('document.body.classList.contains("settings-open")');
          await panel.evaluate(`document.querySelector("#address").value = "https://${Screenshots.BRIDGE}"`);
          await panel.click("#pair");
          await panel.waitFor('document.querySelector("#settings-status").dataset.state === "busy"');
        } else {
          await panel.waitFor('document.querySelectorAll("#lights li").length >= 8');

          if (dark) {
            await panel.evaluate('document.querySelector("#hidden-rooms").open = true');
          }
        }

        await panel.evaluate("document.activeElement?.blur()");
        const png = path.join(work, `${name}-panel.png`);
        writeFileSync(png, await panel.shot(360, 800));

        const page = path.join(work, `${name}.html`);
        writeFileSync(page, Screenshots.compose(png, title, caption, dark));
        await compose.send("Page.navigate", { url: pathToFileURL(page).href });
        await sleep(800);
        writeFileSync(path.join(outDir, `${name}.png`), await compose.shot(1280, 800));
        console.log(`${outDir}/${name}.png`);
      }
    } finally {
      edge.kill();
      await sleep(500);
      rmSync(work, { recursive: true, force: true });
    }
  }
}

await Screenshots.run();
