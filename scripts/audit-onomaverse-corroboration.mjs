import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadApplicationRankingSources } from './application-ranking-sources.mjs';
import { primaryUsageEvidence } from './application-ranking.mjs';
import { nativeNameKey } from '../src/lib/native-name-policy.mjs';
import { isUsableRankingName } from '../src/lib/ranking-name-quality.mjs';

const root = process.cwd();
const manifest = JSON.parse(readFileSync(join(root, 'public/data/manifest.json'), 'utf8'));
const supplements = await loadApplicationRankingSources(root);
const scopes = [];
for (const entry of manifest.datasets) {
  const files = (entry.path ? [entry] : entry.chunks).map(file =>
    JSON.parse(readFileSync(join(root, 'public', file.path.slice(1)), 'utf8')));
  const primary = { meta: files[0].meta, records: files.flatMap(file => file.records) };
  if (!primary.meta.source.includes('Onomaverse')) continue;
  const citizenship = new Set(supplements(entry.country, entry.type)
    .filter(dataset => dataset.kind === 'country_association' &&
      /^Wikidata — citizenship(?: and name records)?$/.test(dataset.meta.source))
    .flatMap(dataset => dataset.records)
    .map(row => `${row.gender ?? ''}|${nativeNameKey(row.name)}`));
  let candidate = 0;
  let corroborated = 0;
  for (const row of primary.records) {
    if (!primaryUsageEvidence(row, primary.meta) ||
        !isUsableRankingName(entry.country, row.name, entry.type)) continue;
    candidate++;
    if (citizenship.has(`${row.gender ?? ''}|${nativeNameKey(row.name)}`)) corroborated++;
  }
  scopes.push({ country: entry.country, type: entry.type, candidate, corroborated,
    excluded: candidate - corroborated });
}
scopes.sort((a, b) => b.excluded - a.excluded || a.country.localeCompare(b.country));
const report = {
  policy: 'Onomaverse country counts require a matching Wikidata citizenship/name record for the same country and gender. This does not prove every name is culturally typical.',
  scopeCount: scopes.length,
  candidate: scopes.reduce((sum, row) => sum + row.candidate, 0),
  corroborated: scopes.reduce((sum, row) => sum + row.corroborated, 0),
  scopes,
};
writeFileSync(join(root, 'reports/onomaverse-corroboration-audit.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ scopes: report.scopeCount, candidate: report.candidate,
  corroborated: report.corroborated, excluded: report.candidate - report.corroborated }));
