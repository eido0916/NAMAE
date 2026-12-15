import supplement from "./reading-supplement.json";
import averages from "./reading-averages.json";
import type { DiagnosisInput, NameRecord } from "./types";

type Average = { rank: number; total: number; years: number[] };
const byReading: Record<string, Average> = { ...averages, ...supplement.added };
const meiji: Record<string, number> = supplement.meiji;

function recordFor(gender: "male" | "female", reading: string, row: Average): NameRecord {
  return {
    country: "JP", type: "given_name", name: reading, gender,
    meijiMean: meiji[gender[0] + reading],
    rank: row.rank, totalEntries: row.total, readingYears: row.years,
    rankingBasis: "reading", isEstimated: true, applicationRank: true,
    usageEvidence: {
      kind: "country_frequency",
      source: "ベビーカレンダー「よみ」年別順位からNAMAEが算出",
      url: "https://baby-calendar.jp/nazuke/",
    },
  };
}

export function nationalReading(input: DiagnosisInput, reading: string): NameRecord | undefined {
  if ((input.sourceCountry ?? "JP") !== "JP" || input.type !== "given_name" ||
      input.rankingScope !== "app" || (input.gender !== "male" && input.gender !== "female")) return;
  const row = byReading[input.gender[0] + reading];
  return row && recordFor(input.gender, reading, row);
}

// Only replace a spelling match when there is one unambiguous contemporary reading.
export function japaneseMatch(input: DiagnosisInput, rank: number) {
  if (input.rankingScope !== "app" || input.type !== "given_name" ||
      (input.gender !== "male" && input.gender !== "female")) return;
  const prefix = input.gender[0];
  const matches = Object.entries(byReading).filter(([key,row]) =>
    key[0] === prefix && row.rank === rank && row.years.at(-1) === 2025);
  if (matches.length === 1) return recordFor(input.gender, matches[0][0].slice(1), matches[0][1]);
}
