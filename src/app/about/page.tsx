import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'NAMAEについて・運営と問い合わせ',
  description: 'NAMAEが名前を比較する目的、資料の扱い、訂正方針、運営者への連絡先を説明します。',
};

export default function AboutPage() {
  return (
    <main className="policy-page editorial-page">
      <span className="eyebrow">ABOUT NAMAE</span>
      <h1>NAMAEについて</h1>
      <p className="editorial-lead">NAMAEは、名前を手がかりに世界の資料や表記に触れるための診断ツールです。自分の名前を別の国の名前リストと比べると、見慣れない文字や読み、順位の付け方の違いに出会えます。その違いを安心して確かめられるよう、結果と一緒に対象・出典・限界を示します。</p>

      <section>
        <h2>このサイトでできること</h2>
        <p>国・地域、名または姓、必要に応じて性別を選び、公開資料に収録された名前を調べられます。比較先の候補は同じ順位、またはリスト内で近い位置から探します。結果のカードには現地表記を示し、詳細画面から読み方の目安や資料へのリンクを確認できます。</p>
        <p>利用者が調べた名前はブラウザー内で処理され、保存画像もボタンを押したときに端末上で作られます。詳しい扱いは<Link href="/privacy">プライバシーポリシー</Link>に記載しています。</p>
      </section>

      <section>
        <h2>資料をどう扱うか</h2>
        <p>国ごとに公開される名前の資料は、対象年、地域、登録方法、公開できる件数の下限が異なります。NAMAEは資料の違いを消して「世界共通の人気ランキング」として見せることはしません。順位の根拠を区別し、収録できない名前はそのまま「データなし」と示します。</p>
        <p>出典と利用条件は<Link href="/sources">データ出典・ライセンス</Link>にまとめています。結果の解釈には<Link href="/guide">診断結果の読み方</Link>を用意しました。サイトの表示やデータに誤りがあるときは訂正します。</p>
      </section>

      <section>
        <h2>運営・連絡先</h2>
        <p>このサイトの運営窓口は NAMAE です。表示の不具合、名前や出典の誤り、取材・利用については <a href="mailto:eido217420@gmail.com">eido217420@gmail.com</a> へご連絡ください。データの訂正では、国・地域、名か姓か、表示された表記と確認できる出典をお知らせください。ご自身の名前など、不要な個人情報は送らないでください。</p>
        <p>公開されてもよい技術的な問題は <a href="https://github.com/eido0916/NAMAE/issues/new" target="_blank" rel="noopener noreferrer">GitHub の課題報告</a>でも受け付けています。サイトのコードと更新履歴は <a href="https://github.com/eido0916/NAMAE" target="_blank" rel="noopener noreferrer">GitHub リポジトリ</a>で確認できます。</p>
      </section>

      <section><h2>更新履歴</h2><p>2026年12月16日　日本の名の診断に全国調査の複数年平均を導入。比較可能な件数がある資料では同順位を考慮した集計を追加しました。</p><p>2026年12月16日　各記事に比較データと検算方法を追加。図鑑・記事・FAQを日英で切り替えられるようにしました。</p><p>2026年12月15日　<Link href="/atlas">10か国の名前図鑑</Link>と<Link href="/stories">比較記事10本</Link>を公開。診断画面に入力元の出典と統合順位の説明を追加しました。</p></section><section lang="en">
        <h2>About this project</h2>
        <p>NAMAE is an interactive guide to names recorded in different countries and regions. It compares positions in available lists and links to the underlying sources. A matching rank is not a translation, an equal population share, or proof that a name is common everywhere.</p>
        <p>For the method and limits, see the <Link href="/guide">result guide</Link> and <Link href="/sources">data sources</Link>. For corrections or site questions, email <a href="mailto:eido217420@gmail.com">eido217420@gmail.com</a>. Please do not send personal information that is unnecessary for the request.</p>
      </section>
    </main>
  );
}
