import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";

export function sample(root,manifest){
  function rows(code,group,start=1){
    const gender=["male","female",undefined][group];
    const entry=manifest.appRankings.find(x=>x.country===code&&x.type===(gender?"given_name":"surname"));
    const chunk=entry.chunks.find(x=>x.gender===gender&&x.minRank<=start&&start<=x.maxRank);
    const bytes=readFileSync(join(root,chunk.path.slice(6)));
    if(createHash("sha256").update(bytes).digest("hex")!==chunk.sha256)throw Error(chunk.path);
    return JSON.parse(gunzipSync(bytes)).records;
  }
  const lists={};
  for(const key of "JP0 JP2 CN0 US2 GB2 DE0 DE1 DE2 IT1 FR0 KR0 KR2 ES0 ES1 BR0".split(" ")){
    const a=rows(key.slice(0,2),Number(key[2])).slice(0,100);
    if(a.length!==100||a.some((r,i)=>r.rank!==i+1))throw Error(key);
    lists[key]={names:a.map(r=>r.name),sources:[...new Set(a.map(r=>r.usageEvidence.url))]};
  }
  const haruto=rows("JP",0,1413).find(r=>r.rank===1413);
  return {lists, kana:rows("JP",0).slice(0,100).filter(r=>r.aliases?.includes("はると")).map(r=>r.name),
    checks:[...["JP","US"].map(c=>rows(c,2,4959).find(r=>r.rank===4959).name),rows("US",2,4959).find(r=>r.rank===4959).count,...rows("JP",2,296).slice(295,297).map(r=>r.name),haruto.name,haruto.totalEntries,haruto.usageEvidence.source,rows("JP",2,1000).find(r=>r.rank===1000).name,
    ...rows("US",2).slice(0,2).map(r=>r.count),...rows("JP",2).slice(0,2).map(r=>r.count)]};
}
if(process.argv[1]?.endsWith("reading-sample.mjs")){
  const dir=process.argv[2];
  writeFileSync("src/lib/reading-sample.json",JSON.stringify(sample(dir,JSON.parse(readFileSync(join(dir,"manifest.json")))),null,2)+"\n");
}
