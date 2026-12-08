import { withBasePath } from './base-path';
import countries from '../data/countries.json';

export type CountryCardTheme = {
  art: string;
  plate?: string;
};

const themedCountries = new Set(['JP', 'US', 'GB', 'FR', 'KR', 'DE']);
const supportedCountries = new Set(countries.filter(country => country.enabled).map(country => country.code));
const regionalPlates: Record<string, string[]> = {
  asian: ['CN', 'TW', 'MY', 'TH', 'VN', 'KH', 'ID', 'PH', 'BN', 'MN', 'LK'],
  south_asia: ['IN', 'BD'],
  islamic: ['DZ', 'EG', 'IQ', 'IR', 'JO', 'KW', 'LB', 'LY', 'MA', 'OM', 'PK', 'PS', 'SA', 'SD', 'SY', 'TN', 'TR', 'YE', 'AF', 'TM', 'UZ'],
  mountain: ['CH', 'AT', 'NP', 'NZ', 'CL', 'GE', 'AM', 'AZ', 'KZ', 'KG', 'TJ', 'IS', 'NO', 'SI', 'SK', 'FO', 'GL'],
  latin: ['MX', 'PE', 'BO', 'CO', 'EC', 'GT', 'HN', 'CR', 'SV', 'PY'],
  coastal: ['BR', 'MU', 'MV', 'CY', 'MT', 'JM', 'HT', 'CU', 'DO', 'PR', 'AW', 'SR', 'VE', 'UY', 'AR'],
  oceania: ['AU', 'FJ', 'PF'],
  africa: ['ZA', 'AO', 'CM', 'GH', 'NG', 'BF', 'BI', 'BW', 'DJ', 'ET', 'GQ', 'ML', 'SN', 'TZ', 'ZM'],
  modern: ['AE', 'BH', 'QA', 'CA', 'HK', 'MO', 'SG', 'LU', 'PA', 'GI'],
};
const plateByCountry = new Map(Object.entries(regionalPlates).flatMap(([plate, codes]) => codes.map(code => [code, plate] as const)));

export function getCountryCardTheme(code: string): CountryCardTheme | undefined {
  if (!supportedCountries.has(code)) return undefined;
  return { art: withBasePath(`/card-art/${code.toLowerCase()}.webp`),
    ...(themedCountries.has(code) ? {} : { plate: withBasePath(`/card-art/plates/${plateByCountry.get(code) ?? 'classical'}.webp`) }) };
}
