import {CountryGrid,Examples} from "@/components/library";
import Link from "next/link";
export const metadata={title:"世界の名前図鑑｜NAMAE",description:"10か国の男性名、女性名、姓を現地表記・カナ・出典つきで比較。"};
export default function Page(){return <main className="library"><span className="eyebrow">NAME ATLAS　/　10 COUNTRIES</span><h1>世界の名前図鑑</h1><p>名と姓、合わせて150の表記を集めました。国を選ぶと、どの地域のどんな記録に基づくかも分かります。</p><CountryGrid/><h2>同じ位置にある、五つの国の姓</h2><Examples/><Link className="more" href="/stories">比較記事を読む ↗</Link></main>}