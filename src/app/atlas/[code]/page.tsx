import {Profile} from "@/components/library";
import {notFound} from "next/navigation";
import {codes,notes} from "@/lib/atlas-copy";
import {EditorialAds} from "@/components/editorial-ads";
export function generateStaticParams(){return codes.map(c=>({code:c.toLowerCase()}))}
type Props={params:Promise<{code:string}>};
async function find({params}:Props){const {code}=await params;return codes.find(c=>c.toLowerCase()===code)??notFound()}
export async function generateMetadata(p:Props){const [name,title,desc]=notes[await find(p)];return {title:name+"の名前と姓｜"+title+"｜NAMAE",description:desc}}
export default async function Page(p:Props){return <><EditorialAds/><Profile code={await find(p)}/></>}
