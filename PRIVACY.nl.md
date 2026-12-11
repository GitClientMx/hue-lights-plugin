# Privacybeleid – Lampen met Kaas (browserextensie)

*English version: [PRIVACY.md](PRIVACY.md). Laatst bijgewerkt: 11 december 2026.*

Lampen met Kaas is een browserextensie die je Philips Hue-lampen toont in de zijbalk van de browser en waarmee je ze kunt schakelen, dimmen en groeperen. Ze
praat met de Hue Bridge in **je eigen netwerk**. Dit beleid legt uit welke gegevens de extensie verwerkt en waar ze heen gaan.

**Kort gezegd:** de ontwikkelaar ontvangt geen gegevens van je. Er zijn geen accounts, geen analyse, geen tracking en geen advertenties. De extensie praat met
je eigen bridge, en alleen als je op Zoek klikt vraagt ze de zoekdienst van Signify welke bridge er in je netwerk staat.

## Wat de extensie van je bridge leest

Zolang de zijbalk open is, leest de extensie via je lokale netwerk van je Hue Bridge:

- je lampen en kamers: hun namen, of ze aan staan, hun helderheid en of de bridge ze kan bereiken;
- wijzigingen daarin, via de eventstream van de bridge, zodat het paneel actueel blijft.

Ze stuurt alleen opdrachten naar de bridge als je een schakelaar, een schuif of een kamerschakelaar gebruikt: een lamp of kamer aan of uit zetten, of een
helderheid instellen. Deze gegevens gaan rechtstreeks van je browser naar je bridge en nergens anders heen. De ontwikkelaar ziet ze nooit.

## Koppelen en je bridge zoeken

- **Zoeken.** Als je op **Zoek** klikt, vraagt de extensie de zoekdienst van Signify (`https://discovery.meethue.com`) welke bridge er in je netwerk staat. Zoals bij elk
  webverzoek weet Signify daardoor je openbare IP-adres, en Signify antwoordt met het lokale adres van je bridge. Wat Signify daarmee doet, valt onder het
  eigen privacybeleid van Signify, dat je op de website van Signify vindt. Je kunt deze stap overslaan door het adres zelf in te vullen.
- **Koppelen.** Als je op **Koppel** klikt, vraagt de extensie je bridge om een application key, nadat je op de knop van de bridge hebt gedrukt. De key wordt op je eigen bridge
  gemaakt en alleen naar die bridge gestuurd.

## Wat de extensie bewaart

| Gegeven | Waar | Waarom |
|---|---|---|
| Het adres van je bridge en je application key | `storage.local` (alleen dit apparaat) | Om je bridge te bereiken. Ze worden nooit gesynchroniseerd en alleen naar je bridge gestuurd. |
| De volgorde van de kamers, de kamers die je verborgen hebt en de taal van de interface | `storage.local` (alleen dit apparaat) | Om je keuzes te onthouden. |

Er wordt niets in de cloud bewaard, en de extensie gebruikt geen `storage.sync`.

## Permissies

| Permissie | Waarom |
|---|---|
| `sidePanel` | Om de lampen in de zijbalk van de browser te tonen. |
| `storage` | De instellingen hierboven, op dit apparaat. |
| `https://discovery.meethue.com/*` | Het zoeken naar je bridge, alleen als je op Zoek klikt. |
| Toegang tot het adres van je bridge (gevraagd bij het opslaan van de instellingen of het koppelen) | Om je lampen te lezen en te bedienen. De browser vraagt er om, alleen voor dat ene adres. |

## Wat de extensie niet doet

- Ze verzamelt geen analyse, gebruiksstatistieken of crashrapporten.
- Ze verkoopt of deelt geen gegevens en gebruikt gegevens niet voor advertenties.
- Ze leest geen webpagina's, tabbladen, browsegeschiedenis of cookies.
- Ze laadt of draait geen code van internet; alle code zit in het pakket.

## Jouw controle

Je kunt het adres en de key altijd in de instellingen aanpassen. Als je de extensie verwijdert, verdwijnt alles wat ze bewaarde. De application key is op je bridge gemaakt, dus
verwijderen van de extensie haalt hem daar niet weg; in de documentatie van Signify staat hoe je hem van de bridge verwijdert.

## Wijzigingen en contact

Als dit beleid verandert, staat de nieuwe versie op hetzelfde adres met een nieuwe datum. Vragen of verzoeken: open een issue op
<https://github.com/GitClientMx/hue-lights-plugin/issues>.

Deze extensie is niet gemaakt door, niet verbonden aan en niet goedgekeurd door Signify. Philips Hue is een merk van Signify Holding.
