# Hue Lampen

Een extensie voor Microsoft Edge die je Philips Hue-lampen in het zijpaneel toont, ze aan en uit zet en ze dimt, gegroepeerd per kamer, met een schakelaar voor de hele kamer. Het paneel werkt zichzelf bij
als er iets verandert, bijvoorbeeld via de Hue-app.

Sleep een kamer aan zijn kop om de volgorde te veranderen, of gebruik de pijltjestoetsen op de greep. De volgorde
wordt onthouden.

Met het oog in de kop verberg je een kamer. Onderaan, bij **Verborgen kamers**, haal je die weer terug.

## Installeren

1. Open `edge://extensions` en zet **Ontwikkelaarsmodus** aan.
2. Kies **Uitgepakte extensie laden** en selecteer de map `extension`.
3. Klik in de werkbalk op **Hue Lampen**. Staat de knop er niet, maak hem dan zichtbaar via het menu Extensies.
4. Klik in het zijpaneel op **Instellingen**, vul in het paneel het adres van de bridge en je application key in en sla op.

## Certificaat

De bridge gebruikt een certificaat dat Edge niet vertrouwt. Open `https://<adres-van-je-bridge>` een keer in een
tabblad, ga door de waarschuwing heen en klik in het zijpaneel op **Vernieuwen**. Komt de verbindingsfout later
terug, doe dit dan opnieuw.

De application key wordt lokaal in Edge bewaard (`chrome.storage.local`) en hoort niet in deze repository.
