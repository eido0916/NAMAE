import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { pinyin } from 'pinyin-pro';
import { observedNativeLabel } from './observed-native-labels.mjs';

const root = resolve(import.meta.dirname, '..');
const foreign = join(root, 'data-sources/rankings/foreign');
const readGzip = path => JSON.parse(gunzipSync(readFileSync(path)));
const labels = { ...readGzip(join(foreign, 'wikidata-country-names/entity-labels.json.gz')).labels,
  ...readGzip(join(foreign, 'observed-name-rankings/native-labels.json.gz')).labels };

// These are used in China in languages other than Mandarin. A different Latin
// spelling is not evidence that they are translations of foreign names.
const protectedNames = new Set(`
given_name|丹增 given_name|嘉措 given_name|卓玛 given_name|央金
given_name|洛桑 given_name|强巴 given_name|贡布 given_name|次仁
given_name|格桑 given_name|巴特尔 given_name|穆罕默德
given_name|阿卜杜拉 given_name|艾哈迈德 given_name|阿迪尔
given_name|阿西夫 given_name|伊力哈木 given_name|易卜拉欣
given_name|伊斯梅尔 given_name|艾沙 given_name|哈桑
surname|爱新觉罗 surname|愛新覺羅 surname|完顏 surname|完颜
surname|葉赫那拉 surname|叶赫那拉 surname|佟佳 surname|尉迟
surname|尉遲 surname|瓜尔佳 surname|赫舍里 surname|納喇
surname|纳喇 surname|博尔济吉特 surname|博爾濟吉特 surname|章佳
surname|扎基尔 surname|扎基罗夫
`.trim().split(/\s+/u));

const explicitExclusions = new Map([
  ['given_name|佐武郎', 'Japanese given name'],
  ['given_name|花子', 'Japanese given name'],
  ['surname|爱新觉罗奕梁', 'full personal name recorded as surname'],
]);

const normalizeLatin = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]/g, '');
function romanizations(name) {
  const primary = normalizeLatin(pinyin(name, { toneType: 'none', type: 'array' }).join(''));
  if ([...name].length > 3) return [primary];
  let options = [''];
  for (const character of name) {
    const readings = pinyin(character, { toneType: 'none', multiple: true, type: 'array' }).slice(0, 5);
    options = options.flatMap(prefix => readings.map(reading => prefix + normalizeLatin(reading))).slice(0, 80);
  }
  return [...new Set([primary, ...options])];
}
function similarity(a, b) {
  if (!a || !b) return 0;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let index = 1; index <= a.length; index++) {
    const current = [index];
    for (let other = 1; other <= b.length; other++)
      current[other] = Math.min(previous[other] + 1, current[other - 1] + 1,
        previous[other - 1] + Number(a[index - 1] !== b[other - 1]));
    previous = current;
  }
  return 1 - previous[b.length] / Math.max(a.length, b.length);
}

const records = new Map();
function add(type, name, entity, observedPeople = 0) {
  if (!/^[\p{Script=Han}]{2,}$/u.test(name)) return;
  const key = `${type}|${name}`;
  const existing = records.get(key) ?? { type, name, entities: new Set(), observedPeople: 0 };
  existing.entities.add(entity);
  existing.observedPeople = Math.max(existing.observedPeople, observedPeople);
  records.set(key, existing);
}
for (const type of ['given_name', 'surname']) {
  const observed = readGzip(join(foreign, `national-reference-supplements/observed-cn-${type}.json.gz`));
  for (const row of observed.records)
    for (const entity of row.entities)
      add(type, row.name, entity, row.evidenceRank?.observedPeople ?? 0);
  const association = readGzip(join(foreign, `wikidata-country-names/CN-${type}-citizenship.json.gz`));
  for (const row of association.bindings) {
    const entity = row.name?.value?.split('/').at(-1);
    if (!/^Q\d+$/.test(entity ?? '')) continue;
    const name = observedNativeLabel('CN', type, labels[entity] ?? {});
    if (name) add(type, name, entity);
  }
}

const candidates = [];
for (const [key, row] of records) {
  const english = [...new Set([...row.entities].map(entity => labels[entity]?.en).filter(Boolean))];
  if (!english.length) continue;
  const spellings = romanizations(row.name);
  const romanized = spellings[0];
  const score = Math.max(...english.flatMap(name => spellings.map(spelling => similarity(spelling, normalizeLatin(name)))));
  if (score >= .7) continue;
  candidates.push({ type: row.type, name: row.name, english, pinyin: romanized,
    similarity: Number(score.toFixed(3)), observedPeople: row.observedPeople,
    decision: protectedNames.has(key) ? 'keep_native_minority_or_historical_name' : 'exclude_translated_label' });
}
for (const [key, reason] of explicitExclusions) {
  const [type, name] = key.split('|');
  if (!candidates.some(row => row.type === type && row.name === name))
    candidates.push({ type, name, english: [], pinyin: '', similarity: null,
      observedPeople: 0, decision: 'exclude_translated_label', reason });
}
candidates.sort((a, b) => a.type.localeCompare(b.type) || b.observedPeople - a.observedPeople || a.name.localeCompare(b.name, 'zh'));
const excluded = candidates.filter(row => row.decision === 'exclude_translated_label');
const reportPath = join(root, 'reports/chinese-name-label-audit.json');
writeFileSync(reportPath, JSON.stringify({ method: 'Compare English Wikidata label with Mandarin pinyin; review exceptions for names used in China',
  similarityThreshold: .7, candidates, totals: {
    reviewed: candidates.length, excluded: excluded.length,
    kept: candidates.length - excluded.length,
  } }, null, 2) + '\n');
if (process.argv.includes('--write')) {
  const byType = type => excluded.filter(row => row.type === type).map(row => row.name).sort((a, b) => a.localeCompare(b, 'zh'));
  const lines = type => byType(type).map((name, index) => index % 12 === 0 ? `\n${name}` : ` ${name}`).join('');
  writeFileSync(join(root, 'src/lib/chinese-translated-names.mjs'),
    `// Generated by scripts/audit-chinese-name-labels.mjs from bilingual Wikidata labels.\n` +
    `// Exceptions for names used in China are documented in reports/chinese-name-label-audit.json.\n` +
    `const translatedGivenNames = new Set(\`${lines('given_name')}\n\`.trim().split(/\\s+/u));\n` +
    `const translatedSurnames = new Set(\`${lines('surname')}\n\`.trim().split(/\\s+/u));\n` +
    `\n/** Reject only translated labels in supplemental CN records. */\n` +
    `export function isTranslatedForeignChineseName(name, type) {\n` +
    `  return (type === 'surname' ? translatedSurnames : translatedGivenNames).has(name.normalize('NFKC'));\n` +
    `}\n`);
}
console.log(`Reviewed ${candidates.length} bilingual labels: ${excluded.length} translated labels, ${candidates.length - excluded.length} protected names.`);
