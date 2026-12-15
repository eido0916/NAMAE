import Link from "next/link";
import {notFound} from "next/navigation";
import {codes,notes,references} from "@/lib/atlas-copy";
import {Legend,Table,StoryList} from "@/components/library";
import {CountryFlag} from "@/components/country-flag";
import {CountryStart} from "@/components/namae";
import {EditorialAds} from "@/components/editorial-ads";
export function generateStaticParams(){return codes.map(c=>({code:c.toLowerCase()}))}
type Props={params:Promise<{code:string}>};
async function find({params}:Props){const {code}=await params;return codes.find(c=>c.toLowerCase()===code)??notFound()}
export async function generateMetadata(p:Props){const [name,title,desc]=notes[await find(p)];return {title:name+"の名前と姓｜"+title+"｜NAMAE",description:desc}}
export default async function Page(p:Props){
 const c=await find(p),[name,title,desc,,tip]=notes[c],ref=references[c];
 return <main className="library"><EditorialAds/><Link href="/atlas" className="eyebrow"><CountryFlag code={c} label=""/> 世界の名前図鑑　/　{c}</Link><h1>{name}の名前と姓</h1>
 <h2>{title}</h2><p>{desc}</p><Legend/><div className="sheets">{[0,1,2].map(i=><Table key={i} group={i} code={c}/>)}</div>
 <p>{tip}</p>{ref&&<a className="more" href={ref[1]}>{ref[0]} ↗</a>}
 <CountryStart code={c} name={name}/><h2>関連する読み物</h2><StoryList code={c}/><p>編集　NAMAE　·　2026年12月15日　<Link href="/sources/#corrections">訂正窓口</Link></p></main>
}