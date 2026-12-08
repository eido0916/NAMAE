import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourcedPinyin, wikidataNameSearch, wikipediaNameSearch } from '../src/lib/name-detail-search.mjs';

test('name searches use the destination language and do not require an exact title', () => {
  assert.equal(wikipediaNameSearch('FR', 'Élodie'), 'https://fr.wikipedia.org/w/index.php?search=%C3%89lodie');
  assert.equal(wikipediaNameSearch('CN', '沐宸'), 'https://zh.wikipedia.org/w/index.php?search=%E6%B2%90%E5%AE%B8');
  assert.equal(wikipediaNameSearch('NO', 'Ingrid'), 'https://no.wikipedia.org/w/index.php?search=Ingrid');
  assert.equal(wikidataNameSearch('Élodie'), 'https://www.wikidata.org/w/index.php?search=%C3%89lodie');
});

test('only source supplied Chinese Pinyin is shown as a reading', () => {
  assert.equal(sourcedPinyin('CN', ['Wáng', '王']), 'Wáng');
  assert.equal(sourcedPinyin('JP', ['Wáng']), undefined);
  assert.equal(sourcedPinyin('CN', ['王']), undefined);
});
