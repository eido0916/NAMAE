"use client";
import {useEffect,useState} from "react";
import type { NameRecord,ReferenceNameRecord } from "@/lib/types";
import {sourcePosition} from "@/lib/source-position";
import {releaseVersion} from "@/lib/data-loader";
import {usageEvidenceLabel} from "@/lib/app-ranking-copy";
import {withBasePath} from "@/lib/base-path";

type Index=Parameters<typeof sourcePosition>[1];
let pending:Promise<Index|undefined>|undefined;
function getIndex(){
  return pending??=Promise.all([import("@/lib/source-ranks.json"), releaseVersion()])
    .then(([{default:data},version])=>data.version===version?data:undefined)
    .catch(()=>{pending=undefined;return undefined});
}
export function SurveyComparison({record,ja}:{record:NameRecord|ReferenceNameRecord;ja:boolean}){
  if(!record.meijiMean)return null;
  return <small><a style={{textDecoration:"underline"}} href="https://www.meijiyasuda.co.jp/enjoy/ranking/" target="_blank" rel="noopener noreferrer">{ja?"明治安田の名前調査":"Meiji Yasuda survey"} ↗</a>
    {ja?` では、2024〜2026年の読み別平均は約${record.meijiMean}位です。`:` · 2024–2026 mean reading rank #${record.meijiMean}`}
  </small>;
}
export function RankEvidence({record,ja}:{record:NameRecord|ReferenceNameRecord;ja:boolean}){
  const [index,setIndex]=useState<Index>();
  const e=record.usageEvidence;
  useEffect(()=>{
    if(e?.kind==="published" && record.count) void getIndex().then(setIndex);
  },[e,record.count]);
  if(!e)return null;
  const p=index && sourcePosition(record,index);
  const src=e.url?.startsWith("/")?withBasePath(e.url):e.url;
  return <div className="source-position" lang={ja?"ja":"en"}>
    {record.readingYears && <strong>{ja?"全国調査の平均順位":"Japan · mean survey rank"} #{record.rank} ({record.readingYears.join(", ")})</strong>}
    <SurveyComparison record={record} ja={ja}/>
    {p && <><strong>{ja?"同じ資料内の件数順":"Rank by count in this source"} #{p.rank.toLocaleString("en")} / {p.total.toLocaleString("en")}</strong>
    <span>{ja?"集計値":"Count"} {record.count?.toLocaleString("en")}{p.tied>1 && (ja?" · 同順位の表記 "+p.tied.toLocaleString("en")+"件":" · "+p.tied.toLocaleString("en")+" spellings tied")}</span></>}
    <small>{record.readingYears?(ja?"集計元":"Source"):usageEvidenceLabel(e,ja?"ja":"en")} · {src?<a href={src} target="_blank" rel="noopener noreferrer">{e.source} ↗</a>:e.source}</small>
    {p && <small>{ja?"収録した同じ資料・区分の中で集計。同数は同順位です。国をまたぐ比較にはアプリ内の並び順を使います。":"Within the same source and group. Equal counts share a rank. Cross-country matches use app positions."}</small>}
  </div>
}
