import {readFileSync,writeFileSync} from 'node:fs';
import {readingAverages} from './reading-averages.mjs';

// Keep raw annual results outside the public data and outside git.
// Pass a private JSONL cache of { key: sex + reading, records: [...] }.
const [cache, latest] = process.argv.slice(2);
const read = path => readFileSync(path,'utf8');
const original = JSON.parse(read('data-sources/rankings/jp-baby-calendar.json')).records;
const keys = new Set(original.map(r=>r.sex+r.reading));
const extra = [];
for(const line of read(cache).trim().split(/\r?\n/)){
  const {key,records} = JSON.parse(line);
  if(keys.has(key) || records.some(r=>r.sex+r.reading!==key)) throw Error(key);
  keys.add(key);
  extra.push(...records);
}
const added = readingAverages(extra);
const comparisons = {};
// The annual top-50 lists are truncated. Only average complete three-year runs.
for(const year of [2024,2025,2026]){
  const rows=JSON.parse(read(year===2026?latest:'data-sources/rankings/jp-'+year+'.json'));
  for(const {sex,yomi,rank,year:observed} of rows){
    const key=sex+yomi.normalize('NFKC').replace(/[ァ-ヶ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96));
    const series=comparisons[key]??={};
    if(!/^[mf][ぁ-ゖー]+$/u.test(key)||+observed!==year||!Number.isInteger(+rank)||+rank<1||+rank>50||series[year])throw Error(key);
    series[year]=+rank;
  }
}
const meiji={};
for(const [key,series] of Object.entries(comparisons)){
  const ranks=Object.values(series);
  if(ranks.length===3)meiji[key]=Math.round(ranks.reduce((a,b)=>a+b)/3);
}
const sort = obj=>Object.fromEntries(Object.entries(obj).sort(([a],[b])=>a<b?-1:1));
writeFileSync('src/lib/reading-supplement.json',JSON.stringify({added:sort(added),meiji:sort(meiji)})+'\n');
console.log({added:Object.keys(added).length,comparisons:Object.keys(meiji).length});
