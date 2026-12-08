import { readFileSync } from 'node:fs';
import { writeDataFile } from './write-data-file.mjs';
import { isTranslatedForeignChineseName } from '../src/lib/chinese-translated-names.mjs';

const url = process.argv[2] ?? 'https://eido0916.github.io/NAMAE/data/manifest.json';
const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
if (!response.ok) throw Error(`Cannot read live manifest: ${response.status}`);
const live = await response.json();
const next = JSON.parse(readFileSync('public/data/manifest.json', 'utf8'));
function counts(manifest) {
  const result = new Map();
  for (const entry of manifest.appRankings ?? [])
    for (const chunk of entry.chunks)
      result.set(`${entry.country}/${entry.type}/${chunk.gender ?? 'all'}`,
        (result.get(`${entry.country}/${entry.type}/${chunk.gender ?? 'all'}`) ?? 0) + chunk.records);
  return result;
}
const before = counts(live);
const after = counts(next);
const rows = [...before].map(([cohort, count]) => ({ cohort, before: count, after: after.get(cohort) ?? 0,
  change: (after.get(cohort) ?? 0) - count }));
const severeDrops = rows.filter(row => row.before >= 100 && row.after < row.before * 0.9);
const documentedDrops = [];
for (const row of severeDrops) {
  if (row.cohort !== 'CN/surname/all') continue;
  const priorEntry = live.appRankings.find(entry => entry.country === 'CN' && entry.type === 'surname');
  const nextEntry = next.appRankings.find(entry => entry.country === 'CN' && entry.type === 'surname');
  const prior = (await Promise.all(priorEntry.chunks.map(async chunk => {
    const file = await fetch(new URL(chunk.path.slice(1), new URL('../', url)));
    if (!file.ok) throw Error(`Cannot inspect previous Chinese surnames: ${file.status}`);
    return (await file.json()).records;
  }))).flat();
  const current = new Set(nextEntry.chunks.flatMap(chunk =>
    JSON.parse(readFileSync('public' + chunk.path, 'utf8')).records.map(record => record.name)));
  const removed = prior.filter(record => !current.has(record.name));
  if (removed.length === -row.change && removed.every(record =>
    isTranslatedForeignChineseName(record.name, 'surname')))
    documentedDrops.push({ cohort: row.cohort, removed: removed.length,
      reason: 'Wikidata labels translating foreign family names into Han characters; audited in reports/chinese-name-label-audit.json' });
}
const unexplainedSevereDrops = severeDrops.filter(row =>
  !documentedDrops.some(documented => documented.cohort === row.cohort));
const report = { liveUrl: url, liveVersion: live.dataVersion, nextVersion: next.dataVersion,
  cohortsChecked: rows.length, before: [...before.values()].reduce((a, b) => a + b, 0),
  after: [...after.values()].reduce((a, b) => a + b, 0),
  severeDrops, documentedDrops, unexplainedSevereDrops, rows };
writeDataFile('reports/release-retention-audit.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ cohortsChecked: report.cohortsChecked, before: report.before,
  after: report.after, severeDrops: severeDrops.length,
  unexplainedSevereDrops: unexplainedSevereDrops.length, nextVersion: report.nextVersion }));
if (unexplainedSevereDrops.length) process.exitCode = 1;
