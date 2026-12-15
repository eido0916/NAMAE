import Link from "next/link";
import {CountryFlag} from "./country-flag";
import {codes, notes, groups, type Code} from "@/lib/atlas-copy";
import {stories} from "@/lib/stories";
import book from "@/lib/atlas.json";

export function CountryGrid(){
 return <div className="places">{codes.map(code=><Link key={code} href={"/atlas/"+code.toLowerCase()}><CountryFlag code={code} label=""/><b>{notes[code][0]}</b><small>{code} ↗</small></Link>)}</div>
}
export function StoryList({code}:{code?:Code}){
 return <div className="story-list">{stories.map(({slug,title,pair},i)=>!code||pair.includes(code)?<Link key={slug} href={"/stories/"+slug}><small>{String(i+1).padStart(2,"0")}　{pair.join(" / ")}</small><strong>{title}</strong><span>↗</span></Link>:null)}</div>
}
export function Table({code,group}:{code:Code;group:number}){
 const {total,items}=book[code][group];
 const sources=[...new Map(items.map(i=>[i.url,i.source])).entries()];
 return <section className="sheet glass">
 <h2>{notes[code][0]}の{groups[group]}</h2><small>アプリ内 {total.toLocaleString("ja-JP")} 件中</small>
 <ol>{items.map((item,i)=><li key={item.name}><span>{i+1}</span><div><b lang={code==="CN"?"zh":code==="KR"?"ko":undefined}>{item.name}</b><small>{notes[code][3].split(" ")[group*5+i]}</small></div>{item.combined&&<em>統合</em>}</li>)}</ol>
 {sources.map(([url,name])=><a key={url} href={url}>出典　{name} ↗</a>)}</section>
}
export function Legend(){
 return <p className="legend">各リストの先頭5件を掲載。「統合」は複数資料を整理する際に位置を割り当てた項目です。件数は収録表記の数で、人口や出生数とは異なります。カナは読みの一例です。<Link href="/guide">順位の決め方</Link></p>
}
export function Examples(){
 const countries:Code[]=["JP","US","GB","KR","FR"];
 return <div className="examples"><table><caption>姓の診断例　同じアプリ内順位で並べた5組</caption>
 <thead><tr><th>順位</th>{countries.map(c=><th key={c}>{notes[c][0]}</th>)}</tr></thead>
 <tbody>{[0,1,2,3,4].map(i=><tr key={i}><th>{i+1}</th>{countries.map(c=><td key={c}>{book[c][2].items[i].name}</td>)}</tr>)}</tbody></table></div>
}
export function Discover(){
 return <section className="discover" lang="ja">
 <div className="eyebrow">NAME ATLAS　/　01</div>
 <h2>佐藤さんが、海を渡ったら。</h2>
 <p>日本で佐藤、アメリカで Smith、韓国で 김。三つの姓をつなぐのは、各リストで最初に登場すること。あなたの姓に近い名前も探してみませんか。</p>
 <Examples/><Link className="more" href="/stories/sato">佐藤と Smith の比較を読む ↗</Link>
 <h2>世界の名前図鑑</h2><p>10か国の名と姓を、現地の表記とカナで見比べられます。</p><CountryGrid/>
 <h2>名前をめぐる読み物</h2><StoryList code="JP"/><Link className="more" href="/stories">全10本を読む ↗</Link>
 <h2>よくある質問</h2>{questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
 </section>
}
const questions=[
 ["本名を入れる必要はありますか？","例にある「はると」や「佐藤」で試せます。名前と姓は分けて入力してください。"],
 ["どの国を選べばいいですか？","最初に選ぶのは入力する名前を探す国です。比較先は結果画面の「国を追加・変更」で選べます。"],
 ["ひらがなと漢字で結果は変わりますか？","日本の下の名前は読みをひらがなで調べます。同じ読みの漢字を合算した順位ではありません。姓は漢字や収録済みの読みでも検索できます。"],
 ["順位が同じなら人数も同じですか？","人数は異なります。収録件数も国ごとに違い、1万件中の100位と千件中の100位では上位からの割合も異なります。"],
 ["上位20%とは？","順位をリストの件数で割った値が約0.2という意味です。その名前を使う人の割合は示していません。"],
 ["名前が見つからないときは？","名と姓の区分、国、名なら性別も確認してください。現地の綴りで試しても、資料に未収録の場合があります。"],
 ["図鑑が10か国なのはなぜ？","図鑑は資料の違いや読みを紹介する特集です。診断できる国はフォームの国・地域一覧で確認できます。"],
 ["英字で読みたいときは？","日本以外の国を入力元に選ぶと、診断後のカード詳細で対応する名前の英字の読みが見られます。"],
 ["iPhoneで保存するには？","結果を画像保存を押し、共有シートが開いたら「画像を保存」を選びます。"],
 ["結果を後で見返せますか？","再読み込みで結果は消えます。ページを閉じる前に結果画像を保存してください。"]
];
