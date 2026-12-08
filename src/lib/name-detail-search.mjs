import { countryLanguage } from './country-locale.mjs';

/** Search the name in the destination country's Wikipedia, without forcing an exact phrase. */
export function wikipediaNameSearch(country, name) {
  const language = countryLanguage(country);
  const wiki = ({ nb: 'no', fil: 'tl', 'zh-Hant': 'zh', 'pt-BR': 'pt' })[language] ?? language;
  return `https://${wiki}.wikipedia.org/w/index.php?search=${encodeURIComponent(name)}`;
}

export function wikidataNameSearch(name) {
  return `https://www.wikidata.org/w/index.php?search=${encodeURIComponent(name)}`;
}

/** Only the official Chinese tables carry source-provided Pinyin aliases. */
export function sourcedPinyin(country, aliases = []) {
  if (country !== 'CN') return;
  return aliases.find(alias => /^[\p{Script=Latin}\p{M}\s'’-]+$/u.test(alias) && /[\p{Script=Latin}]/u.test(alias));
}
