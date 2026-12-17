"use client";
import { DisplayAd } from "./display-ad";
import Link from "next/link";
import { CountryFlag as Flag } from "./country-flag";
import { formatListPosition } from "@/lib/app-ranking-copy";
import { CountryPicker } from "./country-picker";
import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
  type CSSProperties,
} from "react";
import {
  diagnose,
  getCountryConfig,
  getDefaultDestinations,
  getInputExamples,
  getNameRecord,
  getInputNameCandidates,
  getSurnameRecord,
  hasReferenceName,
  resolveJapaneseAppGivenNameReading,
} from "@/lib/engine";
import { loadAppInputName, loadDiagnosisData, loadInputData, loadInputReferenceName } from "@/lib/data-loader";
import { isIos, saveResult, shareResult } from "@/lib/share";
import { formatName } from "@/lib/name-presentation";
import type { Diagnosis, DiagnosisInput, Gender, NameType, RankingScope } from "@/lib/types";
import { RankEvidence, SurveyComparison } from "./rank-evidence";
import { NameDetailsDialog } from "./name-details";
import { countryNativeNames, formatEquivalentRank, getSaveSheetHint, getUiCopy, localizedCountryName, localizeInputError } from "@/lib/ui-copy";
import { getRankingScopeCopy } from "@/lib/ranking-scope-copy";
import { withBasePath } from "@/lib/base-path";
import { getCountryCardTheme } from "@/lib/country-card-theme";
const ReadingContext = createContext({en:false,toggle:()=>{}});
export function useReading(){return useContext(ReadingContext)}
export function LanguageButton(){
  const {en,toggle}=useReading();
  return <button type="button" className="reading-toggle" onClick={toggle} lang={en?"ja":"en"}>{en?"日本語":"English"}</button>
}
const ResultContext = createContext<{
  result: Diagnosis | null;
  setResult: (value: Diagnosis) => void;
  sourceCountry: string;
  setSourceCountry: (country: string) => void;
}>({ result: null, setResult: () => {}, sourceCountry: "JP", setSourceCountry: () => {} });
const noEvents=()=>()=>{};
function savedLanguage(){
  try{return sessionStorage.getItem("namae-reading")==="en"}catch{return false}
}
export function DiagnosisProvider({ children }: { children: ReactNode }) {
  const [result, setResult] = useState<Diagnosis | null>(null);
  const [sourceCountry, selectCountry] = useState("JP");
  const saved=useSyncExternalStore(noEvents,savedLanguage,()=>false);
  const [choice,setEn]=useState<boolean>();
  const en=choice??saved;
  function remember(next:boolean){
    setEn(next);
    try {sessionStorage.setItem("namae-reading",next?"en":"ja")} catch {}
  }
  const setSourceCountry = useMemo(()=> (code:string)=>{
    selectCountry(code);
    remember(code!=="JP");
  },[]);

  useEffect(() => {
    document.documentElement.lang = getUiCopy(sourceCountry).lang;
  }, [sourceCountry]);
  return (
    <ReadingContext.Provider value={{en,toggle:()=>remember(!en)}}><ResultContext.Provider value={{ result, setResult, sourceCountry, setSourceCountry }}>
      {children}
    </ResultContext.Provider></ReadingContext.Provider>
  );
}
export function CountryStart({code,name}:{code:string;name:string}){
  const {en}=useReading();
  return <div className="guide-actions country-start">{["name","surname"].map(type=><a key={type} href={withBasePath("/"+type+"/?country="+code)}>{en?(type==="name"?"Try given names":"Try surnames")+" · "+name:name+"の"+(type==="name"?"名":"姓")+"を診断する"} ↗</a>)}</div>
}
export function Header() {
  const {en}=useReading();
  return (
    <header lang={en?"en":"ja"}>
      <a className="wordmark" href={withBasePath("/")} aria-label={en?"NAMAE home":"NAMAE ホーム"}>
        NAMAE
      </a>
      <span className="header-note">SAME YOU. ANOTHER WORLD.</span>
      <nav className="header-nav" aria-label={!en ? "主要メニュー" : "Main navigation"}>
        <Link className="header-link" href="/atlas">{!en?"名前図鑑":"Atlas"}</Link>
        <Link className="header-link" href="/stories">{!en?"読み物":"Stories"}</Link>
        <Link className="header-link" href={en?"/guide#english":"/guide"}>{!en ? "結果の見方" : "Guide"}</Link>
        <Link className="header-link" href="/about">{!en?"運営情報":"About"}</Link>
      </nav>
    </header>
  );
}
export function Footer() {
  const {en}=useReading();
  const copy = getUiCopy(en?"US":"JP");
  return (
    <footer lang={en?"en":"ja"}>
      <a className="wordmark small" href={withBasePath("/")}>
        NAMAE
      </a>
      <span>{copy.tagline}</span>
      <span>
        © {new Date().getFullYear()} NAMAE ·{" "}
        <a href={withBasePath("/flags/ATTRIBUTION.txt")}>Flags: Twemoji / CC BY 4.0</a>
      </span>
      <span className="footer-links">
        <Link href="/atlas">{en?"Atlas":"名前図鑑"}</Link><Link href="/stories">{en?"Stories":"読み物"}</Link>
        <Link href="/guide">{!en ? "結果の見方" : "Guide"}</Link>
        <Link href="/about">{copy.about}</Link>
        <Link href="/sources">{copy.sources}</Link>
        <Link href="/privacy">{copy.privacy}</Link>
        <Link href="/legal">{copy.legal}</Link>
        <a href="mailto:eido217420@gmail.com">{!en ? "お問い合わせ" : "Contact"}</a>
      </span>
    </footer>
  );
}
export function Home({
  initialType = "given_name",
}: {
  initialType?: NameType;
}) {
  const { sourceCountry } = useContext(ResultContext);
  const copy = getUiCopy(sourceCountry);
  return (
    <>
      <main className="home">
        <section className="intro">
          <div className="eyebrow">
            <span className="live-dot" /> YOUR PARALLEL NAME
          </div>
          <h1>
            {copy.hero}<br /><span className="accent">{copy.heroAccent}</span>
          </h1>
          <div className="countries">
            {getCountryConfig().slice(0, 6).map((c) => (
              <span key={c.code} title={c.nameJa}>
                <Flag code={c.code} label={c.nameJa} />
              </span>
            ))}
            <span className="country-count">{getCountryConfig().length} COUNTRIES</span>
          </div>
        </section>
        <section className="form-column">
          <div className="form-topline">
            <span>YOUR JOURNEY STARTS HERE</span>
            <span>01 — 02</span>
          </div>
          <NameForm initialType={initialType} />
          <p className="privacy">♧ {copy.privacyNote}</p>
        </section>
      </main>
      <section id="how" className="how">
        <div>
          <span className="eyebrow">HOW IT WORKS</span>
          <h2>
            {copy.howTitle}
          </h2>
        </div>
        <div>
          <span className="step-number">01</span>
          <h3>{copy.step1}</h3>
          <p className="record-meta">
            {copy.step1Body}
          </p>
        </div>
        <div>
          <span className="step-number">02</span>
          <h3>{copy.step2}</h3>
          <p>
            {copy.step2Body}
          </p>
        </div>
        <div>
          <span className="step-number">03</span>
          <h3>{copy.step3}</h3>
          <p>
            {copy.step3Body}
          </p>
        </div>
      </section>
      <DisplayAd placement="home" ja={sourceCountry === "JP"} />
      <section className="home-guide" aria-labelledby="home-guide-title">
        <div>
          <span className="eyebrow">BEHIND THE RESULT</span>
          <h2 id="home-guide-title">{sourceCountry === "JP" ? "順位の意味を知って、名前をもっと楽しむ。" : "Understand the rank behind each name."}</h2>
          <p>{sourceCountry === "JP"
            ? "同じ順位は、同じ人数や同じ意味を表しません。資料の対象年や収録件数を確かめると、結果の見え方が変わります。"
            : "The same rank does not mean the same number of people or the same meaning. Check each source's year and coverage before comparing names."}</p>
          <Link className="home-guide-link" href={sourceCountry==="JP"?"/guide":"/guide#english"}>{sourceCountry === "JP" ? "診断結果の読み方を見る ↗" : "Read the result guide ↗"}</Link>
        </div>
        <div className="home-guide-points">
          <article><strong>01</strong><h3>{sourceCountry === "JP" ? "アプリ内順位" : "App rank"}</h3><p>{sourceCountry === "JP" ? "資料に載った名前を整理したリスト内の位置。国全体の人口順位とは限りません。" : "A position in the available name list, not necessarily a national population rank."}</p></article>
          <article><strong>02</strong><h3>{sourceCountry === "JP" ? "近い位置" : "Similar position"}</h3><p>{sourceCountry === "JP" ? "同順位がないときは、リストの長さに対する位置が近い名前を表示します。" : "When an exact rank is absent, the closest position relative to each list's length is shown."}</p></article>
          <article><strong>03</strong><h3>{sourceCountry === "JP" ? "出典を確認" : "Check the source"}</h3><p>{sourceCountry === "JP" ? "結果の詳細と出典ページで、資料の対象や読み方の扱いを確認できます。" : "Check result details and data sources for coverage and how readings are presented."}</p></article>
        </div>
      </section>
      <p className="data-note">
        {copy.dataNote}
      </p>
    </>
  );
}
function NameForm({ initialType }: { initialType: NameType }) {
  const { sourceCountry, setSourceCountry, setResult } = useContext(ResultContext);
  const rankingScope: RankingScope = "app";
  const copy = getUiCopy(sourceCountry);
  const [type, setType] = useState(initialType);
  useEffect(()=>{
    const country=new URLSearchParams(window.location.search).get("country");
    if(country && getCountryConfig().some(c=>c.code===country)) setSourceCountry(country);
  },[setSourceCountry]);
  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender>("male");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [submittedCandidates, setSubmittedCandidates] = useState<ReturnType<typeof getInputNameCandidates>>([]);
  const [dataError, setDataError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const destinationCountries = getDefaultDestinations(sourceCountry);
  const router = useRouter();
  useEffect(() => {
    let active = true;
    loadInputData(type, sourceCountry, rankingScope)
      .then(() => active && setDataReady(true))
      .catch((error: unknown) => {
        if (active)
          setDataError(
            error instanceof Error
              ? error.message
              : "診断データを読み込めませんでした。",
          );
      });
    return () => {
      active = false;
    };
  }, [type, sourceCountry, rankingScope, loadAttempt]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      setError("");
      await loadInputData(type, sourceCountry, rankingScope);
      const requestedInput: DiagnosisInput = {
        sourceCountry,
        rankingScope,
        name,
        type,
        destinationCountries,
        ...(type === "given_name" ? { gender } : {}),
      };
      const reading = readingOnlyInput ? resolveJapaneseAppGivenNameReading(requestedInput) : undefined;
      if (readingOnlyInput && !reading) {
        setError('名前の読み方をひらがなで入力してください。');
        return;
      }
      const input = reading ? { ...requestedInput, name: reading } : requestedInput;
      if (reading && reading !== name) setName(reading);
      await loadAppInputName(input);
      const candidates = readingOnlyInput ? [] : getInputNameCandidates(input);
      if (candidates.length > 1) {
        setSubmittedCandidates(candidates);
        setError("同じ表記に複数の名前が対応します。現地表記を選んでください。");
        return;
      }
      await loadInputReferenceName(type, input.name, type === "given_name" ? gender : undefined, sourceCountry, rankingScope);
      const givenNameRecord =
        type === "given_name" ? getNameRecord(input) : undefined;
      let surnameRecord: ReturnType<typeof getSurnameRecord>;
      if (
        type === "given_name" &&
        !givenNameRecord && !hasReferenceName(input)
      ) {
        await loadInputData("surname", sourceCountry, rankingScope);
        await loadAppInputName({ ...input, type: "surname", reading: undefined });
        surnameRecord = getSurnameRecord(input.name, sourceCountry, rankingScope);
      }
      const sourceRecord =
        surnameRecord ??
        (type === "surname" ? getSurnameRecord(input.name, sourceCountry, rankingScope) : givenNameRecord);
      await loadDiagnosisData(
        surnameRecord ? "surname" : type,
        destinationCountries,
        sourceRecord?.rank,
        sourceRecord?.gender ?? gender,
        input.name,
        sourceCountry,
        input.rankingScope,
        sourceRecord?.totalEntries,
      );
      const result = surnameRecord
        ? {
            ...diagnose({ name: input.name, type: "surname", sourceCountry, destinationCountries, rankingScope }),
            autoDetectedFrom: "given_name" as const,
          }
        : diagnose(input);
      setResult(result);
      router.push("/result");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "診断できませんでした。もう一度お試しください。",
      );
    } finally {
      setBusy(false);
    }
  }
  const surname = type === "surname";
  const readingOnlyInput = !surname && sourceCountry === "JP" && rankingScope === "app";
  const nameExamples = useMemo(() => {
    if (readingOnlyInput && process.env.NEXT_PUBLIC_NAMAE_RELEASE === "1")
      return gender === "female" ? ["ゆい", "さくら", "ひまり"] : ["はると", "そうた", "ゆうと"];
    if (sourceCountry === "JP" && process.env.NEXT_PUBLIC_NAMAE_RELEASE !== "1")
      return type === "surname" ? ["佐藤", "鈴木", "山田"] : ["じゅん", "れん", "さくら"];
    return dataReady ? getInputExamples(sourceCountry, type, gender === "female" ? "female" : "male", rankingScope) : [];
  }, [sourceCountry, type, gender, dataReady, rankingScope, readingOnlyInput]);
  const spellingCandidates = readingOnlyInput || busy ? [] : submittedCandidates.length || process.env.NEXT_PUBLIC_NAMAE_RELEASE === "1"
    ? submittedCandidates : dataReady ? getInputNameCandidates({sourceCountry, type, gender, name, rankingScope}) : [];
  return (
    <form onSubmit={submit} className="glass form-card" lang={copy.lang}>
      <div className="form-heading">
        <svg className="mini-star" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M16 2v28M2 16h28M6 6l20 20M26 6 6 26" stroke="currentColor" strokeWidth="1.7" />
        </svg>
      </div>
      <h2>{copy.title}</h2>
      {sourceCountry !== "JP" && <p className="muted">{copy.intro}</p>}
      <fieldset className="source-country-field" id="source-country" aria-describedby="source-country-help">
        <legend className="field-label source-country-legend">
          <span className="globe-symbol" aria-hidden="true">🌐</span>
          <span lang="en">Country / Region</span>
        </legend>
        <CountryPicker value={sourceCountry} disabled={busy} onChange={(code) => {
          setSubmittedCandidates([]);
          setSourceCountry(code);
          setError("");
          setDataError("");
          setDataReady(false);
        }} />
        <p id="source-country-help">{copy.countryHelp}</p>
      </fieldset>
      <div className="tabs" aria-label={`${copy.given} / ${copy.surname}`}>
        {(["given_name", "surname"] as const).map((t) => (
          <button
            type="button"
            key={t}
            disabled={busy}
            aria-pressed={type === t}
            className={type === t ? "selected" : ""}
            onClick={() => {
              if (t !== type) {
                setType(t);
                setSubmittedCandidates([]);
                setDataReady(false);
                setDataError("");
              }
              setError("");
            }}
          >
            {t === "given_name" ? copy.given : copy.surname}{" "}
            <span>{type === t ? "↗" : ""}</span>
          </button>
        ))}
      </div>
      <label className="field-label" htmlFor="name">
        {readingOnlyInput ? "名前の読み方" : surname ? copy.surnameLabel : copy.nameLabel}
        {readingOnlyInput && <span>ひらがなで入力</span>}
        {!readingOnlyInput && <span>{sourceCountry === "JP" ? "漢字・ひらがな・カタカナ・英字" : copy.scriptHint}</span>}
      </label>
      <input
        id="name"
        dir="auto"
        name="name"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setSubmittedCandidates([]);
          setError("");
        }}
        placeholder={sourceCountry === "JP" ? (surname ? "例：佐藤" : "例：はると") : nameExamples.length ? `${copy.example}${nameExamples[0]}` : surname ? copy.surnameLabel : copy.nameLabel}
        disabled={busy}
        maxLength={30}
        autoComplete="off"
        required
        aria-describedby={error ? "form-error" : undefined}
      />
      {spellingCandidates.length > 1 && <fieldset className="chinese-surname-options" aria-describedby="chinese-surname-help">
        <legend>{sourceCountry === "CN" ? "请选择姓名的汉字 / Choose the local spelling" : "Choose the local spelling"}</legend>
        <p id="chinese-surname-help">{sourceCountry === "CN" ? "同一拼音可能对应不同的姓名。请选择正确的汉字。" : "This spelling matches several names. Select yours."}</p>
        <div>
          {spellingCandidates.map((record) => <button key={record.name} type="button" disabled={busy}
            onClick={() => { setName(record.name); setSubmittedCandidates([]); setError(""); document.getElementById("name")?.focus(); }}>
            {formatName(record)} {record.rank !== undefined && <small>#{record.rank}</small>}
          </button>)}
        </div>
      </fieldset>}
      {nameExamples.length > 0 && <div className="examples">
        {copy.try}
        {nameExamples.map((n) => (
          <button
            key={n}
            type="button"
            disabled={busy}
            onClick={() => {
              setName(n);
              setSubmittedCandidates([]);
              if (rankingScope === "app") {
                if (n === "ゆい" || n === "さくら" || n === "ひまり") setGender("female");
                else if (!surname && sourceCountry === "JP") setGender("male");
              }
              setError("");
            }}
          >
            {n}
          </button>
        ))}
      </div>}
      {!surname && (
        <fieldset>
          <legend className="field-label">{copy.gender}</legend>
          <div className="gender-options">
            {(["male", "female"] as const).map((g) => (
              <label key={g}>
                <input
                  type="radio"
                  name="gender"
                  value={g}
                  disabled={busy}
                  checked={gender === g}
                  onChange={() => {
                    setGender(g);
                    setSubmittedCandidates([]);
                  }}
                />
                <span>{g === "male" ? copy.male : copy.female}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {(error || dataError) && (
        <div className="form-error-row">
          <p id="form-error" role="alert" className="error">
            {error ? localizeInputError(error, sourceCountry) : copy.dataError}
          </p>
          {dataError && (
            <button
              className="retry-data"
              type="button"
              onClick={() => {
                setDataError("");
                setLoadAttempt((attempt) => attempt + 1);
              }}
            >
              {copy.retry} ↻
            </button>
          )}
        </div>
      )}
      <button
        className="primary"
        type="submit"
        disabled={!dataReady || busy || destinationCountries.length === 0 || spellingCandidates.length > 1}
      >
        {busy || !dataReady
          ? copy.loading
          : surname ? copy.submitSurname : copy.submitName} {dataReady && !busy && <span>↗</span>}
      </button>
      <p className="form-caption">Same rank. Different country.</p>
    </form>
  );
}
export function Results() {
  const countryPickerRef = useRef<HTMLDetailsElement>(null);
  const [detailMatch, setDetailMatch] = useState<Diagnosis["matches"][number] | null>(null);
  const { result, setResult } = useContext(ResultContext);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [countryUpdateBusy, setCountryUpdateBusy] = useState(false);
  const [countryUpdateError, setCountryUpdateError] = useState("");
  const sourceCountry = result?.input.sourceCountry ?? "JP";
  const sourceConfig = getCountryConfig(sourceCountry)[0];
  const copy = getUiCopy(sourceCountry);
  const scopeCopy = getRankingScopeCopy(copy.lang);
  const publicPeople = result?.meta.rankingScope === "public_people";
  const appRanking = result?.meta.rankingScope === "app";
  const readingRank = result?.record?.readingYears;
  const countryName = (code: string) => localizedCountryName(code, sourceCountry);
  const selectedCountries = result
    ? (result.input.destinationCountries?.filter((code) => code !== sourceCountry) ??
      result.matches.map(({ country }) => country.code))
    : [];

  async function updateDestinationCountries(nextCountries: string[]) {
    if (!result || countryUpdateBusy) return;
    if (nextCountries.length < 1) {
      setCountryUpdateError(copy.countryHint);
      return;
    }
    if (nextCountries.length > 8) return;
    setCountryUpdateBusy(true);
    setCountryUpdateError("");
    try {
      await loadDiagnosisData(
        result.input.type,
        nextCountries,
        result.record?.rank,
        result.input.gender,
        result.input.reading ?? result.input.name,
        sourceCountry,
        result.input.rankingScope,
        result.record?.totalEntries,
      );
      const nextResult = diagnose({
        ...result.input,
        destinationCountries: nextCountries,
      });
      setResult(
        result.autoDetectedFrom
          ? { ...nextResult, autoDetectedFrom: result.autoDetectedFrom }
          : nextResult,
      );
    } catch (error) {
      setCountryUpdateError(
        sourceCountry !== "JP" ? copy.dataError : error instanceof Error
          ? error.message
          : "国別データを読み込めませんでした。",
      );
    } finally {
      setCountryUpdateBusy(false);
    }
  }

  if (!result)
    return (
      <main className="empty glass">
        <span className="eyebrow">YOUR NEXT JOURNEY</span>
        <h1>
          世界の名前を
          <br />
          見つけよう。
        </h1>
        <p>結果は再読み込みすると消えます。もう一度診断してください。</p>
        <Link className="primary" href="/">
          診断をはじめる ↗
        </Link>
      </main>
    );
  async function action(kind: "save" | "share") {
    if (!result) return;
    setBusy(true);
    try {
      if (kind === "save") {
        if (isIos()) setStatus(getSaveSheetHint(sourceCountry));
        const method = await saveResult(result);
        setStatus(method === "share-sheet" ? getSaveSheetHint(sourceCountry) : copy.saved);
      } else {
        const message = await shareResult(result);
        setStatus(sourceCountry === "JP" ? message : copy.shared);
      }
    } catch (e) {
      setStatus(
        e instanceof Error && e.name === "AbortError"
          ? copy.shareCancelled
          : copy.actionError,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="results">
      <div className="result-heading">
        <span className="eyebrow">YOUR PARALLEL NAME</span>
        <h1>{copy.resultTitle}</h1>
        <Link className="result-guide-link" href="/guide">{sourceCountry === "JP" ? "順位と読み方の見方 ↗" : "How to read this result ↗"}</Link>
      </div>
      {readingRank && result.record && <aside className="rank-context">
        「{result.record.name}」は全国の赤ちゃんを対象にしたベビーカレンダーの調査の読み別順位を平均すると、約{result.record.rank}位です。
        <small>対象年　{readingRank.join("・")}年（{readingRank.length}年分）　全国の全出生届を集計した順位ではありません。</small>
        <small><a style={{textDecoration:"underline"}} href={result.record.usageEvidence?.url} target="_blank" rel="noopener noreferrer">ベビーカレンダーの調査 ↗</a>　比較先は各国のアプリ内順位です。</small>
        <SurveyComparison record={result.record} ja/>
      </aside>}
      {appRanking && !readingRank && result.record && <aside className="rank-context">
        {sourceCountry==="JP" ? <>{result.record.totalEntries.toLocaleString("ja-JP")}件の表記の中での位置です。{result.input.type==="given_name"?"収録した全国調査で複数年の読み別順位を確認できないため、アプリ内の表記順位を使っています。":""}{result.record.isEstimated?"複数の資料を整理して割り当てた統合順位です。":""}全国の人口や出生数の順位とは異なります。</> : "Position in the app list, which may combine multiple sources."}
        <RankEvidence record={result.record} ja={sourceCountry==="JP"}/>
      </aside>}
      {publicPeople && <p className="mode-notice public-people-notice" role="status">{scopeCopy.hint}</p>}
      {!result.record && (
        <p className="mode-notice" role="status">
          {copy.noData}
        </p>
      )}
      {result.autoDetectedFrom && (
        <p className="mode-notice" role="status">
          {result.input.name} — {copy.surnameNotice}
        </p>
      )}
      <section className={`glass original${appRanking ? " app-ranking-summary" : ""}`}>
        <div>
          <span className="eyebrow">
            YOUR {result.input.type === "surname" ? "SURNAME" : "NAME"} · {sourceConfig.nameEn.toUpperCase()}{" "}
            <Flag code={sourceCountry} label={sourceConfig.nameJa} />
          </span>
          <h2 dir="auto">{result.record ? formatName(result.record) : result.input.name}</h2>
          {publicPeople && <p className="observed-rank-label">{scopeCopy.rank}</p>}
        </div>
        <div className={`rank${appRanking ? " app-ranking-value" : ""}`}>
          <span>
            {readingRank ? "全国調査の平均順位（参考）" : publicPeople ? scopeCopy.rank : sourceCountry === "JP" ? `${sourceConfig.nameJa}のアプリ内順位` : `${countryName(sourceCountry)} · ${copy.rank}`}{" "}
            <small hidden={result.meta.rankingScope === "app"}>
              {publicPeople ? "" : sourceCountry !== "JP" ? (result.meta.isSample ? copy.sample : "") : result.meta.isSample
                ? "サンプル"
                : result.record?.rankingBasis === "overall"
                  ? result.record.isEstimated
                    ? "総合推定順位"
                    : "読み方順位"
                : result.record?.rankingBasis === "spelling"
                  ? "漢字表記順位"
                  : result.record?.rankingBasis === "reading"
                    ? "読み方順位"
                    : "調査内順位"}
            </small>
          </span>
          <strong>
            {result.record
              ? `${result.record.observation && result.record.observation.tiedNames > 1 ? "= " : ""}#${result.record.rank}`
              : result.recognition === "dictionary" && result.meta.rankingScope !== "app"
                ? copy.unknown
                : sourceCountry === "JP" ? "データ未収録" : copy.noData}
          </strong>
        </div>
        <div className={`rarity${appRanking ? " app-ranking-value" : ""}`}>
          {!appRanking && <span>
            {publicPeople ? scopeCopy.observed : <>Rarity Score <small>{copy.estimated}</small></>}
          </span>}
          <b>
            {publicPeople ? result.record?.count?.toLocaleString(copy.lang) ?? "—" : result.record ? (appRanking ? formatListPosition(result.record.rank, result.record.totalEntries, copy.lang) : result.score) : "—"}
            <small>{publicPeople ? result.record?.observation ? ` / ${result.record.observation.totalPeople.toLocaleString(copy.lang)}` : "" : result.record ? (appRanking ? "" : " / 100") : sourceCountry === "JP" ? " 算出不可" : " —"}</small>
          </b>
          <div className="meter">
            <span style={{ width: `${publicPeople && result.record?.observation ? 100 * (result.record.count ?? 0) / result.record.observation.totalPeople : result.record ? result.score : 0}%` }} />
          </div>
          <small>{publicPeople ? scopeCopy.people : appRanking ? "" : copy.rarityScale}</small>
        </div>
      </section>
      <div className="result-subtitle">
        <h2>
          {publicPeople ? scopeCopy.observed : sourceCountry === "JP" ? (result.input.type === "surname" ? "もし海外の苗字だったら…" : "もし海外で生まれていたら…") : copy.step2}
        </h2>
        <span>{publicPeople ? "PUBLIC PEOPLE · AROUND THE WORLD" : "IF YOU WERE BORN IN…"}</span>
      </div>
      <details className="result-country-picker" ref={countryPickerRef} id="result-country-picker">
        <summary>
          <span>
            {copy.countries} <small>{selectedCountries.length}/8</small>
          </span>
          <span className="result-country-summary">
            {selectedCountries
              .map((code) => countryName(code))
              .filter(Boolean)
              .join("・")}{" "}
            <b>{copy.changeCountries} ＋</b>
          </span>
        </summary>
        <div className="result-country-options" aria-busy={countryUpdateBusy}>
          {getCountryConfig()
            .filter((country) => {
              if (country.code === sourceCountry) return false;
              return result.input.type === "surname"
                ? country.supportsSurname
                : country.supportsGivenName;
            })
            .map((country) => {
              const checked = selectedCountries.includes(country.code);
              const disabled =
                !checked && (selectedCountries.length >= 8 || countryUpdateBusy);
              return (
                <label key={country.code}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => {
                      const nextCountries = checked
                        ? selectedCountries.filter((code) => code !== country.code)
                        : [...selectedCountries, country.code];
                      void updateDestinationCountries(nextCountries);
                    }}
                  />
                  <span>
                    <Flag code={country.code} label={countryName(country.code)} />
                    {countryName(country.code)}
                  </span>
                </label>
              );
            })}
        </div>
        <p className="result-country-hint">
          {countryUpdateBusy
            ? copy.loading
            : copy.countryHint}
        </p>
        {countryUpdateError && (
          <p className="error" role="alert">
            {countryUpdateError}
          </p>
        )}
      </details>
      <div className="match-grid">
        {result.record && result.matches.length >= 5 && <DisplayAd placement="inline" ja={sourceCountry === "JP"} />}
        {result.matches.map(({ country, record, meta, equivalentRank }, i) => {
          const evidence = record.rank === undefined ? record.evidenceRank : undefined;
          const cardTheme = getCountryCardTheme(country.code);
          const cardStyle = {
            animationDelay: `${i * 65}ms`,
            ...(cardTheme && {
              '--card-art': `url("${cardTheme.art}")`,
              ...(cardTheme.plate ? { '--card-plate': `url("${cardTheme.plate}")` } : {}),
            }),
          } as CSSProperties;
          return (
          <article
            className={`glass match-card match-card-interactive${cardTheme ? " country-card-themed" : ""}${cardTheme?.plate ? " country-card-photo" : ""}`}
            key={country.code}
            style={cardStyle}
          >
            <div className="match-top">
              <span className="flag">
                <Flag code={country.code} label={country.nameJa} />
              </span>
              <span>
                {country.nameEn}
                <small>{copy.lang === "en" ? countryNativeNames[country.code] ?? country.code : countryName(country.code)}</small>
              </span>
              <span className="match-index">0{i + 1}</span>
            </div>
            <h3 dir="auto">{formatName(record)}</h3>
            {meta.rankingScope === "public_people" && <p className="observed-rank-label">{scopeCopy.rank}</p>}
            <div className="match-bottom">
              <span>
                {record.rank === undefined ? evidence ? <>{copy.rank} <b>{evidence.tiedNames > 1 ? "= " : ""}#{evidence.rank}</b></> : copy.noData : <>{record.readingYears ? "Japan · survey mean" : meta.isOfficial ? copy.localRank : appRanking && record.isEstimated && sourceCountry==="JP" ? "統合順位" : copy.rank} <b>{record.observation && record.observation.tiedNames > 1 ? "= " : ""}#{record.rank}</b></>}
              </span>
              {result.record && !evidence && <span>
                {equivalentRank !== undefined
                  ? <>{formatEquivalentRank(equivalentRank, copy.lang)}<small>{copy.lang === "ja" ? "リスト内で近い位置" : "Similar list position"}</small></>
                  : record.rank === undefined
                  ? copy.reference
                  : result.record
                  ? record.rank === result.record.rank
                    ? readingRank ? "読み方順位と同じ位置" : publicPeople ? `#${result.record.rank} = #${record.rank}` : sourceCountry === "JP" ? `${sourceConfig.nameJa}と同じ順位` : copy.sameRank
                    : `#${result.record.rank} → #${record.rank}`
                  : copy.reference}
              </span>}
            </div>
            <span className="match-detail-hint">{copy.details} ↗</span>
            <button type="button" className="match-detail-trigger" aria-haspopup="dialog" aria-label={`${countryName(country.code)} · ${record.name} · ${copy.details}`} onClick={() => setDetailMatch({ country, record, meta })} />
          </article>
          );
        })}
        {detailMatch && <NameDetailsDialog key={`${sourceCountry}/${detailMatch.country.code}/${detailMatch.record.type}/${detailMatch.record.name}`} country={detailMatch.country} sourceCountry={sourceCountry} name={detailMatch.record.name} type={detailMatch.record.type} record={detailMatch.record} aliases={detailMatch.record.aliases} close={() => setDetailMatch(null)} />}
        {result.unavailableCountries?.map(({ country, reason }, i) => {
          const cardTheme = getCountryCardTheme(country.code);
          const cardStyle = cardTheme ? {
            animationDelay: `${(result.matches.length + i) * 65}ms`,
            '--card-art': `url("${cardTheme.art}")`,
            ...(cardTheme.plate ? { '--card-plate': `url("${cardTheme.plate}")` } : {}),
          } as CSSProperties : undefined;
          return (
          <article className={`glass match-card${cardTheme ? " country-card-themed country-card-unavailable" : ""}${cardTheme?.plate ? " country-card-photo" : ""}`} key={country.code} style={cardStyle}>
            <div className="match-top">
              <Flag code={country.code} label={country.nameJa} />
              <span>{country.nameEn}<small>{countryName(country.code)}</small></span>
            </div>
            <h3>{copy.noData}</h3>
            <p className="match-source">{sourceCountry === "JP" ? reason : copy.noData}</p>
          </article>
          );
        })}
        {selectedCountries.length < 8 && (
          <button
            type="button"
            className="glass match-card add-country-card"
            aria-controls="result-country-picker"
            disabled={countryUpdateBusy}
            onClick={() => {
              const picker = countryPickerRef.current;
              if (!picker) return;
              picker.open = true;
              picker.querySelector("summary")?.focus({ preventScroll: true });
              picker.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <span className="add-country-icon" aria-hidden="true">＋</span>
            <strong>{copy.addCountry}</strong>
            <span className="add-country-count">{selectedCountries.length} / 8</span>
          </button>
        )}
      </div>
      <div className="result-actions">
        <button
          className="primary"
          disabled={busy}
          onClick={() => action("save")}
        >
          ↓ {copy.save}
        </button>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => action("share")}
        >
          ↗ {copy.share}
        </button>
        <Link className="again" href="/">
          {copy.again} ↻
        </Link>
      </div>
      <p className="status" role="status">
        {status || copy.saveHint}
      </p>
      {result.record && result.matches.length >= 2 && (result.matches.length < 5 || result.matches.length >= 8) && (
        <DisplayAd placement="footer" ja={sourceCountry === "JP"} />
      )}
    </main>
  );
}
