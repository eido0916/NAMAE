import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { nativeNameKey } from '../src/lib/native-name-policy.mjs';
import { writeDataFile } from './write-data-file.mjs';

const root = process.cwd();
const manifest = JSON.parse(readFileSync(join(root, 'public/data/manifest.json'), 'utf8'));
const entries = new Map(manifest.appRankings.map(entry => [`${entry.country}/${entry.type}`, entry]));
function* records(entry) {
  for (const chunk of entry?.chunks ?? []) {
    const file = join(root, 'public', chunk.path.replace(/^\//, ''));
    yield* JSON.parse(readFileSync(file, 'utf8')).records;
  }
}

const countries = [];
for (const country of manifest.countries) {
  const surnames = new Map();
  let surnameRows = 0;
  for (const row of records(entries.get(`${country.code}/surname`))) {
    surnameRows++;
    if (['published', 'country_frequency'].includes(row.usageEvidence?.kind))
      surnames.set(nativeNameKey(row.name), row);
  }
  let givenRows = 0;
  let overlap = 0;
  const candidates = [];
  for (const row of records(entries.get(`${country.code}/given_name`))) {
    givenRows++;
    const surname = surnames.get(nativeNameKey(row.name));
    if (!surname) continue;
    overlap++;
    if (row.usageEvidence?.kind === 'public_people' && row.count === 1)
      candidates.push({ name: row.name, gender: row.gender, surnameEvidence: surname.usageEvidence.kind });
  }
  countries.push({ country: country.code, givenRows, surnameRows, supportedSurnameOverlap: overlap,
    singlePersonGivenCandidates: candidates.length, candidates });
}
const report = { scope: 'App rankings for every country; overlaps are review candidates, not proof of an error.',
  countriesChecked: countries.length,
  givenRows: countries.reduce((n, row) => n + row.givenRows, 0),
  surnameRows: countries.reduce((n, row) => n + row.surnameRows, 0),
  supportedSurnameOverlap: countries.reduce((n, row) => n + row.supportedSurnameOverlap, 0),
  singlePersonGivenCandidates: countries.reduce((n, row) => n + row.singlePersonGivenCandidates, 0), countries };
writeDataFile(join(root, 'reports/surname-given-overlap-audit.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ countriesChecked: report.countriesChecked, givenRows: report.givenRows,
  surnameRows: report.surnameRows, supportedSurnameOverlap: report.supportedSurnameOverlap,
  singlePersonGivenCandidates: report.singlePersonGivenCandidates }));
