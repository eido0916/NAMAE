import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { writeDataFile } from './write-data-file.mjs';

const root = process.cwd();
const overlap = JSON.parse(readFileSync(join(root, 'reports/surname-given-overlap-audit.json'), 'utf8'));
const snapshotPath = join(root, 'data-sources/rankings/foreign/wikidata-name-entity-types.json.gz');
const reportPath = join(root, 'reports/wikidata-name-type-audit.json');
const confirmedPath = join(root, 'data-sources/rankings/foreign/wikidata-family-name-mislinks.json');
const snapshot = existsSync(snapshotPath)
  ? JSON.parse(gunzipSync(readFileSync(snapshotPath)))
  : { source: 'https://www.wikidata.org/w/api.php?action=wbgetentities', checkedAt: new Date().toISOString().slice(0, 10), types: {} };
const key = (gender, name) => `${gender}|${name.normalize('NFKC').toLowerCase()}`;
const candidates = [];
for (const country of overlap.countries) {
  if (!country.candidates.length) continue;
  const file = join(root, `data-sources/rankings/foreign/national-reference-supplements/observed-${country.country.toLowerCase()}-given_name.json.gz`);
  const observed = existsSync(file) ? JSON.parse(gunzipSync(readFileSync(file))) : undefined;
  const byName = new Map((observed?.records ?? []).map(row => [key(row.gender, row.name), row.entities]));
  for (const row of country.candidates) candidates.push({ country: country.country, name: row.name,
    gender: row.gender, entities: byName.get(key(row.gender, row.name)) ?? [] });
}
const ids = [...new Set(candidates.flatMap(row => row.entities))].sort();
const missing = ids.filter(id => !Object.hasOwn(snapshot.types, id));
console.log(`Checking ${missing.length} Wikidata name items for ${candidates.length} surname/given-name overlaps.`);
const chunks = [];
for (let i = 0; i < missing.length; i += 50) chunks.push(missing.slice(i, i + 50));
async function retrieve(batch) {
  const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${batch.join('%7C')}&props=claims&format=json`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(url, { headers: { 'user-agent': 'NAMAE/1.0 (name type verification; https://github.com/eido0916/NAMAE)' },
        signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      const json = await response.json();
      if (!json.entities || batch.some(id => !Object.hasOwn(json.entities, id))) throw Error('Incomplete entity response');
      return Object.fromEntries(batch.map(id => [id, (json.entities[id].claims?.P31 ?? [])
        .map(claim => claim.mainsnak?.datavalue?.value?.id).filter(Boolean)]));
    } catch (error) {
      if (attempt === 3) throw Error(`Wikidata name type lookup failed: ${batch[0]}: ${error}`);
      await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}
for (let start = 0; start < chunks.length; start += 3) {
  const responses = await Promise.all(chunks.slice(start, start + 3).map(retrieve));
  for (const response of responses) Object.assign(snapshot.types, response);
  snapshot.checkedAt = new Date().toISOString().slice(0, 10);
  writeDataFile(snapshotPath, gzipSync(JSON.stringify(snapshot)));
  console.log(`Checked ${Math.min((start + 3) * 50, missing.length)}/${missing.length} items.`);
}
const familyTypes = new Set(['Q101352', 'Q19914123']);
const givenTypes = new Set(['Q202444']);
const reviewed = candidates.map(row => {
  const types = row.entities.map(id => snapshot.types[id] ?? []);
  const familyOnly = types.length > 0 && types.every(values =>
    values.some(type => familyTypes.has(type)) && !values.some(type => givenTypes.has(type)));
  return { ...row, familyOnly };
});
const report = { checkedAt: snapshot.checkedAt, scope: 'One-person given-name observations also matching a supported surname. Family-only classification is a review signal; other names remain included.',
  candidates: reviewed.length, matchedToNameEntities: reviewed.filter(row => row.entities.length).length,
  entitiesChecked: ids.length, familyOnly: reviewed.filter(row => row.familyOnly).length,
  unresolved: reviewed.filter(row => !row.entities.length).length,
  familyOnlyRows: reviewed.filter(row => row.familyOnly),
  unresolvedRows: reviewed.filter(row => !row.entities.length) };
writeDataFile(reportPath, JSON.stringify(report, null, 2) + '\n');
const previous = existsSync(confirmedPath) ? JSON.parse(readFileSync(confirmedPath, 'utf8')).records : [];
const confirmed = new Map([...previous, ...report.familyOnlyRows].map(row =>
  [`${row.country}|${row.gender}|${row.name.normalize('NFKC')}`, {
    country: row.country, gender: row.gender, name: row.name, entities: row.entities,
  }]));
writeDataFile(confirmedPath, JSON.stringify({ checkedAt: snapshot.checkedAt,
  source: snapshot.source, familyNameTypes: [...familyTypes], givenNameTypes: [...givenTypes],
  policy: 'Only one-person P735 observations whose every linked name item is explicitly a family name and not explicitly a given name. Independent published or corpus evidence may still retain the spelling.',
  records: [...confirmed.values()] }, null, 2) + '\n');
console.log(JSON.stringify({ candidates: report.candidates, matched: report.matchedToNameEntities,
  entitiesChecked: report.entitiesChecked, familyOnly: report.familyOnly, unresolved: report.unresolved }));
