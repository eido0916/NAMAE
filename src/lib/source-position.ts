import type { NameRecord, ReferenceNameRecord } from "./types";

type Index = { version: string; groups: {key:string; pairs:number[]}[] };
export type Position = {rank:number; tied:number; total:number};

export function sourcePosition(record: NameRecord | ReferenceNameRecord, data: Index): Position | undefined {
  const e=record.usageEvidence;
  if (!record.count || e?.kind!=="published") return;
  const key=[record.country,record.type,record.gender??"",record.year??"",e.source,e.url??""].join("|");
  const pairs=data.groups.find(group=>group.key===key)?.pairs;
  if (!pairs) return;
  let rank=0, tied=0, total=0;
  for(let i=0;i<pairs.length;i+=2){
    if(pairs[i]===record.count){
      rank=total+1;
      tied=pairs[i+1];
    }
    total+=pairs[i+1];
  }
  if(rank) return {rank,tied,total};
}
