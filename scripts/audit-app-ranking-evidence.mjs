import { readFileSync, writeFileSync } from 'node:fs';

const report = JSON.parse(readFileSync('reports/application-ranking-coverage.json', 'utf8'));
const weakKinds = ['public_people', 'country_association', 'name_corpus'];
const byCountry = new Map();
for (const row of report.coverage) {
  const country = byCountry.get(row.country) ?? { country: row.country, cohorts: [], weakOnly: true, weakRows: 0, totalRows: 0 };
  const verified = (row.evidence.published ?? 0) + (row.evidence.country_frequency ?? 0);
  const weak = weakKinds.reduce((sum, kind) => sum + (row.evidence[kind] ?? 0), 0);
  country.cohorts.push({ type: row.type, ...(row.gender ? { gender: row.gender } : {}),
    records: row.names, target: row.target, shortfall: row.shortfall, verified, weak });
  country.totalRows += row.names;
  country.weakRows += weak;
  if (verified) country.weakOnly = false;
  byCountry.set(row.country, country);
}
const countries = [...byCountry.values()].sort((a, b) => Number(b.weakOnly) - Number(a.weakOnly) || b.weakRows - a.weakRows || a.country.localeCompare(b.country));
const result = { basedOn: 'reports/application-ranking-coverage.json', baselineBeforeFiltering: true,
  caution: 'This is the pre-filter baseline. Published counts measure evidence categories, not pronunciation or cultural appropriateness. Weak evidence cannot establish a country rank.',
  countriesChecked: countries.length,
  countriesWithoutPublishedOrFrequencyEvidence: countries.filter(country => country.weakOnly).map(country => country.country),
  countries };
writeFileSync('reports/application-evidence-audit.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ countries: result.countriesChecked,
  weakOnly: result.countriesWithoutPublishedOrFrequencyEvidence.length,
  weakRows: countries.reduce((sum, country) => sum + country.weakRows, 0) }));
