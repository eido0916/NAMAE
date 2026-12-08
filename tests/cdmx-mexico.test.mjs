import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { loadMexicoCityGivenNames } from '../scripts/cdmx-mexico.mjs';

test('Mexico City import keeps repeated registered names and excludes partial-year noise', () => {
  const { records, years } = loadMexicoCityGivenNames(resolve(import.meta.dirname,
    '../data-sources/rankings/foreign/attested-birth-names'));
  assert.equal(years, 23);
  assert.ok(records.length > 1500);
  assert.deepEqual(records.filter(row => row.gender === 'female').slice(0, 3).map(row => row.name),
    ['Maria', 'Fernanda', 'Sofia']);
  assert.ok(records.every(row => row.count >= 200 && row.isEstimated));
  assert.ok(!records.some(row => ['De', 'Del', 'La', 'A'].includes(row.name)));
});
