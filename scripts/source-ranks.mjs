import {readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {gunzipSync} from "node:zlib";
import {createHash} from "node:crypto";

// Compare counts only within a single file family, cohort and reported year.
// Never infer a frequency from a public figure, dictionary entry or missing count.
export function sourceRanks(root,manifest){
 const groups=[];
 let covered=0, tied=0;
 const countries=new Set();
 for(const dataset of manifest.appRankings){
   const buckets=new Map();
   for(const chunk of dataset.chunks){
     const bytes=readFileSync(join(root,chunk.path.slice(6)));
     if(createHash("sha256").update(bytes).digest("hex")!==chunk.sha256)throw Error(chunk.path);
     for(const r of JSON.parse(gunzipSync(bytes)).records){
       const evidence=r.usageEvidence;
       if(evidence?.kind!=="published"||!Number.isSafeInteger(r.count)||r.count<1)continue;
       const key=[r.country,r.type,r.gender??"",r.year??"",evidence.source,evidence.url??""].join("|");
       if(!buckets.has(key))buckets.set(key,new Map());
       const counts=buckets.get(key);
       counts.set(r.count,(counts.get(r.count)??0)+1);
     }
   }
   for(const [key,counts] of buckets){
     if(counts.size<2)continue;
     countries.add(dataset.country);
     const pairs=[];
     for(const [count,size] of [...counts].sort((a,b)=>b[0]-a[0])){
       pairs.push(count,size);
       covered+=size;
       if(size>1)tied+=size;
     }
     groups.push({key,pairs});
   }
 }
 console.log({countries:countries.size,covered,tied,groups:groups.length});
 return {version:manifest.dataVersion,groups};
}
if(process.argv[1]?.endsWith("source-ranks.mjs")){
 const root=process.argv[2];
 const index=sourceRanks(root,JSON.parse(readFileSync(join(root,"manifest.json"))));
 writeFileSync("src/lib/source-ranks.json",JSON.stringify(index)+"\n");
}
