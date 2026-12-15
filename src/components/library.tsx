"use client";
import {useReading,LanguageButton,CountryStart} from "./namae";
import {english,essays} from "@/lib/reading-en";
import {analysis} from "@/lib/analysis-copy";
import {references} from "@/lib/atlas-copy";
import {Lab} from "./reading-lab";
import Link from "next/link";
import {CountryFlag} from "./country-flag";
import {codes, notes as jp, groups, type Code} from "@/lib/atlas-copy";
import {stories} from "@/lib/stories";
import book from "@/lib/atlas.json";

export function CountryGrid(){
 const {en}=useReading();
 return <div className="places">{codes.map(code=><Link key={code} href={"/atlas/"+code.toLowerCase()}><CountryFlag code={code} label=""/><b>{(en?english:jp)[code][0]}</b><small>{code} ↗</small></Link>)}</div>
}
export function StoryList({code}:{code?:Code}){
 const {en}=useReading();
 return <div className="story-list">{stories.map(({slug,title,pair},i)=>!code||pair.includes(code)?<Link key={slug} href={"/stories/"+slug}><small>{String(i+1).padStart(2,"0")}　{pair.join(" / ")}</small><strong>{en?essays[slug][0]:title}</strong><span>↗</span></Link>:null)}</div>
}
export function Table({code,group}:{code:Code;group:number}){
 const {total,items}=book[code][group];
 const sources=[...new Map(items.map(i=>[i.url,i.source])).entries()];
 const {en}=useReading();
 return <section className="sheet glass">
 <h2>{(en?english:jp)[code][0]}{en?" · "+["Male names","Female names","Surnames"][group]:"の"+groups[group]}</h2><small>{en?total.toLocaleString("en-US")+" entries":"アプリ内 "+total.toLocaleString("ja-JP")+" 件中"}</small>
 <ol>{items.map((item,i)=><li key={item.name}><span>{i+1}</span><div><b lang={code==="CN"?"zh":code==="KR"?"ko":undefined}>{item.name}</b><small>{(en?english:jp)[code][3].split(" ")[group*5+i]}</small></div>{item.combined&&<em>{en?"Combined":"統合"}</em>}</li>)}</ol>
 {sources.map(([url,name])=><a key={url} href={url}>{en?"Source · "+new URL(url).hostname:"出典　"+name} ↗</a>)}</section>
}
export function Legend(){
 const {en}=useReading();
 if(en)return <p className="legend">First five entries in each list. Combined marks positions assigned when merging sources. Totals count spellings. Latin forms are reading aids. <Link href="/guide#english">How ranks work</Link></p>;
 return <p className="legend">各リストの先頭5件を掲載。「統合」は複数資料を整理する際に位置を割り当てた項目です。件数は収録表記の数で、人口や出生数とは異なります。カナは読みの一例です。<Link href="/guide">順位の決め方</Link></p>
}
export function Examples(){
 const countries:Code[]=["JP","US","GB","KR","FR"];
 const {en}=useReading();
 return <div className="examples"><table><caption>{en?"Five surname matches by app rank":"姓の診断例　同じアプリ内順位で並べた5組"}</caption>
 <thead><tr><th>{en?"Rank":"順位"}</th>{countries.map(c=><th key={c}>{(en?english:jp)[c][0]}</th>)}</tr></thead>
 <tbody>{[0,1,2,3,4].map(i=><tr key={i}><th>{i+1}</th>{countries.map(c=><td key={c}>{book[c][2].items[i].name}</td>)}</tr>)}</tbody></table></div>
}
export function Discover(){
 const {en}=useReading();
 return <section className="discover" lang={en?"en":"ja"}><LanguageButton/>
 <div className="eyebrow">NAME ATLAS　/　01</div>
 <h2>{en?"Where does Satō travel?":"佐藤さんがアメリカに行くと、Smith さん。では、Sato さんが日本に来たら？"}</h2>
 <p>{en?"Satō in Japan, Smith in the US and Kim in Korea all lead their respective lists. Follow the rows to see what other surnames have in common.":"「佐藤に決まってる」と思ったら、意外な苗字が出てきました。ヒントは、アメリカにも Sato さんがいることです。"}</p>
 <Examples/><Link className="more" href="/stories/sato">{en?"What happens if Sato comes back? ↗":"答えを見る ↗"}</Link>
 <h2>{en?"World name atlas":"世界の名前図鑑"}</h2><p>{en?"Explore original spellings and Latin reading guides across ten countries.":"10か国の名と姓を、現地の表記とカナで見比べられます。"}</p><CountryGrid/>
 <h2>{en?"Stories behind the names":"名前をめぐる読み物"}</h2><StoryList code="JP"/><Link className="more" href="/stories">{en?"Read all ten stories ↗":"全10本を読む ↗"}</Link>
 <h2>{en?"Frequently asked questions":"よくある質問"}</h2>{(en?faq:questions).map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
 </section>
}
const questions=[
 ["本名を入れる必要はありますか？","例にある「はると」や「佐藤」で試せます。名前と姓は分けて入力してください。"],
 ["どの国を選べばいいですか？","最初に選ぶのは入力する名前を探す国です。比較先は結果画面の「国を追加・変更」で選べます。"],
 ["ひらがなと漢字で結果は変わりますか？","日本の下の名前は読みをひらがなで調べます。全国調査で2年以上確認できる読みは直近最大3年分の平均順位、それ以外はアプリ内順位を使います。姓は漢字や収録済みの読みでも検索できます。"],
 ["順位が同じなら人数も同じですか？","人数は異なります。収録件数も国ごとに違い、1万件中の100位と千件中の100位では上位からの割合も異なります。"],
 ["上位20%とは？","順位をリストの件数（読み別の平均順位なら各年の総順位数の平均）で割った値が約0.2という意味です。その名前を使う人の割合は示していません。"],
 ["名前が見つからないときは？","名と姓の区分、国、名なら性別も確認してください。現地の綴りで試しても、資料に未収録の場合があります。"],
 ["図鑑が10か国なのはなぜ？","図鑑は資料の違いや読みを紹介する特集です。診断できる国はフォームの国・地域一覧で確認できます。"],
 ["英字で読みたいときは？","日本以外の国を入力元に選ぶと、診断後のカード詳細で対応する名前の英字の読みが見られます。"],
 ["iPhoneで保存するには？","結果を画像保存を押し、共有シートが開いたら「画像を保存」を選びます。"],
 ["結果を後で見返せますか？","再読み込みで結果は消えます。ページを閉じる前に結果画像を保存してください。"]
];
const faq=[
 ["Do I need my real name?","No. Try a suggested name or use a surname like Smith with the United States selected."],
 ["Which country should I select?","Choose the source for your input first. Change the destinations on the results page."],
 ["Can two spellings sound the same?","Yes. Different written forms may have separate positions, even when they share a reading."],
 ["Does equal rank mean equal numbers?","No. The sizes and coverage of the lists vary. Counts can differ widely."],
 ["What does top 20% mean?","The position divided by the list length is about 0.2. It does not describe a share of people."],
 ["What if a name is missing?","Check the spelling, country, name type and gender where applicable. Some names are outside our sources."],
 ["Why only ten profiles?","These are selected case studies. The main form offers more destinations."],
 ["Where are pronunciation hints?","Open a result card. Searches from Japan show kana where available. Other origins use Latin letters."],
 ["How do I save on iPhone?","Tap Save and choose Save Image if the share sheet opens."],
 ["Will I keep my results?","Reloading clears results. Save an image before closing the page."]
];
export function LibraryIndex({atlas=false}:{atlas?:boolean}){
 const {en}=useReading();
 return <main className="library" lang={en?"en":"ja"}><LanguageButton/><span className="eyebrow">{atlas?"NAME ATLAS　/　10 COUNTRIES":"FIELD NOTES　/　01 — 10"}</span>
 {atlas?<><h1>{en?"World name atlas":"世界の名前図鑑"}</h1><p>{en?"Explore 150 spellings and the records behind them.":"名と姓、合わせて150の表記を集めました。国を選ぶと、どの地域のどんな記録に基づくかも分かります。"}</p><CountryGrid/><h2>{en?"Five countries, one rank at a time":"同じ位置にある、五つの国の姓"}</h2><Examples/><Link className="more" href="/stories">{en?"Read the comparisons":"比較記事を読む"} ↗</Link></>:<><h1>{en?"Stories behind the names":"名前をめぐる読み物"}</h1><p>{en?"Five children answer to Haruto. Two men trade names by swapping syllables. Ten short stories from the world’s name lists.":"一つの名札に、二通りの読み方。五人のクラスに、同じ読みの名前が五つ。世界の名前で遊ぶ短いお話です。"}</p><StoryList/></>}
 </main>
}
export function Profile({code:c}:{code:Code}){
 const {en}=useReading(), [name,title,desc,,tip]=(en?english:jp)[c],ref=references[c];
 return <main className="library" lang={en?"en":"ja"}><LanguageButton/><Link href="/atlas" className="eyebrow"><CountryFlag code={c} label=""/>{en?"Name atlas":"世界の名前図鑑"}　/　{c}</Link>
 <h1>{en?"Names in "+name:name+"の名前と姓"}</h1><h2>{title}</h2><p>{desc}</p><Legend/><div className="sheets">{[0,1,2].map(i=><Table key={i} group={i} code={c}/>)}</div>
 <p>{tip}</p>{ref&&<a className="more" href={ref[1]}>{ref[0]} ↗</a>}
 <CountryStart code={c} name={name}/><h2>{en?"Related stories":"関連する読み物"}</h2><StoryList code={c}/><p>NAMAE　·　2026-12-16　<Link href="/sources/#corrections">{en?"Corrections":"訂正窓口"}</Link></p></main>
}
export function Article({slug}:{slug:string}){
 const {en}=useReading(),s=stories.find(v=>v.slug===slug)!;
 const next=stories[(stories.indexOf(s)+1)%stories.length];
 const [title,lead,reveal,why,turn,ending]=en?essays[slug]:[s.title,s.lead,s.reveal,s.why,s.turn,s.ending];
 const [first,body,second,detail]=analysis[slug].slice(en?4:0);
 return <main key={slug} className="library article" lang={en?"en":"ja"}><LanguageButton/><Link href="/stories" className="eyebrow">{en?"Stories":"読み物一覧"}　/　{s.pair.join(" × ")}</Link><h1>{title}</h1>
 <small>{en?"Analysis by NAMAE · Updated":"文・集計　NAMAE　·　更新"} 2026-12-16</small><p>{lead}</p>
 <div className="answer-line">{reveal}</div>
 <p>{why}</p><p>{turn}</p><p>{ending}</p>
 <details className="evidence"><summary>{en?"See the names, numbers and sources":"実際の名前と出典を見る"}</summary>
 <Lab slug={slug} pair={s.pair} group={s.group}/>
 <h2>{first}</h2><p>{body}</p><h2>{second}</h2><p>{detail}</p>
 <Legend/><div className="sheets">{s.pair.map(c=><Table key={c} code={c} group={s.group}/>)}</div></details>
 {slug==="jobs"&&<div className="guide-actions">{[references.US!,references.DE!,["Cambridge · miller","https://dictionary.cambridge.org/dictionary/english/miller"]].map(([label,url])=><a key={url} href={url}>{label} ↗</a>)}</div>}
 <h2>{en?"Explore both profiles":"図鑑で読み方と資料を見る"}</h2><div className="guide-actions">{s.pair.map(c=><Link key={c} href={"/atlas/"+c.toLowerCase()}>{(en?english:jp)[c][0]} ↗</Link>)}</div>
 <Link className="more" href={"/stories/"+next.slug}>{en?"Read next · "+essays[next.slug][0]:"次に読む　"+next.title} →</Link></main>
}
