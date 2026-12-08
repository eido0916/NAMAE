import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isUsableRankingName } from '../src/lib/ranking-name-quality.mjs';

const latinName = /^[\p{Script=Latin}\p{M}]+(?:['-][\p{Script=Latin}\p{M}]+)*$/u;
const particles = new Set(['DE', 'DEL', 'LA', 'LAS', 'LOS', 'EL', 'Y']);

export function loadMexicoCityGivenNames(births) {
  const lines = readFileSync(join(births, 'mx-cdmx-given-2000-2023.csv'), 'utf8')
    .trim().split(/\r?\n/);
  if (lines.shift()?.replace(/^\uFEFF/, '') !== 'fecha,anio,sexo,nombre,personas')
    throw Error('Unexpected Mexico City name header');
  const names = new Map();
  const years = new Set();
  const seen = new Set();
  for (const line of lines) {
    const row = /^(\d{4})-12-31,(\d{4}),(Hombre|Mujer|NA),([^,]+),(\d+)$/.exec(line);
    if (!row || row[1] !== row[2] || Number(row[5]) < 1)
      throw Error(`Invalid Mexico City name row: ${line.slice(0, 100)}`);
    const year = Number(row[2]);
    if (year === 2023 || row[3] === 'NA') continue; // No complete 2023 year or known sex.
    if (year < 2000 || year > 2022) throw Error('Unexpected Mexico City name year');
    const gender = row[3] === 'Hombre' ? 'male' : 'female';
    const rawName = row[4].normalize('NFC').trim();
    years.add(year);
    if (rawName.length < 3 || rawName.length > 30 || particles.has(rawName) ||
        !latinName.test(rawName) || !isUsableRankingName('MX', rawName, 'given_name')) continue;
    const name = rawName.toLocaleLowerCase('es-MX')
      .replace(/(^|['-])\p{L}/gu, value => value.toLocaleUpperCase('es-MX'));
    const key = gender + '/' + name;
    const rowKey = year + '/' + key;
    if (seen.has(rowKey)) throw Error('Duplicate Mexico City name row');
    seen.add(rowKey);
    const record = names.get(key) ?? { name, gender, count: 0, years: new Set() };
    record.count += Number(row[5]);
    record.years.add(year);
    names.set(key, record);
  }
  if (years.size !== 23) throw Error('Incomplete Mexico City annual name series');
  const records = [...names.values()].filter(row => row.count >= 200 && row.years.size >= 5)
    .sort((a, b) => a.gender.localeCompare(b.gender) || b.count - a.count || a.name.localeCompare(b.name))
    .map(row => ({ name: row.name, gender: row.gender, count: row.count, year: 2022, isEstimated: true }));
  if (records.length < 1000) throw Error('Incomplete Mexico City common names');
  return { records, years: years.size };
}
