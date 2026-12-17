"use client";
import {useState} from "react";
import {useReading} from "./namae";
import sample from "@/lib/reading-sample.json";
import {notes,type Code} from "@/lib/atlas-copy";
import {english} from "@/lib/reading-en";
import book from "@/lib/atlas.json";

export function Lab({slug,pair,group}:{slug:string;pair:Code[];group:number}){
 const {en}=useReading(),[limit,setLimit]=useState(100),[rank,setRank]=useState(1000);
 const [a,b]=pair.map(c=>sample.lists[(c+group) as keyof typeof sample.lists]);
 const [left,right]=pair.map(c=>(en?english:notes)[c][0]);
 const match=["atlantic","birth","jose"].includes(slug);
 const names=a.names.slice(0,limit), other=b.names.slice(0,limit);
 const upper=other.map(v=>v.toUpperCase());
 const rows=names.map((v,i)=>[v,i+1,upper.indexOf(v.toUpperCase())+1] as const).filter(row=>row[2]);
 const marked=(s:string)=>/\p{M}/u.test(s.normalize("NFD"));
 const select=(s:string)=>slug==="andre"?marked(s):slug==="spaces"?s.includes(" "):true;
 const keys=slug==="haruto"?sample.kana:names.filter(select);
 const total=book.JP[2].total, short=book.KR[2].total;
 const actual=rank<=short?rank:Math.max(1,Math.round(rank*short/total));
 return <section className="lab glass"><h2>{en?"Check the numbers":"自分で確かめる"}</h2>
 {slug==="kim"?<>
 <label>{en?"Position in Japan":"日本の姓の位置"}　#{rank}<input type="range" min="1" max={total} value={rank} onChange={e=>setRank(+e.target.value)}/></label>
 <div>{[296,297,1000].map(n=><button key={n} type="button" aria-pressed={rank===n} onClick={()=>setRank(n)}>#{n}</button>)}</div>
 <p aria-live="polite">{en?"Korea":"韓国"}　<strong>#{actual}</strong>　{rank<=short?(en?"Same rank":"同じ順位"):rank+" ÷ "+total+" × "+short+" ≈ "+(rank*short/total).toFixed(2)}</p>
 </>:<>
 {slug!=="haruto"&&<div>{[5,20,100].map(n=><button type="button" key={n} aria-pressed={limit===n} onClick={()=>setLimit(n)}>{en?"First "+n:"先頭"+n+"件"}</button>)}</div>}
 {match?<><p aria-live="polite">{en?"Shared spellings":"共通の綴り"}　<strong>{rows.length}</strong>　{en?"Same position":"同じ位置"}　<strong>{rows.filter(r=>r[1]===r[2]).length}</strong></p>
 <p>{en?"Only letter case is ignored.":"英字の大文字・小文字だけをそろえた結果です。"}</p>
 {rows.length>0&&<div className="lab-scroll"><table><thead><tr><th>{en?"Name":"表記"}</th><th>{left}</th><th>{right}</th></tr></thead><tbody>{rows.map(([v,i,j])=><tr key={i}><td>{v}</td><td>#{i}</td><td>#{j}</td></tr>)}</tbody></table></div>}</>:<>
 <p>{slug==="haruto"?(en?"Entries with Haruto as an alias in the first 100":"先頭100件で別表記に「はると」を含む項目"):slug==="andre"?(en?"Names containing a combining mark after NFD decomposition":"UnicodeのNFD分解後に結合記号を含む表記"):slug==="spaces"?(en?"Entries with a space":"空白を含む項目"):(en?"Source order in the app":"アプリ内の掲載順")}</p>
 {[[left,keys,names],[right,other.filter(select),other]].slice(0,slug==="haruto"?1:2).map(([label,items,all])=><div key={String(label)}><b>{label} · {items.length}</b><div className="lab-scroll">{(items as string[]).map(v=><span key={v}>#{(all as string[]).indexOf(v)+1} {v}　</span>)}</div></div>)}
 </>}
 </>}
 <details><summary>{en?"Sample and sources":"集計範囲と出典"}</summary><p>{en?"NAMAE release of 15 December 2026. Each spelling counts once in its list. The name lists are ordered by app rank.":"2026年12月15日公開版の各リストで、1項目を1件として集計。順位の計算には各リストの全件数を使います。"}</p>
 {[a,b].map((data,i)=>data.sources.map((url,j)=><a key={url+i} href={url}>{i?right:left} · {new URL(url).hostname} {j+1} ↗</a>))}</details>
 </section>
}
