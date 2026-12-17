import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

// Regenerate only after checking the matching readings and commentary.
export function atlas(root,manifest){
  const book={};
  for(const code of 'JP US GB FR DE KR CN IT ES BR'.split(' ')){
    book[code]=['male','female',undefined].map(gender=>{
      const entry=manifest.appRankings.find(a=>a.country===code && a.type===(gender?'given_name':'surname'));
      const chunk=entry.chunks.find(c=>c.gender===gender && c.minRank===1);
      const bytes=readFileSync(join(root,chunk.path.slice(6)));
      if(createHash('sha256').update(bytes).digest('hex')!==chunk.sha256) throw Error(chunk.path);
      const top=JSON.parse(gunzipSync(bytes)).records.slice(0,5);
      return {total:top[0].totalEntries,items:top.map(({name,isEstimated,usageEvidence})=>({name,combined:!!isEstimated,source:usageEvidence.source,url:usageEvidence.url}))};
    });
  }
  return book;
}
if(process.argv[1]?.endsWith('atlas.mjs')){
  const dir=process.argv[2];
  const book=atlas(dir,JSON.parse(readFileSync(join(dir,'manifest.json'))));
  writeFileSync('src/lib/atlas.json',JSON.stringify(book,null,2)+'\n');
}
