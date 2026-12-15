import Link from "next/link";
import {notFound} from "next/navigation";
import {stories} from "@/lib/stories";
import {notes} from "@/lib/atlas-copy";
import {Legend,Table} from "@/components/library";
import {EditorialAds} from "@/components/editorial-ads";
export function generateStaticParams(){return stories.map(({slug})=>({slug}))}
type Props={params:Promise<{slug:string}>};
async function find({params}:Props){const {slug}=await params;return stories.find(s=>s.slug===slug)??notFound()}
export async function generateMetadata(p:Props){const s=await find(p);return {title:s.title+"｜NAMAE",description:s.lead}}
export default async function Page(p:Props){
 const s=await find(p),next=stories[(stories.indexOf(s)+1)%stories.length];
 return <main className="library article"><EditorialAds/><Link href="/stories" className="eyebrow">読み物一覧　/　{ s.pair.join(" × ")}</Link><h1>{s.title}</h1>
 <small>文・集計　NAMAE　·　2026年12月15日</small><p>{s.lead}</p><Legend/>
 <div className="sheets">{s.pair.map(c=><Table key={c} code={c} group={s.group}/>)}</div>
 <p>{s.why}</p><p>{s.tryIt}</p><div className="guide-actions">{s.pair.map(c=><Link key={c} href={"/atlas/"+c.toLowerCase()}>{notes[c][0]}の図鑑 ↗</Link>)}</div>
 <Link className="more" href={"/stories/"+next.slug}>次に読む　{next.title} →</Link></main>
}