import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isUsableRankingName } from '../src/lib/ranking-name-quality.mjs';

const givenFile = 'ar-renaper-given-2012-2024.csv';
const surnameFile = 'ar-renaper-surnames-2021.csv';
const latinName = /^[\p{Script=Latin}\p{M}]+(?:[ '-][\p{Script=Latin}\p{M}]+)*$/u;
const titleCase = name => name.toLocaleLowerCase('es-AR')
  .replace(/(^|[ '-])\p{L}/gu, match => match.toLocaleUpperCase('es-AR'));

export function loadRenaperArgentina(births) {
  const givenLines = readFileSync(join(births, givenFile), 'utf8').trim().split(/\r?\n/);
  if (givenLines.shift()?.replace(/^\uFEFF/, '') !== 'provincia_id,nombre_provincia,nombre,anio,sexo,cantidad')
    throw Error('Unexpected RENAPER given-name header');
  const byGender = new Map([['male', new Map()], ['female', new Map()]]);
  const nationalYears = new Map();
  const nationalEntries = new Set();
  for (const line of givenLines) {
    const row = /^(\d+),([^,]+),([^,]+),(\d{4}),([MF]),(\d+)$/.exec(line);
    if (!row) throw Error('Invalid RENAPER given-name row');
    const [, province, provinceName, rawName, rawYear, sex, rawCount] = row;
    if (province !== '99' || provinceName !== 'Total país') continue;
    const year = Number(rawYear), count = Number(rawCount);
    const gender = sex === 'M' ? 'male' : 'female';
    const name = titleCase(rawName);
    if (year < 2012 || year > 2024 || !Number.isSafeInteger(count) || count < 1 ||
        !latinName.test(name) || !isUsableRankingName('AR', name, 'given_name'))
      throw Error('Invalid RENAPER national given-name row');
    const yearKey = gender + '/' + year;
    const entryKey = yearKey + '/' + name;
    if (nationalEntries.has(entryKey)) throw Error('Duplicate RENAPER national given-name row');
    nationalEntries.add(entryKey);
    nationalYears.set(yearKey, (nationalYears.get(yearKey) ?? 0) + 1);
    const names = byGender.get(gender);
    const record = names.get(name) ?? { name, gender, maxCount: 0, latestYear: 0 };
    record.maxCount = Math.max(record.maxCount, count);
    record.latestYear = Math.max(record.latestYear, year);
    if (year === 2024) {
      if (record.currentCount !== undefined) throw Error('Duplicate RENAPER 2024 given name');
      record.currentCount = count;
    }
    names.set(name, record);
  }
  if (['male', 'female'].some(gender =>
      Array.from({ length: 13 }, (_, index) => nationalYears.get(gender + '/' + (2012 + index)) !== 20).some(Boolean)))
    throw Error('Incomplete RENAPER national top-20 birth-name series');
  const givenRecords = [...byGender.values()].flatMap(names => {
    const values = [...names.values()];
    const current = values.filter(row => row.currentCount !== undefined)
      .sort((a, b) => b.currentCount - a.currentCount || a.name.localeCompare(b.name));
    const historical = values.filter(row => row.currentCount === undefined)
      .sort((a, b) => b.maxCount - a.maxCount || a.name.localeCompare(b.name));
    return [...current.map((row, index) => ({ name: row.name, gender: row.gender,
      count: row.currentCount, year: 2024, rank: index + 1 })),
      ...historical.map(row => ({ name: row.name, gender: row.gender,
        count: row.maxCount, year: row.latestYear, isEstimated: true }))];
  });

  const surnameLines = readFileSync(join(births, surnameFile), 'utf8').trim().split(/\r?\n/);
  if (surnameLines.shift()?.replace(/^\uFEFF/, '') !== '"apellido","cantidad","provincia_id","provincia_nombre"')
    throw Error('Unexpected RENAPER surname header');
  const surnames = new Map();
  const provinces = new Set();
  for (const line of surnameLines) {
    const row = /^"((?:[^"]|"")*)",(\d+),(\d+),"((?:[^"]|"")*)"$/.exec(line);
    if (!row) throw Error('Invalid RENAPER surname row');
    const name = titleCase(row[1].replaceAll('""', '"'));
    const count = Number(row[2]);
    if (!Number.isSafeInteger(count) || count < 10) throw Error('Invalid RENAPER surname count');
    provinces.add(row[3]);
    if (!latinName.test(name) || name.length < 2 || name.length > 40 || !isUsableRankingName('AR', name, 'surname')) continue;
    const existing = surnames.get(name) ?? { name, count: 0, provinces: new Set() };
    existing.count += count;
    existing.provinces.add(row[3]);
    surnames.set(name, existing);
  }
  if (provinces.size < 20) throw Error('Incomplete RENAPER provincial surname table');
  const surnameRecords = [...surnames.values()]
    .filter(row => row.count >= 500 && row.provinces.size >= 3)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((row, index) => ({ name: row.name, count: row.count, rank: index + 1,
      year: 2021, isEstimated: true }));
  if (surnameRecords.length < 1000) throw Error('Incomplete RENAPER surname aggregates');
  return { givenRecords, surnameRecords, nationalYears: nationalYears.size, provinces: provinces.size };
}
