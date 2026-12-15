import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildApplicationRanking } from '../scripts/application-ranking.mjs';
import { unsupportedJapaneseGivenSpellings } from '../scripts/japanese-surname-evidence.mjs';
import { confirmedWikidataFamilyNameMislinks } from '../scripts/wikidata-family-name-mislinks.mjs';
import { isUsableRankingAlias, isUsableRankingName } from '../src/lib/ranking-name-quality.mjs';
import { loadCoverageTargets } from '../scripts/application-coverage-targets.mjs';
import { loadDiagnosisData } from '../src/lib/data-loader';
import { configureEngine, getNameRecord, diagnose, resolveJapaneseAppGivenNameReading, validateInput } from '../src/lib/engine';
import { formatEquivalentRank } from '../src/lib/ui-copy';
import type { Dataset, DiagnosisInput } from '../src/lib/types';

function dataset(country: string, names: string[], ranks?: number[]): Dataset {
  return { meta: { country, type: 'surname', source: 'Published', dataYear: 2020, isOfficial: true, isSample: false },
    records: names.map((name, i) => ({ country, type: 'surname', name, rank: ranks?.[i] ?? i + 1, totalEntries: names.length })) };
}
test('application ladders preserve published anchors and fill ordinal gaps with native names', () => {
  const primary = dataset('US', ['Smith', 'Jones', 'Brown'], [1, 2, 4]);
  const observed = dataset('US', ['Smith', 'Wilson', 'Taylor']);
  observed.records = observed.records.map(row => ({
    ...row, count: 1, observation: { totalPeople: 3, tiedNames: 3, asOf: '2026-10-16', sourceId: 'wikidata-observed-name-counts' },
  }));
  const result = buildApplicationRanking(primary, observed, [{ kind: 'country_frequency', meta: { source: 'country counts' }, records: [
    { name: 'Wilson', count: 3 }, { name: 'Taylor', count: 2 },
  ] }]) as Dataset;
  assert.deepEqual(result.records.map(row => [row.name, row.rank]), [['Smith', 1], ['Jones', 2], ['Wilson', 3], ['Brown', 4], ['Taylor', 5]]);
  assert.equal(result.records[2].isEstimated, true);
  assert.equal(result.records[1].isEstimated, false);
});

test('Japanese surname evidence does not become a given name from one public person', () => {
  const primary: Dataset = { meta: { country: 'JP', type: 'given_name', source: 'published birth names', dataYear: 2025, isOfficial: true, isSample: false },
    records: [{ country: 'JP', type: 'given_name', name: '桂', gender: 'male', rank: 1, totalEntries: 1, year: 2025, rankingBasis: 'overall' }] };
  const observed = { ...primary, records: ['岩永', '桂'].map(name => ({ country: 'JP', type: 'given_name', name, gender: 'male', rank: 1, totalEntries: 2,
    count: 1, observation: { totalPeople: 2, tiedNames: 2, asOf: '2026-10-16', sourceId: 'wikidata-observed-name-counts' } })) };
  const rejected: Array<{ name: string; reason: string }> = [];
  const result = buildApplicationRanking(primary, observed, [], rejected, new Set(['岩永'])) as Dataset;
  assert.deepEqual(result.records.map(row => row.name), ['桂']);
  assert.deepEqual(rejected.map(row => [row.name, row.reason]), [['岩永', 'surname_only']]);
});

test('published Japanese given-name spellings survive the surname overlap check', () => {
  const unsupported = unsupportedJapaneseGivenSpellings(process.cwd());
  assert.equal(unsupported.has('岩永'), true);
  assert.equal(unsupported.has('桂'), false);
  assert.deepEqual([...unsupported].sort(), ['三浦', '岩永', '服部', '鈴木', '森田', '武内'].sort());
  assert.equal([...unsupported].some(name => /^[ぁ-ゖー]+$/.test(name)), false);
});

test('a confirmed family-name mislink does not erase independent given-name evidence', () => {
  const mislinks = confirmedWikidataFamilyNameMislinks(process.cwd());
  assert.equal(mislinks.get('US')?.get('male|agard')?.has('Q4691322'), true);
  const observed: Dataset = { meta: { country: 'US', type: 'given_name', source: 'Wikidata', dataYear: 2026, isOfficial: false, isSample: false },
    records: [{ country: 'US', type: 'given_name', name: 'Agard', gender: 'male', rank: 1, totalEntries: 1, count: 1,
      observation: { totalPeople: 1, tiedNames: 1, asOf: '2026-10-16', sourceId: 'wikidata-observed-name-counts' } }] };
  const rejected: Array<{ name: string; reason: string }> = [];
  const result = buildApplicationRanking(undefined, observed, [{ kind: 'name_corpus', meta: { source: 'independent name corpus' },
    records: [{ name: 'Agard', gender: 'male' }] }], rejected, new Set(mislinks.get('US')?.keys())) as Dataset;
  assert.deepEqual(result.records.map(row => [row.name, row.usageEvidence?.kind]), [['Agard', 'name_corpus']]);
  assert.deepEqual(rejected.map(row => [row.name, row.reason]), [['Agard', 'surname_only']]);
});
test('published country supplements keep their stated ranks as verified', () => {
  const primary = dataset('PH', ['Asuncion']);
  primary.meta.source = 'Onomaverse Global Name Frequency';
  primary.meta.isOfficial = false;
  primary.records[0].count = 100;
  const result = buildApplicationRanking(primary, undefined, [
    { kind: 'published', meta: { source: 'Philippine Statistics Authority' }, records: [
      { name: 'Dela Cruz', count: 7828, rank: 1, year: 2024 },
      { name: 'Garcia', count: 5388, rank: 2, year: 2024 },
    ] },
    { kind: 'country_association', meta: { source: 'Wikidata — citizenship' }, records: [
      { name: 'Asuncion' },
    ] },
  ]) as Dataset;
  assert.deepEqual(result.records.map(row => [row.name, row.rank, row.isEstimated]), [
    ['Dela Cruz', 1, false], ['Garcia', 2, false], ['Asuncion', 3, true],
  ]);
});
test('non-Chinese app lists retain observed and recorded names', () => {
  const primary = dataset('FR', ['Martin']);
  const observed = dataset('FR', ['Peter']);
  observed.records = observed.records.map(row => ({ ...row, count: 3, observation: { totalPeople: 3, tiedNames: 1, asOf: '2026-10-16', sourceId: 'wikidata-observed-name-counts' } }));
  const result = buildApplicationRanking(primary, observed, [
    { kind: 'country_association', meta: { source: 'residents' }, records: [{ name: 'Pierre' }] },
    { kind: 'name_corpus', meta: { source: 'uncounted list' }, records: [{ name: 'Jacques' }] },
  ]) as Dataset;
  assert.deepEqual(result.records.map(row => row.name), ['Martin', 'Peter', 'Pierre', 'Jacques']);
});
test('Onomaverse country counts do not require an extra citizenship record', () => {
  const primary = dataset('FR', ['Pierre', 'Jack']);
  primary.meta.source = 'Onomaverse Global Name Frequency';
  primary.records = primary.records.map(row => ({ ...row, count: 100 }));
  const observed = dataset('FR', ['Jack']);
  observed.records = observed.records.map(row => ({ ...row, count: 5, observation: { totalPeople: 5, tiedNames: 1, asOf: '2026-10-16', sourceId: 'wikidata-observed-name-counts' } }));
  const rejected: Array<{ name: string; reason: string }> = [];
  const result = buildApplicationRanking(primary, observed, [
    { kind: 'country_association', meta: { source: 'Wikidata — citizenship' }, records: [{ name: 'Pierre' }] },
    { kind: 'country_association', meta: { source: 'Wikidata — residence' }, records: [{ name: 'Jack' }] },
  ], rejected) as Dataset;
  assert.deepEqual(result.records.map(row => row.name), ['Pierre', 'Jack']);
  assert.deepEqual(rejected, []);
});
test('Chinese app ranks retain native observed names and reject translated foreign names per row', () => {
  const primary = dataset('CN', ['王', '李', '刘']);
  const observed = dataset('CN', ['馮', '歐陽', '史密斯', '伊藤', '爱新觉罗奕梁']);
  observed.records = observed.records.map(row => ({ ...row, count: 2, observation: { totalPeople: 2, tiedNames: 2, asOf: '2026-10-16', sourceId: 'wikidata-observed-name-counts' } }));
  const result = buildApplicationRanking(primary, observed) as Dataset;
  assert.deepEqual(result.records.map(row => row.name), ['王', '李', '刘', '馮', '歐陽']);
});
test('Chinese shareholder name counts supplement the published names without translated labels', () => {
  const primary: Dataset = { meta: { country: 'CN', type: 'given_name', source: '公安部《全国姓名报告》', dataYear: 2021, isOfficial: true, isSample: false },
    records: [{ country: 'CN', type: 'given_name', name: '沐宸', gender: 'male', year: 2021, rank: 1, totalEntries: 1 }] };
  const observed = { ...primary, records: [{ ...primary.records[0], name: '约瑟夫', count: 2,
    observation: { totalPeople: 2, tiedNames: 1, asOf: '2026-10-16', sourceId: 'wikidata-observed-name-counts' } }] };
  const result = buildApplicationRanking(primary, observed, [{ kind: 'country_frequency',
    meta: { source: 'Chinese Gender — aggregate counts in shareholder records through 2018' },
    records: [{ name: '国强', gender: 'male', count: 30 }] }]) as Dataset;
  assert.deepEqual(result.records.map(row => row.name), ['沐宸', '国强']);
});
test('Chinese supplemental names are filtered individually across observed and associated records', () => {
  const primary: Dataset = { meta: { country: 'CN', type: 'given_name', source: '公安部《全国姓名报告》', dataYear: 2021, isOfficial: true, isSample: false },
    records: [{ country: 'CN', type: 'given_name', name: '沐宸', gender: 'male', year: 2021, rank: 1, totalEntries: 1 }] };
  const observed = { ...primary, records: ['建國', '佐武郎'].map(name => ({ ...primary.records[0], name, count: 2,
    observation: { totalPeople: 2, tiedNames: 1, asOf: '2026-10-16', sourceId: 'wikidata-observed-name-counts' } })) };
  const rejected: Array<{ name: string; reason: string }> = [];
  const result = buildApplicationRanking(primary, observed, [{ kind: 'country_association', meta: { source: 'Wikidata' }, records: [
    { name: '国强', gender: 'male' }, { name: '约瑟夫', gender: 'male' },
  ] }], rejected) as Dataset;
  assert.deepEqual(result.records.map(row => row.name), ['沐宸', '建國', '国强']);
  assert.deepEqual(rejected.map(row => [row.name, row.reason]), [['佐武郎', 'translated_foreign_name'], ['约瑟夫', 'translated_foreign_name']]);
});
test('Chinese label audit removes Isabel but keeps Chinese and minority-language names', () => {
  const primary: Dataset = { meta: { country: 'CN', type: 'given_name', source: '公安部《全国姓名报告》', dataYear: 2021, isOfficial: true, isSample: false },
    records: [{ country: 'CN', type: 'given_name', name: '若汐', gender: 'female', year: 2021, rank: 1, totalEntries: 1 }] };
  const observed = { ...primary, records: ['伊莎贝尔', '梓莘', '卓玛'].map(name => ({ ...primary.records[0], name, count: 5,
    observation: { totalPeople: 5, tiedNames: 1, asOf: '2026-10-16', sourceId: 'wikidata-observed-name-counts' } })) };
  const result = buildApplicationRanking(primary, observed) as Dataset;
  assert.deepEqual(result.records.map(row => row.name), ['若汐', '梓莘', '卓玛']);
});
test('Chinese given-name ranks stay within the latest published year', () => {
  const primary: Dataset = { meta: { country: 'CN', type: 'given_name', source: '公安部《全国姓名报告》', dataYear: 2021, isOfficial: true, isSample: false },
    records: [
      { country: 'CN', type: 'given_name', gender: 'male', name: '一诺', year: 2020, rank: 1, totalEntries: 10 },
      { country: 'CN', type: 'given_name', gender: 'male', name: '沐宸', year: 2021, rank: 1, totalEntries: 10 },
    ] };
  const result = buildApplicationRanking(primary, undefined) as Dataset;
  assert.deepEqual(result.records.map(row => [row.name, row.rank]), [['沐宸', 1]]);
});
test('Korean Hanja aliases retain familiar positions and matches have exactly the source rank', () => {
  const kr = buildApplicationRanking(dataset('KR', ['김', '이', '박']), undefined) as Dataset;
  const cn = buildApplicationRanking(dataset('CN', ['王', '李', '张']), undefined) as Dataset;
  configureEngine({ appDatasets: [kr, cn] });
  assert.equal(getNameRecord({ sourceCountry: 'KR', name: '金', type: 'surname', rankingScope: 'app' })?.rank, 1);
  const result = diagnose({ sourceCountry: 'CN', name: '李', type: 'surname', rankingScope: 'app', destinationCountries: ['KR'] });
  assert.equal(result.record?.rank, 2);
  assert.equal(result.matches[0].record.name, '이');
  assert.equal(result.matches[0].record.rank, result.record?.rank);
  assert.equal(result.matches[0].equivalentRank, undefined);
  assert.equal(getNameRecord({ sourceCountry: 'KR', name: '이', type: 'surname', rankingScope: 'app' })?.rank, 2);
});
test('unlisted spellings have no app ranking or destination names', () => {
  const data = dataset('US', Array.from({ length: 150 }, (_, i) => `Surname${i}`));
  configureEngine({ appDatasets: [data] });
  const input = { sourceCountry: 'US', name: 'Unlisted', type: 'surname', rankingScope: 'app' } as const;
  assert.equal(getNameRecord(input), undefined);
  assert.deepEqual(diagnose({ ...input, destinationCountries: ['KR'] }).matches, []);
});

test('Japanese app given names retain a reading outside national coverage without asking for a spelling', () => {
  const japanese: Dataset = {
    meta: { country: 'JP', type: 'given_name', source: 'Published', dataYear: 2025, isOfficial: true, isSample: false },
    records: [
      { country: 'JP', type: 'given_name', name: 'じゅんのすけまる', gender: 'male', rank: 1, totalEntries: 2 },
      { country: 'JP', type: 'given_name', name: 'ジュンノスケマル', gender: 'male', rank: 2, totalEntries: 2 },
    ],
  };
  configureEngine({ appDatasets: [japanese] });
  const result = diagnose({ sourceCountry: 'JP', name: 'じゅんのすけまる', type: 'given_name', gender: 'male', rankingScope: 'app', destinationCountries: ['US'] });
  assert.equal(result.record?.name, 'じゅんのすけまる');
  assert.equal(result.record?.rank, 1);
});
test('Japanese app given names use hiragana and never guess ambiguous kanji', () => {
  const japanese: Dataset = {
    meta: { country: 'JP', type: 'given_name', source: 'Published', dataYear: 2025, isOfficial: true, isSample: false },
    records: [
      { country: 'JP', type: 'given_name', name: 'はると', aliases: ['陽翔', '晴人'], gender: 'male', rank: 1, totalEntries: 2 },
      { country: 'JP', type: 'given_name', name: 'はるひ', aliases: ['陽翔'], gender: 'male', rank: 2, totalEntries: 2 },
    ],
  };
  configureEngine({ appDatasets: [japanese] });
  const input: Omit<DiagnosisInput, 'name'> = { sourceCountry: 'JP', type: 'given_name', gender: 'male', rankingScope: 'app', destinationCountries: ['US'] };
  assert.equal(resolveJapaneseAppGivenNameReading({ ...input, name: 'ハルト' }), 'はると');
  assert.equal(resolveJapaneseAppGivenNameReading({ ...input, name: '晴人' }), 'はると');
  assert.equal(diagnose({ ...input, name: '晴人' }).input.name, 'はると');
  assert.equal(resolveJapaneseAppGivenNameReading({ ...input, name: '陽翔' }), undefined);
  assert.match(validateInput({ ...input, name: '陽翔' }) ?? '', /ひらがな/);
  assert.match(validateInput({ ...input, name: '未収録名' }) ?? '', /ひらがな/);
});

test('dictionary-only names and counts without a country evidence source are excluded', () => {
  const primary: Dataset = {
    meta: { country: 'JP', type: 'given_name', source: 'Published and dictionary', dataYear: 2025, isOfficial: false, isSample: false },
    records: [
      { country: 'JP', type: 'given_name', name: 'れん', gender: 'male', rank: 1, totalEntries: 2, year: 2025, rankingBasis: 'overall' },
      { country: 'JP', type: 'given_name', name: 'いまぬえる', aliases: ['イマヌエル'], gender: 'male', rank: 2, totalEntries: 2, isEstimated: true, rankingBasis: 'overall' },
    ],
  };
  const result = buildApplicationRanking(primary, undefined) as Dataset;
  configureEngine({ appDatasets: [result] });
  assert.deepEqual(result.records.map(row => [row.name, row.usageEvidence?.kind]), [['れん', 'published']]);
  assert.equal(getNameRecord({ sourceCountry: 'JP', name: 'イマヌエル', type: 'given_name', gender: 'male', rankingScope: 'app' }), undefined);
  const popular = dataset('IE', ['Example']);
  popular.meta.source = 'Popular Names by Country Dataset';
  popular.records[0].count = 10;
  assert.deepEqual(buildApplicationRanking(popular, undefined).records, []);
});

test('country ranking export drops table labels and missing-name values, including aliases', () => {
  const primary = dataset('US', ['Smith', 'All other names', 'Unknown', 'Garcia']);
  primary.records[0].aliases = ['Not stated', 'Smyth'];
  const rejected: { name: string; reason: string }[] = [];
  const result = buildApplicationRanking(primary, undefined, [], rejected) as Dataset;
  assert.deepEqual(result.records.map(row => [row.name, row.rank, row.totalEntries]), [['Smith', 1, 2], ['Garcia', 2, 2]]);
  assert.deepEqual(result.records[0].aliases, ['Smyth']);
  assert.deepEqual([...new Set(rejected.map(row => row.name))], ['All other names', 'Unknown']);
  assert.ok(rejected.every(row => row.reason === 'placeholder'));
  const korean = dataset('KR', ['김', '미상', '박']);
  assert.deepEqual(buildApplicationRanking(korean, undefined).records.map(row => row.name), ['김', '박']);
});

test('US first-name placeholders are excluded across sources while documented surnames remain', () => {
  const primary: Dataset = {
    meta: { ...dataset('US', []).meta, type: 'given_name', source: 'U.S. Social Security Administration' },
    records: ['Baby', 'James', 'Ref', 'Infant', 'Female'].map((name, index) => ({
      country: 'US', type: 'given_name', gender: 'male', name, rank: index + 1, totalEntries: 5,
    })),
  };
  primary.records[1].aliases = ['BABY', 'Jim'];
  assert.deepEqual(buildApplicationRanking(primary, undefined).records.map(row => row.name), ['James']);
  const census = { ...primary, meta: { ...primary.meta, source: 'U.S. Census Bureau' } };
  assert.deepEqual(buildApplicationRanking(census, undefined).records.map(row => [row.name, row.aliases]), [['James', ['Jim']]]);
  assert.deepEqual(buildApplicationRanking(dataset('US', ['Blank', 'Null', 'Baby']), undefined).records.map(row => row.name), ['Blank', 'Null', 'Baby']);
});

test('quality checks reject corrupted labels and preserve attested short names and punctuation', () => {
  for (const [country, name] of [['AF', 'إتش.'], ['BD', 'এম.'], ['GR', 'Α.'], ['RU', 'Дж.'], ['US', 'Josep M.']])
    assert.equal(isUsableRankingName(country, name, 'given_name'), false);
  assert.equal(isUsableRankingName('ES', 'master of ...', 'given_name'), false);
  assert.equal(isUsableRankingName('US', 'Fnu', 'given_name'), false);
  assert.equal(isUsableRankingAlias('US', 'Noname', 'given_name'), false);
  assert.equal(isUsableRankingName('BR', 'masculino', 'surname'), false);
  assert.equal(isUsableRankingName('BR', 'null', 'surname'), false);
  assert.equal(isUsableRankingName('PL', 'DR. VARGA', 'surname'), false);
  assert.equal(isUsableRankingName('VN', 'male', 'given_name'), false);
  assert.equal(isUsableRankingName('US', 'Null', 'surname'), true);
  assert.equal(isUsableRankingName('US', 'Test', 'surname'), true);
  assert.equal(isUsableRankingName('GB', 'St. John', 'given_name'), true);
  assert.equal(isUsableRankingName('BD', 'মোহাম্মদ', 'given_name'), true);
  assert.equal(isUsableRankingName('CN', '小明', 'given_name'), true);
  assert.equal(isUsableRankingName('AU', 'Un-Named', 'given_name'), false);
  assert.equal(isUsableRankingName('CA', 'OLIVIERXXXXXXXXXXXXX', 'given_name'), false);
  assert.equal(isUsableRankingName('CL', "D'", 'given_name'), false);
  assert.equal(isUsableRankingAlias('GB', 'D’', 'given_name'), false);
  assert.equal(isUsableRankingName('GB', 'Amelia-', 'given_name'), false);
  assert.equal(isUsableRankingName('TH', 'รรรรร', 'given_name'), false);
  assert.equal(isUsableRankingName('CL', 'Marico el que LO Lea', 'given_name'), false);
  assert.equal(isUsableRankingName('BE', 'O', 'surname'), true);
  assert.equal(isUsableRankingName('BE', "'t Kindt", 'surname'), true);
  assert.equal(isUsableRankingName('FR', 'de La Tour du Pin', 'surname'), true);
  assert.equal(isUsableRankingName('JP', '凛', 'given_name'), true);
  assert.equal(isUsableRankingAlias('KR', 'Kim', 'surname'), true);
  assert.equal(isUsableRankingAlias('KR', '金', 'surname'), true);
  assert.equal(isUsableRankingAlias('JP', '01', 'given_name'), false);
});

test('every supported country has a population-based target with a separate target for Korean surnames', () => {
  const target = loadCoverageTargets(process.cwd());
  const manifest = JSON.parse(readFileSync('public/data/manifest.json', 'utf8'));
  for (const entry of manifest.appRankings) assert.ok(target(entry.country, entry.type) > 0);
  assert.equal(target('US', 'given_name'), 20000);
  assert.equal(target('KR', 'surname'), 350);
  assert.equal(target('CH', 'given_name'), 10000);
  assert.equal(target('CH', 'surname'), 3000);
  assert.equal(target('GL', 'given_name'), 300);
});
test('short destination rankings use the source percentile and retain the actual local rank', () => {
  configureEngine({ appDatasets: [
    buildApplicationRanking(dataset('CN', ['王', '李', '张', '刘', '陈', '杨', '赵', '黄', '周', '吴']), undefined) as Dataset,
    buildApplicationRanking(dataset('KR', ['김', '이', '박']), undefined) as Dataset,
    buildApplicationRanking(dataset('GL', []), undefined) as Dataset,
  ] });
  const result = diagnose({ sourceCountry: 'CN', name: '刘', type: 'surname', rankingScope: 'app', destinationCountries: ['KR', 'GL'] });
  assert.equal(result.matches[0].record.name, '김');
  assert.equal(result.matches[0].record.rank, 1);
  assert.equal(result.matches[0].equivalentRank, 4);
  assert.equal(formatEquivalentRank(result.matches[0].equivalentRank!, 'ja'), '#4相当');
  assert.equal(result.unavailableCountries?.[0].country.code, 'GL');
});

test('the loader fetches the percentile chunk when it differs from the last destination chunk', async () => {
  const manifest = JSON.parse(readFileSync('public/data/manifest.json', 'utf8'));
  const rankings: { country: string; type: string; chunks: { gender: string; path: string; minRank: number; maxRank: number }[] }[] = manifest.appRankings;
  const destination = rankings.find(row => row.country === 'IE' && row.type === 'given_name')!
    .chunks.filter(chunk => chunk.gender === 'male');
  const sourceChunk = rankings.find(row => row.country === 'US' && row.type === 'given_name')!
    .chunks.find(chunk => chunk.gender === 'male' && chunk.minRank > destination.at(-1)!.maxRank)!;
  assert.ok(sourceChunk, 'The source rank must exceed the destination list length');
  const source = (JSON.parse(readFileSync('public' + sourceChunk.path, 'utf8')) as Dataset).records[0];
  const expectedRank = Math.round(source.rank / source.totalEntries * destination.at(-1)!.maxRank);
  assert.ok(expectedRank > 0 && expectedRank < destination.at(-1)!.minRank);

  const originalFetch = globalThis.fetch;
  const requested: string[] = [];
  globalThis.fetch = async path => {
    requested.push(String(path));
    return new Response(readFileSync('public' + String(path), 'utf8'));
  };
  try {
    const input = { name: source.name, type: 'given_name', gender: 'male', sourceCountry: 'US', rankingScope: 'app' } as const;
    await loadDiagnosisData(input.type, ['IE'], source.rank, input.gender, input.name, input.sourceCountry, input.rankingScope, source.totalEntries);
    const match = diagnose({ ...input, destinationCountries: ['IE'] }).matches[0];
    const percentileChunk = destination.find(chunk => chunk.minRank <= expectedRank && chunk.maxRank >= expectedRank)!;
    assert.ok(requested.includes(percentileChunk.path));
    assert.equal(match.record.rank, expectedRank);
    assert.equal(match.equivalentRank, source.rank);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('JP reading survey takes precedence over a public-person spelling and sets the destination position', () => {
  const input: DiagnosisInput = { sourceCountry: 'JP', name: 'はると', type: 'given_name', gender: 'male', rankingScope: 'app', destinationCountries: ['US'] };
  const meta = { type: 'given_name', source: 'NAMAE', dataYear: 2026, isOfficial: false, isSample: false, rankingScope: 'app' } as const;
  configureEngine({appDatasets:[
    {meta:{...meta,country:'JP'}, records:[{country:'JP',type:'given_name',gender:'male',name:'はると',rank:1413,totalEntries:7065}]},
    {meta:{...meta,country:'US'}, records:[{country:'US',type:'given_name',gender:'male',name:'James',rank:1,totalEntries:2000},{country:'US',type:'given_name',gender:'male',name:'Haywood',rank:1413,totalEntries:2000}]}
  ]});
  const result = diagnose(input);
  assert.equal(result.record?.rank, 1);
  assert.equal(result.record?.rankingBasis, 'reading');
  assert.deepEqual(result.record?.readingYears,[2023,2024,2025]);
  assert.equal(result.record?.meijiMean,1);
  const kentaro=diagnose({...input,name:'けんたろう'}).record;
  assert.equal(kentaro?.rank,578);
  assert.equal(kentaro?.meijiMean,undefined);
  assert.deepEqual(kentaro?.readingYears,[2023,2024,2025]);
  assert.equal(diagnose({...input,name:'ゆり',gender:'female'}).record?.rank,176);
  assert.equal(diagnose({...input,name:'じゅん'}).record?.rank,338);
  assert.equal(result.matches[0]?.record.name, 'James');
  assert.equal(diagnose({...input,name:'そうた'}).record?.rank, 8);
  assert.equal(diagnose({...input,name:'ひなた'}).record?.rank, 7);
  assert.equal(diagnose({...input,name:'みお',gender:'female'}).record?.rank, 4);
});
