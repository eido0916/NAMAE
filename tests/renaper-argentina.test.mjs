import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { loadRenaperArgentina } from '../scripts/renaper-argentina.mjs';

test('RENAPER import uses national births and common provincial surnames only', () => {
  const data = loadRenaperArgentina(resolve(import.meta.dirname, '../data-sources/rankings/foreign/attested-birth-names'));
  assert.equal(data.nationalYears, 26);
  assert.equal(data.provinces, 24);
  assert.equal(data.givenRecords.filter(row => row.year === 2024 && row.rank === 1).length, 2);
  assert.deepEqual(data.givenRecords.slice(0, 2).map(row => [row.name, row.rank]),
    [['Benjamin', 1], ['Mateo', 2]]);
  assert.deepEqual(data.surnameRecords.slice(0, 3).map(row => row.name),
    ['Gonzalez', 'Rodriguez', 'Gomez']);
  assert.ok(data.surnameRecords.length > 5000);
  assert.ok(data.surnameRecords.every(row => row.count >= 500 && row.name.length >= 2 && row.isEstimated));
});
