import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { nativeNameKey } from '../src/lib/native-name-policy.mjs';

export function confirmedWikidataFamilyNameMislinks(root) {
  const checked = JSON.parse(readFileSync(join(root, 'data-sources/rankings/foreign/wikidata-family-name-mislinks.json'), 'utf8'));
  const types = JSON.parse(gunzipSync(readFileSync(join(root, 'data-sources/rankings/foreign/wikidata-name-entity-types.json.gz')))).types;
  const family = new Set(checked.familyNameTypes);
  const given = new Set(checked.givenNameTypes);
  const countries = new Map();
  for (const row of checked.records) {
    if (!['male', 'female'].includes(row.gender) || !row.entities.length ||
      row.entities.some(id => !types[id]?.some(type => family.has(type)) ||
        types[id].some(type => given.has(type))))
      throw Error(`Unverified family-name mislink: ${row.country}/${row.name}`);
    const names = countries.get(row.country) ?? new Map();
    names.set(`${row.gender}|${nativeNameKey(row.name)}`, new Set(row.entities));
    countries.set(row.country, names);
  }
  return countries;
}
