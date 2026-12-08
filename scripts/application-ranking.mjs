import { nativeNameKey } from '../src/lib/native-name-policy.mjs';
import { isRankingPlaceholder, isUsableRankingAlias, isUsableRankingName } from '../src/lib/ranking-name-quality.mjs';
import { isTranslatedForeignChineseName } from '../src/lib/chinese-translated-names.mjs';

export function primaryUsageEvidence(row, meta) {
  if (meta.isSample || meta.source.includes('Popular Names by Country')) return;
  if (meta.country === 'JP' && meta.type === 'given_name') {
    if (row.rankingBasis === 'overall' && !row.isEstimated && row.year > 0) return 'published';
    return;
  }
  if (meta.source.includes('Onomaverse') && !meta.isOfficial)
    return row.count > 0 ? 'country_frequency' : undefined;
  if (meta.isOfficial || meta.source === 'Beliebte Vornamen Top 500') {
    if (!row.isEstimated) return 'published';
  }
  if (row.count > 0) return 'country_frequency';
}

export function buildApplicationRanking(primary, observed, supplements = [], rejected = [], surnameOnly = new Set()) {
  const meta = primary?.meta ?? observed.meta;
  const records = [];
  for (const gender of meta.type === 'surname' ? [undefined] : ['male', 'female']) {
    const all = new Map();
    const add = (row, evidence, source, published = false) => {
      if (meta.type === 'given_name' && row.gender !== gender) return;
      const name = row.name;
      const nameKey = nativeNameKey(name);
      if (meta.type === 'given_name' &&
        (surnameOnly.has(nameKey) || surnameOnly.has(`${gender}|${nameKey}`)) &&
        ((evidence === 'public_people' && row.count === 1) ||
          (evidence === 'country_association' && /Wikidata/i.test(source.source)))) {
        rejected.push({ name, ...(gender ? { gender } : {}), source: source.source, reason: 'surname_only' });
        return;
      }
      if (meta.country === 'CN' && ['public_people', 'country_association', 'name_corpus'].includes(evidence) &&
        isTranslatedForeignChineseName(name, meta.type)) {
        rejected.push({ name, ...(gender ? { gender } : {}), source: source.source, reason: 'translated_foreign_name' });
        return;
      }
      if (!isUsableRankingName(meta.country, name, meta.type)) {
        rejected.push({ name, ...(gender ? { gender } : {}), source: source.source,
          reason: isRankingPlaceholder(name, meta.country, meta.type) ? 'placeholder' : 'invalid_display_name' });
        return;
      }
      const key = nativeNameKey(name);
      const aliases = (row.aliases ?? []).filter(alias => alias !== name && isUsableRankingAlias(meta.country, alias, meta.type));
      if (all.has(key)) {
        const existing = all.get(key);
        if (aliases.length) existing.aliases = [...new Set([...(existing.aliases ?? []), ...aliases])];
        return;
      }
      const { observation: _observation, aliases: _aliases, ...record } = row;
      void _observation;
      void _aliases;
      all.set(key, { ...record, country: meta.country, type: meta.type, name, ...(aliases.length ? { aliases } : {}), published,
        usageEvidence: { kind: evidence, source: source.source, ...(source.sourceUrl ? { url: source.sourceUrl } : {}) } });
    };
    const original = (primary?.records ?? []).filter(row => meta.type === 'surname' || row.gender === gender);
    const eligible = original.flatMap(row => {
      const evidence = primaryUsageEvidence(row, primary.meta);
      return evidence ? [{ row, evidence }] : [];
    });
    const latestYear = eligible.reduce((latest, { row }) => Math.max(latest, row.year ?? 0), 0);
    const scopedEligible = meta.country === 'CN' && meta.type === 'given_name'
      ? eligible.filter(({ row }) => row.year === latestYear)
      : eligible;
    const preferred = scopedEligible.filter(({ row }) => meta.type === 'surname' || meta.country === 'JP' || (row.year ?? 0) === latestYear)
      .sort((a, b) => a.row.rank - b.row.rank);
    // Published Chinese ranks stay at their documented positions. Supplemental
    // observations fill the app list, with translated labels rejected per row.
    const publishedSupplements = supplements.filter(dataset => dataset.kind === 'published');
    const prioritizeSupplement = publishedSupplements.length > 0 && !scopedEligible.some(({ evidence }) => evidence === 'published');
    const addPublishedSupplements = () => {
      for (const dataset of publishedSupplements)
        for (const row of dataset.records) add(row, dataset.kind, dataset.meta, prioritizeSupplement);
    };
    if (prioritizeSupplement) addPublishedSupplements();
    const primarySource = meta.country === 'JP'
      ? meta.type === 'surname'
        ? { source: 'Japanese Personal Name Dataset — surname frequencies', sourceUrl: 'https://github.com/shuheilocale/japanese-personal-name-dataset' }
        : { source: 'ベビーカレンダー・明治安田 名前調査', sourceUrl: '/sources/' }
      : primary?.meta;
    for (const { row, evidence } of preferred) add(row, evidence, primarySource, !prioritizeSupplement);
    for (const { row, evidence } of scopedEligible) add(row, evidence, primarySource);
    if (!prioritizeSupplement) addPublishedSupplements();
    {
      const observedSource = observed && { source: observed.meta.source, sourceUrl: 'https://www.wikidata.org/wiki/Wikidata:Data_access' };
      for (const row of observed?.records ?? [])
        if (row.observation && row.count > 0)
          add(row, 'public_people', observedSource);
      for (const kind of ['country_association', 'name_corpus'])
        for (const dataset of supplements.filter(dataset => dataset.kind === kind))
          for (const row of dataset.records) add(row, kind, dataset.meta);
    }
    const frequencies = supplements.filter(dataset => dataset.kind === 'country_frequency' &&
      (meta.country !== 'CN' || (meta.type === 'given_name' &&
        dataset.meta.source === 'Chinese Gender — aggregate counts in shareholder records through 2018')));
    if (frequencies.length) {
      const linkedSpellings = new Set([...all.values()].flatMap(row => (row.aliases ?? []).map(nativeNameKey)));
      for (const dataset of frequencies)
        for (const row of dataset.records)
          if (!linkedSpellings.has(nativeNameKey(row.name))) add(row, dataset.kind, dataset.meta);
    }
    const values = [...all.values()];
    const slots = new Map();
    const waiting = [];
    for (const row of values) {
      if (row.published && Number.isSafeInteger(row.rank) && row.rank > 0 && row.rank <= values.length && !slots.has(row.rank)) slots.set(row.rank, row);
      else waiting.push(row);
    }
    let next = 0;
    for (let rank = 1; rank <= values.length; rank++) {
      const kept = slots.has(rank);
      const row = slots.get(rank) ?? waiting[next++];
      const { published: _published, ...record } = row;
      void _published;
      records.push({ ...record, rank, totalEntries: values.length, isEstimated: !kept || !!row.isEstimated, applicationRank: true });
    }
  }
  // Common Korean surnames also accept their established Hanja spellings.
  if (meta.country === 'KR' && meta.type === 'surname') for (const [name, aliases] of [['김', ['金', 'Kim']], ['이', ['李', 'Lee', 'Yi']], ['박', ['朴', 'Park', 'Bak']]]) {
    const record = records.find(row => row.name === name);
    if (record) record.aliases = [...new Set([...(record.aliases ?? []), ...aliases])];
  }
  return { meta: { country: meta.country, type: meta.type, source: 'NAMAE', dataYear: meta.dataYear,
    rankingScope: 'app', isOfficial: false, isSample: false,
    notes: meta.country === 'CN'
      ? meta.type === 'surname'
        ? '中国公安部の2020年全国姓名報告の上位100姓を先頭に、実際の使用記録を補足したアプリ内順位です。掲載外の順位は全国人口の順位ではありません。出典とクレジット: /sources.'
        : '中国公安部の2021年新生児名上位10件を先頭に、株主名簿と実際の使用記録を補足したアプリ内順位です。全国人口・出生の順位ではありません。出典とクレジット: /sources.'
      : meta.country === 'VN' && meta.type === 'surname'
        ? '2006年の大学入試受験者883,835人の標本における姓の順位です。全国人口の順位ではありません。出典とクレジット: /sources.'
      : meta.country === 'AR'
        ? meta.type === 'surname'
          ? '2021年のアルゼンチン居住者の州別姓人数を合算した推定順位です。州内の少数件は公表されず、国籍別ではありません。出典とクレジット: /sources.'
          : '2024年の全国出生登録上位20名を男女別の公表順位として表示し、過去の上位名は補足します。全年齢人口の順位ではありません。出典とクレジット: /sources.'
      : meta.country === 'MX' && meta.type === 'given_name'
        ? 'メキシコ市の2000～2022年登録名の構成要素を集計した推定順位です。全国の順位ではなく、複数の名を持つ人は各構成要素に数えられます。出典とクレジット: /sources.'
      : meta.country === 'ID' && meta.type === 'given_name'
        ? '2024年の新生児に登録されたフルネームの公表上位名と、使用記録による推定順位です。全年齢人口の順位ではありません。出典とクレジット: /sources.'
      : meta.country === 'ZA'
        ? '2024年の出生登録における名前・姓の公表上位10件と、使用記録による推定順位です。全年齢人口の順位ではありません。出典とクレジット: /sources.'
      : meta.country === 'PK' && meta.type === 'given_name'
        ? '1990年代後半のパンジャーブ州の調査標本による推定順位です。パキスタン全国・現在の順位ではありません。出典とクレジット: /sources.'
      : meta.country === 'VN' && meta.type === 'given_name'
        ? '主にホーチミン市周辺の約24万人の標本における推定順位です。ベトナム全国の順位ではありません。出典とクレジット: /sources.'
      : meta.country === 'BD' && meta.type === 'given_name'
        ? '2020～2023年の名前を扱う研究資料に基づく推定順位です。元の行政記録は独立に確認できておらず、バングラデシュ全国・全年齢人口の順位ではありません。出典とクレジット: /sources.'
      : '国・地域別の統計と使用記録に基づくアプリ内順位です。公表順位のほか、資料を統合した順位を含みます。出典とクレジット: /sources.' }, records };
}
