import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Exclude only the documented Wikidata P735 links to family-name entities.
// An independently published given-name spelling takes precedence.
export function unsupportedJapaneseGivenSpellings(root) {
  const normalize = name => name.normalize('NFKC');
  const published = new Set();
  const primary = JSON.parse(readFileSync(join(root, 'src/data/jp/given-name/sample.json'), 'utf8'));
  for (const row of primary.records)
    if (row.rankingBasis === 'overall' && !row.isEstimated && row.year > 0)
      for (const name of [row.name, ...(row.aliases ?? [])]) published.add(normalize(name));
  const rankingRoot = join(root, 'data-sources/rankings');
  for (const file of readdirSync(rankingRoot).filter(name => /^jp-spelling-\d{4}\.json$/.test(name)))
    for (const row of JSON.parse(readFileSync(join(rankingRoot, file), 'utf8')))
      published.add(normalize(row.name));
  const funabashi = JSON.parse(readFileSync(join(root, 'data-sources/rankings/foreign/attested-asian-names/jp-funabashi-birth-names.json'), 'utf8'));
  for (const snapshot of funabashi.snapshots) {
    for (const [, name] of snapshot.rows) published.add(normalize(name));
    for (const [name] of snapshot.writtenNameTable) published.add(normalize(name));
  }
  const surnames = new Set(readFileSync(join(root, 'data-sources/japanese-names/last_name_org.csv'), 'utf8')
    .trim().split(/\r?\n/).map(line => normalize(line.split(',')[0])));
  const evidence = JSON.parse(readFileSync(join(root, 'data-sources/japanese-names/wikidata-family-name-mislinks.json'), 'utf8'));
  if (evidence.familyNameType !== 'Q101352') throw Error('Unexpected family-name evidence type');
  return new Set(evidence.records.filter(row => {
    if (!/^Q\d+$/.test(row.entity) || !row.instanceOf.includes(evidence.familyNameType) ||
      !surnames.has(normalize(row.name))) throw Error(`Unverified Japanese surname: ${row.name}`);
    return !published.has(normalize(row.name));
  }).map(row => normalize(row.name)));
}
