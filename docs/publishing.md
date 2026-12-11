# Publiceren in de winkel

Stappenplan voor Microsoft Edge Add-ons (hoofddoel) en, optioneel, de Chrome Web Store. Het pakket is een gewone Manifest V3-extensie en werkt in beide.
De winkelschermen veranderen; gebruik dit als checklist en volg de actuele uitleg van de winkel:
[Edge: extensie publiceren](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension) en
[Chrome: privacyvelden invullen](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy).

## 1. Voorbereiding in de repo (klaar)

- [x] Tweetalig (Engels en Nederlands): `locales/index.mjs` is de bron, `npm run locales` maakt `extension/_locales/`; het manifest gebruikt `__MSG_…__` en
  `default_locale: "en"`. De interface volgt de browser of de keuze in de instellingen. `npm test` bewaakt de vertalingen.
- [x] Versie `1.0.0` in `package.json` en `extension/manifest.json`.
- [x] Weinig permissies: `sidePanel` en `storage`, één vaste host (de zoekdienst van Signify) en de toegang tot het adres van de bridge, die pas bij het opslaan wordt gevraagd.
- [x] Privacybeleid: [PRIVACY.md](../PRIVACY.md) (Engels) en [PRIVACY.nl.md](../PRIVACY.nl.md).
- [x] Teksten voor de vermelding, uitleg per permissie en testnotities: [store-listing.md](store-listing.md).
- [x] Logo van 300 × 300 pixels: `store/logo-300.png` (`npm run icons`).
- [x] Schermafbeeldingen (1280 × 800, Engels en Nederlands) in `store/screenshots/`, gemaakt met `npm run screenshots` (zie hieronder).
- [x] Demomodus (`extension/demo.js`): reviewers en nieuwsgierige gebruikers proberen alles met verzonnen lampen, zonder bridge en zonder netwerk. `npm test` bewaakt hem.
- [x] `npm run package` maakt `release/edge-lights-<versie>.zip`: manifest in de root, zonder sourcemaps. Het vernieuwt eerst de vertalingen en controleert dan de
  versies, de naam en omschrijving, de maten van de iconen, en of alle bestanden erin zitten en er niets van internet geladen wordt.

## 2. Zelf nog te doen

1. **Testen in Edge met je eigen bridge.** Laad `extension/` via `edge://extensions` (Ontwikkelaarsmodus, "Uitgepakte extensie laden") en loop alles door:
   zoeken, koppelen, lampen en kamers schakelen, dimmen, slepen en verbergen, bijwerken vanuit de Hue-app, en beide interfacetalen. Test daarna het pakket zelf:
   `npm run package`, pak de zip uit en laad die map. Doe dit ook met een **schone Edge-profiel** (of na het verwijderen van de extensie), zodat je de eerste start ziet
   en de vraag om toestemming voor het adres van de bridge. Die vraag komt in de geautomatiseerde tests niet voor (daar is de toegang vooraf gegeven), dus controleer haar zelf.
2. **Schermafbeeldingen controleren.** Ze staan in `store/screenshots/` (1280 × 800): de lampen per kamer, het koppelen en het donkere thema, in het Engels en het
   Nederlands. Ze zijn gemaakt met `npm run screenshots`: Microsoft Edge (headless) laat de echte extensie draaien met een nagebootste bridge met verzonnen
   kamers en lampen. Er komt niets van jouw huis in voor. Het zijn echte afbeeldingen van de interface, maar niet van de extensie in een echte Edge.
3. **Een demo-video opnemen (optioneel).** De demomodus laat reviewers alles proberen, dus een video is niet meer nodig. Hij helpt wel bij de koppeling met een echte
   bridge, die een tester niet kan zien: zoeken, koppelen, het certificaat. Wil je er een: 1 tot 2 minuten, als niet-openbare video, en vul de link in bij de testnotities
   in `store-listing.md` (`<DEMO-VIDEO-URL>`). Laat die regel anders weg.
4. **Privacybeleid online zetten.** De repository is openbaar. Controleer dat
   <https://github.com/GitClientMx/hue-lights-plugin/blob/master/PRIVACY.md> zonder inloggen opent. Dat adres vul je in de winkel in.
5. **Account aanmaken.** Edge: [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview) met een Microsoft-account; vul de gegevens van
   de uitgever in. Chrome: een Google-account en de eenmalige registratie in het Developer Dashboard (kosten en identiteitscontrole: controleer in het dashboard).
6. **Indienen.** Maak een nieuwe extensie, upload de zip, kies de talen (Engels en Nederlands), plak de teksten uit `store-listing.md`, upload logo en
   schermafbeeldingen, vul de privacyvragen in (de extensie verzamelt niets; alleen het optionele zoeken stuurt het openbare IP-adres naar Signify, zoals elk
   webverzoek; het privacybeleid is verplicht) en plak de uitleg per permissie en de testnotities.
7. **Wachten op de review.** Je krijgt bericht over het resultaat. Bij afkeuring staat de reden in het bericht; pas aan, verhoog de versie en dien opnieuw in.
   Elke update doorloopt dezelfde review.

## 3. Punten waar reviewers op letten

- **Testbaarheid:** zonder Hue Bridge doet de extensie niets, en dat was de grootste kans op afwijzing. De demomodus ("Probeer de demo" in de instellingen) laat een tester
  alles proberen met verzonnen lampen; de testnotities in `store-listing.md` beginnen daarmee. Laat dat zo staan.
- **Brede optionele toegang:** het manifest heeft `optional_host_permissions: https://*/*`. Dat klinkt breed, maar het is nodig omdat het adres van de bridge voor
  iedereen anders is. De extensie vraagt in de praktijk toegang tot één adres, op het moment dat de gebruiker opslaat of koppelt. De uitleg staat in de permissietekst;
  laat die zo in het formulier staan.
- **Naam en merken:** de naam ("Lights with Kaas") bevat geen merk van een ander. Philips Hue en Signify worden alleen genoemd om te zeggen welke lampen het zijn,
  met de zin dat de extensie niet van Signify is. Houd dat zo in de vermelding en zet geen merknaam in de zoektermen.
- **Zelfondertekend certificaat:** de bridge gebruikt een certificaat dat de browser niet vertrouwt. De extensie zet dat niet uit; ze laat de gebruiker de bridge één keer
  openen en de waarschuwing zelf accepteren. Noem dat in de testnotities, zodat het niet als een fout wordt gezien.
- **Geen externe code:** alle code zit in het pakket; `npm run package` controleert dat de html geen script of stylesheet van internet laadt.
- **Gegevens naar derden:** alleen het zoeken naar de bridge stuurt een verzoek naar Signify (met het openbare IP-adres, zoals elk webverzoek), en alleen na een klik. Dat staat in het
  privacybeleid en in de beschrijving.

## 4. Updates uitbrengen

1. Verhoog de versie in `package.json` en `extension/manifest.json`.
2. `npm test`, `npm run package` (en `npm run screenshots` als de interface veranderd is).
3. Upload de nieuwe zip in de winkel en beschrijf de wijzigingen.
4. Commit en push; tag de versie (`git tag v1.0.1`).
