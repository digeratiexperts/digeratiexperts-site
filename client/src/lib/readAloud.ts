export interface VoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
  voiceURI?: string;
}

export interface WordSpan {
  index: number;
  charStart: number;
  charEnd: number;
  sentenceIndex: number;
  word: string;
}

const WORD_CHAR_RE = /[A-Za-z0-9\u00C0-\u024F]/;

const NOVELTY_OR_ROBOTIC_RE =
  /\b(espeak|compact|festival|mbrola|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|fred|good news|grandma|grandpa|hysterical|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i;

const TOP_NATURAL_RE =
  /(microsoft\s+(aria|jenny|guy|andrew|ava|brian|emma|steffan|sonia|ryan|libby).*(online|natural|neural))|(google\s+us\s+english)|(apple.*(samantha|ava|allison|daniel|zoe|nicky|serena|moira).*(enhanced|premium))|((samantha|ava|allison|daniel|zoe|nicky)\s*\((enhanced|premium)\))|\b(natural|neural)\b/i;

const GOOD_STANDARD_RE =
  /\b(aria|jenny|guy|andrew|ava|emma|brian|samantha|allison|daniel|karen|moira|tessa|serena|google us english|google uk english|enhanced|premium)\b/i;

export function scoreVoice(v: VoiceLike): number {
  const name = v.name || "";
  const lang = (v.lang || "").toLowerCase();
  let score = 0;
  if (lang === "en-us" || lang.startsWith("en-us")) score += 40;
  else if (lang.startsWith("en")) score += 28;
  else score -= 60;
  if (TOP_NATURAL_RE.test(name)) score += 50;
  else if (GOOD_STANDARD_RE.test(name)) score += 24;
  if (NOVELTY_OR_ROBOTIC_RE.test(name)) score -= 80;
  if (/online/i.test(name) && lang.startsWith("en")) score += 10;
  if (v.default && lang.startsWith("en")) score += 4;
  return score;
}

export function rankVoices<T extends VoiceLike>(voices: readonly T[]): T[] {
  const seen = new Set<string>();
  const english = voices.filter((v) => (v.lang || "").toLowerCase().startsWith("en"));
  const pool = english.length > 0 ? english : [...voices];
  return [...pool]
    .sort((a, b) => {
      const diff = scoreVoice(b) - scoreVoice(a);
      if (diff !== 0) return diff;
      return (a.name || "").localeCompare(b.name || "");
    })
    .filter((v) => {
      const key = v.name + "|" + v.lang;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function pickBestVoice<T extends VoiceLike>(voices: readonly T[]): T | null {
  return rankVoices(voices)[0] ?? null;
}

export function computeWordSpans(text: string): WordSpan[] {
  const spans: WordSpan[] = [];
  let pos = 0;
  let index = 0;
  let sentenceIndex = 0;
  for (const token of text.split(/(\s+)/)) {
    if (token && !/^\s+$/.test(token) && WORD_CHAR_RE.test(token)) {
      spans.push({ index, charStart: pos, charEnd: pos + token.length, sentenceIndex, word: token });
      index++;
      if (/[.!?]["'\u201D\u2019)\]]*$/.test(token)) sentenceIndex++;
    }
    pos += token.length;
  }
  return spans;
}

export function findWordIndexAtChar(spans: readonly WordSpan[], charIndex: number): number {
  if (spans.length === 0) return -1;
  let lo = 0;
  let hi = spans.length - 1;
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (spans[mid].charStart <= charIndex) { ans = mid; lo = mid + 1; } else { hi = mid - 1; }
  }
  return ans;
}

export function findSentenceRange(spans: readonly WordSpan[], wordIndex: number): [number, number] | null {
  if (wordIndex < 0 || wordIndex >= spans.length) return null;
  const target = spans[wordIndex].sentenceIndex;
  let start = wordIndex;
  while (start > 0 && spans[start - 1].sentenceIndex === target) start--;
  let end = wordIndex;
  while (end < spans.length - 1 && spans[end + 1].sentenceIndex === target) end++;
  return [start, end];
}

export function estimateWordDurationMs(word: string, rate = 1): number {
  const safeRate = Math.max(0.5, Math.min(2.5, rate || 1));
  const clean = word.replace(/[^A-Za-z0-9\u00C0-\u024F]/g, "");
  const baseMs = 155 + Math.min(clean.length, 14) * 32;
  let pauseMs = 0;
  if (/[.!?]["'\u201D\u2019)\]]*$/.test(word)) pauseMs = 240;
  else if (/[,;:]["'\u201D\u2019)\]]*$/.test(word)) pauseMs = 120;
  return Math.round((baseMs + pauseMs) / safeRate);
}

export function wordIndexForRatio(spans: readonly WordSpan[], ratio: number): number {
  if (spans.length === 0) return -1;
  if (ratio <= 0) return 0;
  if (ratio >= 1) return spans.length - 1;
  let total = 0;
  const weights = spans.map((s) => { const w = estimateWordDurationMs(s.word, 1); total += w; return w; });
  const target = ratio * total;
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i];
    if (acc >= target) return i;
  }
  return spans.length - 1;
}
