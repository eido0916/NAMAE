import transliterate from '@sindresorhus/transliterate';

// A display aid for names written in non-Latin scripts. It is not an English
// pronunciation or evidence that two differently written names are identical.
const kana: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', ゐ: 'i', ゑ: 'e', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ゔ: 'vu',
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo',
  しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo',
  みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo',
  ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo',
  ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo',
  てぃ: 'ti', でぃ: 'di', どぅ: 'du',
  うぃ: 'wi', うぇ: 'we', うぉ: 'wo',
  ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo',
};

export function romanizeKana(value: string): string | undefined {
  const text = [...value.normalize('NFKC')].map((character) => {
    const code = character.codePointAt(0)!;
    return code >= 0x30a1 && code <= 0x30f6 ? String.fromCodePoint(code - 0x60) : character;
  }).join('').trim();
  if (!text || !/^[\p{Script=Hiragana}ー・\s-]+$/u.test(text)) return;
  const characters = [...text];
  let result = '';
  let doubleNext = false;
  for (let index = 0; index < characters.length; index++) {
    const character = characters[index];
    if (/^[\s・-]$/u.test(character)) { result += ' '; doubleNext = false; continue; }
    if (character === 'っ') { doubleNext = true; continue; }
    if (character === 'ー') {
      const vowel = result.match(/[aeiou]$/)?.[0];
      if (!vowel) return;
      result += vowel;
      continue;
    }
    const pair = character + (characters[index + 1] ?? '');
    const syllable = kana[pair] ?? kana[character];
    if (!syllable) return;
    if (kana[pair]) index++;
    result += doubleNext ? (syllable.startsWith('ch') ? 't' : syllable[0]) + syllable : syllable;
    doubleNext = false;
  }
  if (doubleNext) return;
  return result.replace(/\s+/g, ' ').trim().replace(/(^|\s)([a-z])/g, (_, space: string, letter: string) => space + letter.toUpperCase());
}

const latin = /^[\p{Script=Latin}\p{M} .’'\-]+$/u;

function romanizeHangul(value: string): string | undefined {
  value = value.normalize('NFC');
  if (!/^[가-힣\s-]+$/u.test(value)) return;
  const first = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  const middle = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  const last = ['', 'k', 'k', 'ks', 'n', 'nj', 'nh', 't', 'l', 'lk', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'p', 'ps', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  const result = [...value].map((character) => {
    if (/^[\s-]$/u.test(character)) return ' ';
    const syllable = character.codePointAt(0)! - 0xac00;
    return first[Math.floor(syllable / 588)] + middle[Math.floor((syllable % 588) / 28)] + last[syllable % 28];
  }).join('').replace(/\s+/g, ' ').trim();
  return result.replace(/(^|\s)([a-z])/g, (_, space: string, letter: string) => space + letter.toUpperCase());
}

export function latinReading(country: string, name: string, aliases: string[] = [], reading?: string, hint?: string): string | undefined {
  if (latin.test(name)) return; // The displayed name already uses Latin letters.
  const sourcedAlias = aliases.find((alias) => alias.length <= 80 && latin.test(alias) && /\p{Script=Latin}/u.test(alias));
  if (sourcedAlias) return sourcedAlias;
  if (country === 'JP') return romanizeKana(name) ?? (reading ? romanizeKana(reading) : undefined);
  if (/^[가-힣\s-]+$/u.test(name)) return romanizeHangul(name);
  if (/^[\p{Script=Cyrillic}\p{Script=Greek}\p{M}\s-]+$/u.test(name)) {
    const result = transliterate(name).trim();
    if (result && latin.test(result)) return result;
  }
  return (reading ? romanizeKana(reading) : undefined) ?? (hint ? romanizeKana(hint) : undefined);
}
