import {readFileSync,writeFileSync} from "node:fs";

// A NAMAE statistic only. Never ship the source table or individual annual results.
export function readingAverages(rows){
  const groups=new Map();
  for(const row of rows){
    const {sex,reading,rank,totalEntries,year}=row;
    if(!["m","f"].includes(sex)||!/^([ぁ-ゖー]+)$/u.test(reading)||![rank,totalEntries,year].every(Number.isSafeInteger)||rank<1||rank>totalEntries||year<2017||year>2025)throw Error(JSON.stringify(row));
    const key=sex+reading;
    if(!groups.has(key))groups.set(key,[]);
    const group=groups.get(key);
    if(group.some(r=>r.year===year))throw Error("Duplicate reading and year: "+key);
    group.push(row);
  }
  const result={};
  for(const [key,group] of groups){
    if(group.length<2)continue;
    const selected=group.sort((a,b)=>b.year-a.year).slice(0,3);
    const mean=field=>Math.round(selected.reduce((sum,row)=>sum+row[field],0)/selected.length);
    result[key]={rank:mean("rank"),total:mean("totalEntries"),years:selected.map(r=>r.year).reverse()};
  }
  return result;
}
if(process.argv[1]?.endsWith("reading-averages.mjs")){
  const input=JSON.parse(readFileSync("data-sources/rankings/jp-baby-calendar.json","utf8"));
  const averages=readingAverages(input.records);
  writeFileSync("src/lib/reading-averages.json",JSON.stringify(averages)+"\n");
  console.log(Object.keys(averages).length);
}
