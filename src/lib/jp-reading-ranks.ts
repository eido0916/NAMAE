import type { DiagnosisInput, NameRecord } from "./types";

// 船橋市 令和7年度「男子読みベスト10」「女子読みベスト10」p.1、同順位はp.4で照合。
// 漢字別の表は少人数の表記を省略するので、表記の人数から読み順位を再計算しない。
const url = "https://www.city.funabashi.lg.jp/shisei/kouhou/004/01/p147132_d/fil/osirase7.pdf";
const survey = {
  male: {
    total: 635,
    groups: [
      [1, 46, ["はると"]], [2, 25, ["みなと"]], [3, 24, ["そうま"]], [4, 23, ["りく"]],
      [5, 22, ["あおい", "そうた", "はるき", "ひなた"]], [9, 20, ["いつき", "かなと", "るい"]],
    ],
  },
  female: {
    total: 586,
    groups: [
      [1, 27, ["みお"]], [2, 26, ["えま", "つむぎ", "ひな"]], [5, 23, ["すい"]],
      [6, 22, ["ひまり", "ふうか"]], [8, 21, ["さな"]], [9, 20, ["あかり", "こはる", "ゆい"]],
    ],
  },
} as const;

export function publishedReading(input: DiagnosisInput, reading: string): NameRecord | undefined {
  if ((input.sourceCountry ?? "JP") !== "JP" || input.type !== "given_name" ||
      input.rankingScope !== "app" || (input.gender !== "male" && input.gender !== "female")) return;
  const { total, groups } = survey[input.gender];
  for (const [rank, count, names] of groups) {
    if (!names.some(name => name === reading)) continue;
    return {
      country: "JP", type: "given_name", name: reading, gender: input.gender,
      rank, count, totalEntries: total, year: 2025, rankingBasis: "reading", isEstimated: false,
      usageEvidence: { kind: "published", source: "船橋市・2025年度 出生児の名前（読み別）", url },
    };
  }
}
