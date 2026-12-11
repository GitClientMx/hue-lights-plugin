/*
 * Vertalingen van de interface (Engels en Nederlands), zoals in summarize en favorites.
 *
 * De teksten staan in locales/index.mjs en worden met `npm run locales` omgezet naar _locales/<taal>/messages.json, het
 * standaardformaat van browserextensies; het manifest gebruikt dezelfde bestanden. De taal volgt de browser, tenzij de
 * gebruiker in de instellingen een taal kiest (`language` in chrome.storage.local). Niet chrome.i18n.getMessage: die volgt
 * altijd de browser en kent geen eigen keuze.
 *
 * Roep eerst `initI18n()` aan; lees teksten pas daarna.
 */

/** De ondersteunde talen; de eerste is de terugvaltaal. */
export const LANGUAGES = ['en', 'nl'];

/** Sleutel in chrome.storage.local met de gekozen taal (en, nl, of afwezig voor de taal van de browser). */
export const STORAGE_KEY = 'language';

let language = 'en';
let messages = {};
let fallback = {};

async function load(code) {

  try {
    const response = await fetch(chrome.runtime.getURL(`_locales/${code}/messages.json`));

    return await response.json();
  } catch {
    return {};
  }
}

/** Bepaalt de taal (keuze van de gebruiker, anders die van de browser) en laadt de teksten. */
export async function initI18n() {

  const stored = (await chrome.storage.local.get(STORAGE_KEY))[STORAGE_KEY];
  const browser = chrome.i18n.getUILanguage().toLowerCase().startsWith('nl') ? 'nl' : 'en';

  language = LANGUAGES.find((code) => code === stored) ?? browser;
  fallback = await load('en');
  messages = language === 'en' ? fallback : await load(language);

  if (typeof document !== 'undefined') {
    document.documentElement.lang = language;
  }
}

/** De taal die nu gebruikt wordt. */
export function currentLanguage() {

  return language;
}

/** Geeft de tekst bij een sleutel, met {0}, {1}, … ingevuld. Een ontbrekende sleutel valt op door zichzelf terug te geven. */
export function t(key, ...values) {

  const text = messages[key]?.message ?? fallback[key]?.message ?? key;

  return text.replace(/\{(\d+)\}/g, (match, index) => String(values[Number(index)] ?? match));
}

/** Geeft de tekst voor een aantal: sleutel_one bij precies één, anders sleutel_other. Het aantal is {0}. */
export function tn(key, count, ...values) {

  return t(`${key}_${count === 1 ? 'one' : 'other'}`, count, ...values);
}

/** Vult de tekst in alle elementen met data-i18n, data-i18n-title, data-i18n-placeholder en data-i18n-label. */
export function translatePage(root = document) {

  const attributes = { 'data-i18n-title': 'title', 'data-i18n-placeholder': 'placeholder', 'data-i18n-label': 'aria-label' };

  for (const element of root.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }

  for (const [data, attribute] of Object.entries(attributes)) {
    for (const element of root.querySelectorAll(`[${data}]`)) {
      element.setAttribute(attribute, t(element.getAttribute(data)));
    }
  }

  document.title = t('app_name');
}
