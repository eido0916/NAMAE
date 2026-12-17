import {withBasePath} from "@/lib/base-path";
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: '診断結果の読み方｜NAMAE',
  description: 'NAMAEのアプリ内順位、同順位と近い位置の違い、データなしの意味、英字の読み方の限界を具体例で説明します。',
};

export default function GuidePage() {
  return (
    <main className="policy-page editorial-page">
      <span className="eyebrow">READ THE RESULTS</span>
      <h1>診断結果の読み方</h1>
      <p className="editorial-lead">NAMAEは、各国・地域の資料に載った名前を同じリスト内の位置で比較するツールです。「別の国で同じ名前になる」という意味ではありません。結果を楽しみながら、順位の対象と限界も確かめられるように、このページで表示の読み方を説明します。</p>

      <nav className="editorial-toc glass" aria-label="このページの目次">
        <strong>このページでわかること</strong>
        <a href="#rank">順位は何を数えている？</a>
        <a href="#compare">同順位と近い位置</a>
        <a href="#missing">名前が見つからないとき</a>
        <a href="#reading">英字の読みと出典</a>
      </nav>

      <section id="rank">
        <h2>日本の下の名前は、全国調査の読み方から</h2>
        <p>日本からの名の診断では、<a href="https://baby-calendar.jp/nazuke/">ベビーカレンダー</a>の全国の利用者を対象にした年別調査を使います。2025年の調査は103,194件です。調査参加者の赤ちゃんの傾向であり、全年齢の人口や全国の全出生届を集計したものではありません。</p>
        <p>2017〜2025年の記録のうち、読み・性別ごとに確認できた直近3年分（2年分だけなら2年分）の順位を等しい重みで平均し、四捨五入します。例えば「じゅん」（男子）の2023〜2025年の平均は約338位です。未収録の年を最下位として補うことはしません。対象年は結果に表示します。上位からの割合は平均順位を各年の総順位数の平均（四捨五入）で割った目安です。</p>
        <p>もう一つの目安として、<a href="https://www.meijiyasuda.co.jp/enjoy/ranking/">明治安田の名前調査</a>で2024〜2026年の3年とも男女別の読み方ベスト50に載った場合は、その3年の平均順位も併記します。調査対象と集計期間が違うため、2社の結果は別々に表示します。海外の名前を探す基準にはベビーカレンダーの平均を使います。</p>
        <p>調査年が異なる名前同士では、流行の時期も違います。複数年の記録がない読みには、船橋市の出生児の表記例やWikidataの人物記録を整理したアプリ内順位を使います。例えば、人物記録に多い名前でも、最近生まれた赤ちゃんに多いとは限りません。日本が比較先のときは、同じ平均順位に2025年を含む候補が一つだけあればその読みを使い、それ以外は従来の表記リストから探します。図鑑は引き続き表記別です。</p>
        <h2>同じ資料内の件数順とは？</h2>
        <p>公表資料で件数が確認できる場合、収録分を国・名と姓・性別・記録年・出典ごとに分け、自分より件数が多い表記の数に1を加えます。100件、80件、80件、50件なら1位、2位、2位、4位です。表示は収録した範囲に限られ、原資料の掲載範囲や公表順位と異なることがあります。比較用のアプリ内順位では一つずつ別の位置を割り当てます。</p>
        <h2>順位は「その資料に載った名前」の順番</h2>
        <p>結果に表示する「アプリ内順位」は、公開された出生・住民統計や名前の使用記録などをNAMAEが整理したリスト内の位置です。国全体の現在の人口順位や、すべての赤ちゃんの出生順位と同じものとして扱わないでください。資料によって対象地域、調査年、名と姓の区分、性別の分け方が異なります。</p>
        <p>優先資料の順位を残せるところは先に確保し、残る枠を他の記録で順に埋めます。このとき割り当てた位置を「統合順位」と表記します。<Link href="/stories/kim">名前の比較記事を読む</Link></p><p>結果のカードから名前の詳細を開き、順位の出典と対象を確認できます。公表資料そのものの順位がある場合と、複数の資料を合わせたアプリ内順位の場合は意味が違います。公開人物の記録から得た順位は、その人物群の中での使用例を示し、一般人口を代表しません。</p>
        <p>たとえば「50位」と表示されても、50人がその名前を使ったという意味ではありません。また、同じ50位でも国や資料が違えば人数や割合は比較できません。</p>
      </section>

      <section id="compare">
        <h2>「同じ順位」と「近い位置」の違い</h2>
        <p>比較先のリストに入力元と同じ順位がある場合は、その順位の名前を表示します。該当する順位がないときは、各リストの「順位 ÷ 収録件数」が最も近い名前を探し、「リスト内で近い位置」または「#○相当」と示します。</p>
        <div className="guide-example glass">
          <h3>計算の例（架空のリスト）</h3>
          <p>入力元が<strong>1,000件中500位</strong>なら、リストの上位から50%の位置です。比較先が400件なら500位がないので、同じ50%の位置にある<strong>200位</strong>を探します。NAMAEはこのような位置を手がかりにします。ただし、この例は人数の割合や、名前の意味・発音の一致を表していません。</p>
        </div>
        <p>順位の差が小さくても、資料の収録件数が大きく違うことがあります。「同じくらい人気」という断定ではなく、異なる資料を見比べる入口として使ってください。</p>
      </section>

      <section id="missing">
        <h2>「データなし」は、その国に名前がないという意味ではない</h2>
        <p>名前が見つからないときは、資料の対象外、別の綴りで収録、公開人数の下限未満、読み方が複数あるなどの可能性があります。名前が実在しないと判断した表示ではありません。</p>
        <ol>
          <li>入力する国・地域と、名または姓の区分を確認する。</li>
          <li>現地の文字や一般的な綴りで試す。日本の下の名前は読み方をひらがなで入力する。</li>
          <li>結果カードの出典と調査年を見て、資料の対象に含まれるか確認する。</li>
        </ol>
        <p>特定の漢字表記だけで読みを決められない場合や、根拠のない国別順位を補えない場合は、無理に一致させません。</p>
      </section>

      <section id="reading">
        <h2>読み方と英字表記は目安</h2>
        <p>日本語から検索した場合のカタカナ、他の国から検索した場合の英字の読みは、名前を読むための補助です。元資料に英字の別表記があるときはそれを優先し、仮名・ハングルなどは対応する文字から英字へ変換します。英語圏での発音や、本人が使う読み方を保証するものではありません。</p>
        <p>読みを確認できない名前は「未確認」と表示します。名前の表記や読みには地域差や本人の選択があるため、正式な手続きや命名の根拠には使わないでください。読みや出典の誤りを見つけた場合は、<Link href="/sources/#corrections">訂正窓口</Link>から知らせてください。</p>
      </section>

      <section className="guide-next glass">
        <h2>実際のデータで確かめる</h2>
        <p>結果を見たら、カードの詳細と<Link href="/sources">データ出典</Link>を開いてください。名前の意味や文化を、順位だけで決めつけないことが大切です。</p>
        <div className="guide-actions"><a href={withBasePath("/name/")}>下の名前を調べる ↗</a><a href={withBasePath("/surname/")}>姓を調べる ↗</a></div>
      </section>

      <section id="english" lang="en">
        <h2>How to interpret NAMAE</h2><p>For Japanese given names, we average the latest two or three available annual reading ranks in Baby Calendar’s 2017–2025 survey data, rounded to a whole rank. This sample covers participating families across Japan. We separately show a Meiji Yasuda average for readings in the top 50 in all three years from 2024 to 2026. When fewer than two Baby Calendar years are available, we use the app list of Funabashi examples and Wikidata records. For Japan as a destination we prefer a unique matching average with 2025 coverage. Where comparable counts are available, details also show the rank among entries from the same source and group, with equal counts tied.</p>
        <p>NAMAE compares positions in country and region name lists. An app rank is a position in the data NAMAE can use, not a claim about the whole population. Equal ranks do not imply equal numbers of people, meanings or pronunciations. When an exact rank is missing, the tool chooses the closest position relative to each list&apos;s length.</p>
        <p>A missing result means the available data could not support a match. Latin reading guides are approximations and may differ from a person&apos;s own pronunciation. Open each result card for its scope and source, and see the <Link href="/sources">data sources</Link> before drawing conclusions.</p>
      </section>
    </main>
  );
}
