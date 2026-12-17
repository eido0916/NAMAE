import {Article} from "@/components/library";
import {notFound} from "next/navigation";
import {stories} from "@/lib/stories";

import {EditorialAds} from "@/components/editorial-ads";
export function generateStaticParams(){return stories.map(({slug})=>({slug}))}
type Props={params:Promise<{slug:string}>};
async function find({params}:Props){const {slug}=await params;return stories.find(s=>s.slug===slug)??notFound()}
export async function generateMetadata(p:Props){const s=await find(p);return {title:s.title+"｜NAMAE",description:s.lead}}
export default async function Page(p:Props){return <><EditorialAds/><Article slug={(await find(p)).slug}/></>}
