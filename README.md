# Lampen met Kaas (Lights with Kaas)

Een extensie voor Microsoft Edge die je Philips Hue-lampen in het zijpaneel toont. Je schakelt en dimt ze, per kamer gegroepeerd, met een schakelaar voor de hele
kamer. Het paneel werkt zichzelf bij als er iets verandert, bijvoorbeeld via de Hue-app. De interface is Engels en Nederlands. Geen bridge bij de hand? Bij de
instellingen staat **Probeer de demo**, om alles te proberen met verzonnen lampen.

Sleep een kamer aan zijn kop om de volgorde te veranderen, of gebruik de pijltjestoetsen op de greep. Met het oog in de kop verberg je een kamer; onderaan, bij
**Verborgen kamers**, haal je die weer terug. De volgorde en de verborgen kamers worden onthouden.

| Lampen per kamer | Koppelen |
| --- | --- |
| <img src="store/screenshots/01-lampen-nl.png" alt="Het zijpaneel met lampen gegroepeerd per kamer, met schakelaars en helderheidsschuiven" width="420"> | <img src="store/screenshots/02-koppelen-nl.png" alt="Het instellingenscherm met de stappen Bridge en Koppelen" width="420"> |

Voorbeeldgegevens: de kamers en lampen op de afbeeldingen zijn verzonnen.

## Installeren

Vanuit de winkel: zodra de extensie in Microsoft Edge Add-ons staat, installeer je hem daar. Vanuit de bron:

1. Open `edge://extensions` en zet **Ontwikkelaarsmodus** aan.
2. Kies **Uitgepakte extensie laden** en selecteer de map `extension`.
3. Klik in de werkbalk op de knop van de extensie. Staat de knop er niet, maak hem dan zichtbaar via het menu Extensies.
4. Bij de eerste start opent het zijpaneel de instellingen. Klik op **Zoek** en daarna op **Koppel**, en druk binnen 30 seconden op de ronde knop op de bridge.
   De application key wordt vanzelf bewaard.

Zoeken gaat via `https://discovery.meethue.com`. Lukt dat niet, vul dan zelf het adres van de bridge in. Heb je al een key, dan kun je die invullen bij
**Handmatig instellen**. Onderaan de instellingen kies je de taal.

## Certificaat

De bridge gebruikt een certificaat dat Edge niet vertrouwt. Open `https://<adres-van-je-bridge>` een keer in een tabblad, ga door de waarschuwing heen en klik in
het zijpaneel op **Vernieuwen**. Komt de verbindingsfout later terug, doe dit dan opnieuw.

## Privacy

Er zijn geen accounts, geen analyse en geen tracking, en de ontwikkelaar ontvangt geen gegevens. Het adres van de bridge en de application key worden alleen op dit
apparaat bewaard (`chrome.storage.local`) en horen niet in deze repository. Zie [PRIVACY.md](PRIVACY.md) (Engels) en [PRIVACY.nl.md](PRIVACY.nl.md).

## Ontwikkelen en publiceren

Er is geen bouwstap: `extension/` is gewone JavaScript. De scripts hebben geen afhankelijkheden; Node 22 of nieuwer en Microsoft Edge zijn genoeg.

| Opdracht | Doet |
|---|---|
| `npm test` | Controleert de vertalingen (`locales/index.mjs` tegenover de code en `extension/_locales/`). |
| `npm run locales` | Maakt `extension/_locales/*/messages.json` uit `locales/index.mjs`. Doe dit na elke tekstwijziging. |
| `npm run icons` | Tekent de iconen en het winkellogo (`store/logo-300.png`). |
| `npm run screenshots` | Maakt de winkelafbeeldingen in `store/screenshots/`, met een nagebootste bridge. |
| `npm run package` | Controleert alles en maakt `release/edge-lights-<versie>.zip` voor de winkel. |

Zie [docs/publishing.md](docs/publishing.md) voor het stappenplan en [docs/store-listing.md](docs/store-listing.md) voor de teksten van de vermelding.

Deze extensie is niet gemaakt door, niet verbonden aan en niet goedgekeurd door Signify. Philips Hue is een merk van Signify Holding.
