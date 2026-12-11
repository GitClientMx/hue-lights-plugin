# Tekst voor de winkelvermelding

Kant-en-klare teksten voor Microsoft Edge Add-ons (Partner Center) en, als je daar ook publiceert, de Chrome Web Store. De naam en de korte omschrijving
komen uit de manifestvertalingen (`locales/index.mjs`, `app_name` en `app_description`); de rest vul je in de winkel in. Controleer in het formulier welke
velden en lengtes er gelden: die kunnen veranderen.

## Naam en omschrijvingen

**Naam:** Lights with Kaas (nl: Lampen met Kaas)

**Korte omschrijving (max. 132 tekens, staat ook in het manifest):**
- en: Control your Philips Hue lights from the side panel: switch, dim, group by room and put them in your own order.
- nl: Bedien je Philips Hue-lampen vanuit het zijpaneel: schakelen, dimmen, per kamer groeperen en zelf ordenen.

**Lange omschrijving (en):**

> Lights with Kaas puts your Philips Hue lights in the browser's side panel, so you can switch and dim them without leaving the page you are on.
>
> **What you can do**
> - See all your lights, grouped by room, and switch a single light or a whole room on or off.
> - Dim a light with a slider.
> - Drag rooms into your own order and hide the rooms you do not need. Your choices are remembered.
> - The panel updates by itself when something changes, for example when you use the Hue app or a wall switch.
> - Lights the bridge cannot reach are shown as unreachable, instead of looking switched on.
>
> **Easy setup**
> Click Search to find your Hue Bridge, click Pair and press the round button on the bridge. There is no account and you do not have to type a key.
> The bridge uses a certificate the browser does not know yet; the extension tells you what to do (open the bridge once and accept the warning).
>
> **No bridge? Try the demo**
> Click "Try the demo" in the settings to try everything with made-up lights: switching, dimming, rooms, ordering and hiding. Nothing leaves your browser.
>
> **Privacy**
> No accounts, no analytics, no tracking. The extension talks to the Hue Bridge on your own network and the developer receives no data. The only request
> to the outside is the optional search for your bridge, sent to Signify's discovery service when you click Search. Details: see the privacy policy.
>
> The interface is in English and Dutch (it follows your browser language, or choose in the settings).
> This extension is not made by, affiliated with or endorsed by Signify. Philips Hue is a trademark of Signify Holding.

**Lange omschrijving (nl):**

> Lampen met Kaas zet je Philips Hue-lampen in de zijbalk van de browser, zodat je ze kunt schakelen en dimmen zonder de pagina te verlaten waar je op zit.
>
> **Wat je kunt doen**
> - Al je lampen zien, per kamer gegroepeerd, en een lamp of een hele kamer aan of uit zetten.
> - Een lamp dimmen met een schuif.
> - Kamers slepen naar je eigen volgorde en kamers die je niet nodig hebt verbergen. Je keuzes worden onthouden.
> - Het paneel werkt zichzelf bij als er iets verandert, bijvoorbeeld als je de Hue-app of een wandschakelaar gebruikt.
> - Lampen die de bridge niet kan bereiken worden als niet bereikbaar getoond, in plaats van aan te lijken te staan.
>
> **Eenvoudig instellen**
> Klik op Zoek om je Hue Bridge te vinden, klik op Koppel en druk op de ronde knop op de bridge. Geen account, en je hoeft geen key over te typen.
> De bridge gebruikt een certificaat dat de browser nog niet kent; de extensie zegt wat je moet doen (open de bridge één keer en accepteer de waarschuwing).
>
> **Geen bridge? Probeer de demo**
> Klik bij de instellingen op "Probeer de demo" om alles te proberen met verzonnen lampen: schakelen, dimmen, kamers, ordenen en verbergen. Er verlaat niets je browser.
>
> **Privacy**
> Geen accounts, geen analyse, geen tracking. De extensie praat met de Hue Bridge in je eigen netwerk en de ontwikkelaar ontvangt geen gegevens. Het enige verzoek
> naar buiten is het optionele zoeken naar je bridge, naar de zoekdienst van Signify, als je op Zoek klikt. Details: zie het privacybeleid.
>
> De interface is in het Engels en Nederlands (volgt de taal van je browser, of kies in de instellingen).
> Deze extensie is niet gemaakt door, niet verbonden aan en niet goedgekeurd door Signify. Philips Hue is een merk van Signify Holding.

## Overige velden

- **Categorie:** Productiviteit (Productivity). Kies in het formulier een betere categorie als er een voor slimme huizen of lifestyle is.
- **Zoektermen (en):** lights, lamps, smart home, side panel, dimmer, rooms, light switch.
- **Zoektermen (nl):** lampen, verlichting, slim huis, zijbalk, dimmen, kamers, lichtschakelaar.
  Zet geen merknaam in de zoektermen: een winkel kan dat afkeuren. In de omschrijving staat Philips Hue wel, om te zeggen welke lampen het zijn.
- **Ondersteuning / website:** <https://github.com/GitClientMx/hue-lights-plugin> (issues: `/issues`).
- **Privacybeleid (URL):** <https://github.com/GitClientMx/hue-lights-plugin/blob/master/PRIVACY.md> (controleer dat de pagina opent zonder inloggen).
- **Logo:** `store/logo-300.png` (300 × 300 pixels; gemaakt door `npm run icons`).
- **Schermafbeeldingen:** `store/screenshots/` (1280 × 800; `npm run screenshots`). Engelse vermelding: `01-lights-en`, `02-pairing-en`, `03-dark-en`;
  Nederlandse vermelding: `01-lampen-nl`, `02-koppelen-nl`, `03-donker-nl`.

## Uitleg per permissie (voor de reviewers)

| Permissie | Waarom |
|---|---|
| `sidePanel` | De lampen staan in de zijbalk; de knop in de werkbalk opent hem. |
| `storage` | Bewaart het adres van de bridge, de application key, de volgorde van de kamers, de verborgen kamers en de taal, alleen op dit apparaat. |
| host `https://discovery.meethue.com/*` | De zoekdienst van Signify; alleen als de gebruiker op Zoek klikt, om het adres van de bridge te vinden. |
| optionele host `https://*/*` | Het adres van de bridge is voor elke gebruiker anders (een lokaal adres) en kan dus niet in het manifest staan. De extensie vraagt, bij het opslaan of koppelen, toegang tot dat ene adres. Ze krijgt nooit toegang tot andere sites. |

**Eén doel (single purpose):** de Philips Hue-lampen van de gebruiker tonen en bedienen in de zijbalk. Koppelen met de bridge, de volgorde en verborgen kamers en de
instellingen dienen alleen dat doel.

## Partner Center: single purpose en permission justification (Engels, zo te plakken)

Elk veld mag hoogstens 1000 tekens zijn. Komt er een permissie bij of valt er een weg, pas dit dan aan; een permissie die niet nodig is voor het ene doel
leidt tot afwijzing.

**Single purpose description:**

> Lights with Kaas lets the user see and control their Philips Hue lights in the browser's side panel: switching lights and rooms on and off, dimming, and
> putting the rooms in their own order or hiding them. Pairing with the user's own Hue Bridge and the settings (bridge address, key, language) only serve this
> purpose. The extension does nothing on web pages and does not read them. It talks to the user's Hue Bridge on the local network, and to Signify's discovery
> service only when the user clicks Search to find the bridge.

**sidePanel justification:**

> The lights, the pairing steps and the settings are shown in the browser's side panel, next to the page the user is on. The toolbar button opens the
> side panel.

**storage justification:**

> chrome.storage.local keeps the address of the user's Hue Bridge, the application key the bridge created for this extension, the order of the rooms, the
> rooms the user hid, and the interface language. This stays on this device only; nothing is synced and nothing is sent to the developer.

**Host permission justification** (`https://discovery.meethue.com/*`):

> This is the discovery service of Signify, the maker of Philips Hue. When the user clicks Search in the settings, the extension asks it which Hue Bridge is
> on the user's network and fills in the address. Nothing is sent to it otherwise, and the user can skip it by typing the address.

**Optional host permission justification** (`https://*/*`):

> A Hue Bridge has a local address (for example 192.168.x.x) that is different for every user, so it cannot be listed in the manifest. The extension
> asks for access with chrome.permissions.request, at the moment the user saves the settings or pairs, for exactly one address: the user's own bridge.
> The browser shows this request to the user. The extension never has access to other websites and does not read or change any web page.

## Notities voor de testers (certificering)

De extensie bedient lampen via een Philips Hue Bridge, en testers hebben meestal geen bridge. Daarom heeft ze een demomodus met verzonnen lampen, zonder netwerk en
zonder toestemmingsvraag. Zeg dat vooraan in de notities. Plak dit:

> This extension controls Philips Hue lights through a Hue Bridge on the local network. You do not need a bridge to test it: there is a built-in demo with
> made-up lights.
>
> 1. Click the toolbar button. The side panel opens on the settings, because nothing is paired yet.
> 2. Click "Try the demo". The panel shows eight made-up lights in four rooms. Nothing is sent over the network and no permission is needed.
> 3. Try the controls: switch a light or a whole room (the switch in the room's heading), drag a light's slider to dim it, drag a room by its heading
>    (or use the arrow keys on its grip) to reorder, and click the crossed-out eye to hide a room; hidden rooms come back under "Hidden rooms" at the bottom.
>    The light in the garden is unreachable on purpose, to show how the extension handles that.
> 4. Click "Leave demo" in the banner to return to the settings. The language list at the bottom of the settings switches between English and Dutch.
>
> Pairing with a real bridge works as follows: "Search" asks Signify's discovery service (discovery.meethue.com) for bridges on the network, and "Pair" asks the
> browser for access to that one address and then waits for the button on the bridge to be pressed. The bridge uses a self-signed certificate, so the
> extension shows a link to open the bridge once and accept the browser's warning; this is expected. No data is sent to the developer.
> Optional video of the flow with a real bridge: <DEMO-VIDEO-URL>

## Versies

- `1.0.0`: eerste publicatie. Bij een update: verhoog `version` in `package.json` én `extension/manifest.json` (`npm run package` controleert dat ze gelijk zijn).
