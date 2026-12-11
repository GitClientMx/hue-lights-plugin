/*
 * Alle teksten van de extensie, in het Engels (de basis) en het Nederlands; {0}, {1}, … zijn invulwaarden.
 * `npm run locales` maakt er `extension/_locales/<taal>/messages.json` van; het manifest gebruikt ze als `__MSG_sleutel__`,
 * de code via `t("sleutel")` (extension/i18n.js) en de HTML via `data-i18n="sleutel"`.
 * Een telwoord heeft twee sleutels, `<sleutel>_one` en `<sleutel>_other`, en wordt gelezen met `tn("<sleutel>", aantal)`.
 * `npm test` controleert dat elke gebruikte sleutel in beide talen bestaat. De omschrijving (app_description) mag hoogstens 132 tekens zijn.
 * Gebruik geen dollarteken in een tekst: in een messages.json heeft dat een eigen betekenis.
 */
export const LANGUAGES = ["en", "nl"];

export const MESSAGES = {
  // Manifest
  app_name: { en: "Lights with Kaas", nl: "Lampen met Kaas" },
  app_description: {
    en: "Control your Philips Hue lights from the side panel: switch, dim, group by room and put them in your own order.",
    nl: "Bedien je Philips Hue-lampen vanuit het zijpaneel: schakelen, dimmen, per kamer groeperen en zelf ordenen.",
  },
  action_title: { en: "Open the lights panel", nl: "Lampenpaneel openen" },

  // Kop van het zijpaneel
  title_lights: { en: "Lights", nl: "Lampen" },
  title_settings: { en: "Settings", nl: "Instellingen" },
  refresh: { en: "Refresh", nl: "Vernieuwen" },
  settings: { en: "Settings", nl: "Instellingen" },
  back: { en: "Back", nl: "Terug" },
  loading: { en: "Loading…", nl: "Laden…" },

  // Aantallen bovenaan en bij een kamer
  count_lights_one: { en: "{0} light", nl: "{0} lamp" },
  count_lights_other: { en: "{0} lights", nl: "{0} lampen" },
  count_on: { en: "{0} on", nl: "{0} aan" },
  count_unreachable: { en: "{0} unreachable", nl: "{0} niet bereikbaar" },
  room_all_off: { en: "all off", nl: "alles uit" },
  room_unreachable: { en: "unreachable", nl: "niet bereikbaar" },
  no_room: { en: "No room", nl: "Zonder kamer" },

  // Stand van een lamp
  state_off: { en: "Off", nl: "Uit" },
  state_on: { en: "On", nl: "Aan" },
  state_on_percent: { en: "On · {0}%", nl: "Aan · {0}%" },
  state_unreachable: { en: "Unreachable", nl: "Niet bereikbaar" },

  // Bediening
  brightness_label: { en: "Brightness of {0}", nl: "Helderheid van {0}" },
  room_switch_label: { en: "All lights in {0}", nl: "Alle lampen in {0}" },
  grip_label: { en: "Move {0} with the up or down arrow", nl: "{0} verplaatsen met pijl omhoog of omlaag" },
  grip_title: { en: "Drag to move", nl: "Sleep om te verplaatsen" },
  hide_room: { en: "Hide room", nl: "Kamer verbergen" },
  hide_room_label: { en: "Hide {0}", nl: "{0} verbergen" },
  hidden_rooms: { en: "Hidden rooms ({0})", nl: "Verborgen kamers ({0})" },
  show: { en: "Show", nl: "Tonen" },
  show_label: { en: "Show {0} again", nl: "{0} weer tonen" },

  // Meldingen in het zijpaneel
  need_pairing: { en: "Pair your bridge first in Settings.", nl: "Koppel eerst je bridge bij Instellingen." },
  need_access: {
    en: "The extension is not allowed to reach the bridge. Save the settings again.",
    nl: "De extensie mag de bridge niet benaderen. Sla de instellingen opnieuw op.",
  },
  stream_interrupted: {
    en: "Automatic updating was interrupted. Reconnecting…",
    nl: "Automatisch bijwerken is onderbroken. Er wordt opnieuw verbonden…",
  },
  help_open_bridge: { en: "Open the bridge in a tab", nl: "Open de bridge in een tabblad" },
  help_then_refresh: {
    en: ", accept the certificate warning, then click Refresh.",
    nl: ", accepteer de certificaatwaarschuwing en klik daarna op Vernieuwen.",
  },

  // Fouten van de bridge en de zoekdienst
  error_timeout: { en: "The bridge does not respond. Are you on the same network?", nl: "De bridge geeft geen antwoord. Zit je op hetzelfde netwerk?" },
  error_no_connection: {
    en: "No connection to the bridge. Usually Edge does not trust its certificate yet.",
    nl: "Geen verbinding met de bridge. Meestal vertrouwt Edge het certificaat nog niet.",
  },
  error_key_rejected: {
    en: "The bridge rejects the application key. Check the settings.",
    nl: "De bridge weigert de application key. Controleer de instellingen.",
  },
  error_light_unreachable: {
    en: "The bridge cannot reach this light. Is it powered on?",
    nl: "De bridge kan deze lamp niet bereiken. Staat er stroom op?",
  },
  error_bridge_status: { en: "The bridge answered with status {0}.", nl: "De bridge antwoordde met status {0}." },
  error_discovery_rate: {
    en: "The search service has been used too often. Try again later or enter the address yourself.",
    nl: "De zoekdienst is even te vaak gebruikt. Probeer het later of vul het adres zelf in.",
  },
  error_discovery_status: { en: "The search service answered with status {0}.", nl: "De zoekdienst antwoordde met status {0}." },

  // Instellingen: stap 1
  step_bridge: { en: "Bridge", nl: "Bridge" },
  bridge_hint: {
    en: "The address of your Hue Bridge on your network. Let it search, or enter it yourself.",
    nl: "Het adres van je Hue Bridge in je netwerk. Laat het zoeken, of vul het zelf in.",
  },
  address_label: { en: "Address", nl: "Adres" },
  search: { en: "Search", nl: "Zoek" },
  searching: { en: "Searching…", nl: "Zoeken…" },
  invalid_address: { en: "Enter a valid address, or click Search.", nl: "Vul een geldig adres in, of klik op Zoek." },
  bridge_found: { en: "Bridge found. Now click Pair.", nl: "Bridge gevonden. Klik nu op Koppel." },
  bridges_found: {
    en: "More bridges found: {0}. Choose the right address.",
    nl: "Meer bridges gevonden: {0}. Kies het juiste adres.",
  },
  no_bridge_found: {
    en: "No bridge found. Is it on, and are you on the same network? Otherwise enter the address yourself.",
    nl: "Geen bridge gevonden. Staat hij aan en zit je op hetzelfde netwerk? Anders vul je het adres zelf in.",
  },
  discovery_unreachable: {
    en: "The search service cannot be reached. Enter the address yourself.",
    nl: "De zoekdienst is niet bereikbaar. Vul het adres zelf in.",
  },

  // Instellingen: stap 2
  step_pair: { en: "Pairing", nl: "Koppelen" },
  pair_hint: {
    en: "Click Pair, then press the round button on the bridge within 30 seconds.",
    nl: "Klik op Koppel en druk daarna binnen 30 seconden op de ronde knop op de bridge.",
  },
  pair: { en: "Pair", nl: "Koppel" },
  pair_waiting: { en: "Now press the round button on the bridge. Waiting…", nl: "Druk nu op de ronde knop op de bridge. Ik wacht…" },
  pair_timeout: {
    en: "The button was not pressed. Click Pair to try again.",
    nl: "De knop is niet ingedrukt. Klik op Koppel om het opnieuw te proberen.",
  },
  pair_help_then: {
    en: ", accept the certificate warning, then click Pair again.",
    nl: ", accepteer de certificaatwaarschuwing en klik daarna weer op Koppel.",
  },
  pair_no_answer: { en: "The bridge does not respond. Is the address correct?", nl: "De bridge geeft geen antwoord. Klopt het adres?" },
  no_permission: {
    en: "Without permission the extension cannot reach the bridge.",
    nl: "Zonder toestemming kan de extensie de bridge niet benaderen.",
  },

  // Demomodus
  demo_hint: { en: "No bridge? Try it with made-up lights.", nl: "Geen bridge? Probeer het met verzonnen lampen." },
  demo_try: { en: "Try the demo", nl: "Probeer de demo" },
  demo_banner: { en: "Demo: these lights are made up.", nl: "Demo: deze lampen zijn verzonnen." },
  demo_leave: { en: "Leave demo", nl: "Demo verlaten" },
  demo_room_living: { en: "Living room", nl: "Woonkamer" },
  demo_room_kitchen: { en: "Kitchen", nl: "Keuken" },
  demo_room_bedroom: { en: "Bedroom", nl: "Slaapkamer" },
  demo_room_garden: { en: "Garden", nl: "Tuin" },
  demo_light_ceiling: { en: "Ceiling light", nl: "Plafondlamp" },
  demo_light_sofa: { en: "Sofa", nl: "Bank" },
  demo_light_dining: { en: "Dining table", nl: "Eettafel" },
  demo_light_counter: { en: "Counter", nl: "Aanrecht" },
  demo_light_island: { en: "Island", nl: "Kookeiland" },
  demo_light_bedside_left: { en: "Bedside left", nl: "Nachtlampje links" },
  demo_light_bedside_right: { en: "Bedside right", nl: "Nachtlampje rechts" },
  demo_light_garden: { en: "Garden light", nl: "Tuinlamp" },

  // Instellingen: handmatig en taal
  manual: { en: "Set up manually", nl: "Handmatig instellen" },
  manual_hint: {
    en: "Do you already have an application key, or did only the address change?",
    nl: "Heb je al een application key, of is alleen het adres veranderd?",
  },
  key_label: { en: "Application key", nl: "Application key" },
  save: { en: "Save", nl: "Opslaan" },
  key_missing: { en: "Click Pair, or enter a key under Set up manually.", nl: "Klik op Koppel, of vul bij Handmatig instellen een key in." },
  language_label: { en: "Language", nl: "Taal" },
  language_auto: { en: "Automatic (browser)", nl: "Automatisch (browser)" },
};
