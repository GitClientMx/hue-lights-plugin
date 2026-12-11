# Hue Lampen

Een extensie voor Microsoft Edge die je Philips Hue-lampen in het zijpaneel toont, ze aan en uit zet en ze dimt, gegroepeerd per kamer, met een schakelaar voor de hele kamer. Het paneel werkt zichzelf bij
als er iets verandert, bijvoorbeeld via de Hue-app.

Sleep een kamer aan zijn kop om de volgorde te veranderen, of gebruik de pijltjestoetsen op de greep. De volgorde
wordt onthouden.

Met het oog in de kop verberg je een kamer. Onderaan, bij **Verborgen kamers**, haal je die weer terug.

## Schermafbeeldingen

| Lampen per kamer | Instellingen |
| --- | --- |
| <img src="docs/screenshots/lampen.png" alt="Het zijpaneel met lampen gegroepeerd per kamer, met schakelaars en helderheidsschuiven" width="300"> | <img src="docs/screenshots/instellingen.png" alt="Het instellingenscherm met de stappen Bridge en Koppelen" width="300"> |

Voorbeeldgegevens: de kamers en lampen op de afbeeldingen zijn verzonnen.

## Installeren

1. Open `edge://extensions` en zet **Ontwikkelaarsmodus** aan.
2. Kies **Uitgepakte extensie laden** en selecteer de map `extension`.
3. Klik in de werkbalk op **Hue Lampen**. Staat de knop er niet, maak hem dan zichtbaar via het menu Extensies.
4. Bij de eerste start opent het zijpaneel de instellingen. Klik op **Zoek bridge** en daarna op **Koppel**, en druk
   binnen 30 seconden op de ronde knop op de bridge. De application key wordt vanzelf bewaard.

Zoeken gaat via `https://discovery.meethue.com`. Lukt dat niet, vul dan zelf het adres van de bridge in. Heb je al een
key, dan kun je die invullen bij **Handmatig instellen**.

## Certificaat

De bridge gebruikt een certificaat dat Edge niet vertrouwt. Open `https://<adres-van-je-bridge>` een keer in een
tabblad, ga door de waarschuwing heen en klik in het zijpaneel op **Vernieuwen**. Komt de verbindingsfout later
terug, doe dit dan opnieuw.

De application key wordt lokaal in Edge bewaard (`chrome.storage.local`) en hoort niet in deze repository.
