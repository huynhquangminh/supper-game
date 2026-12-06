/**
 * Offline name check for M1/M10 (the server will check again later).
 * Rules: 2–16 characters, Latin letters incl. Vietnamese / digits / single spaces, no offensive words.
 *
 * ⚠️ Native builds (iOS/Android) run a V8 WITHOUT Unicode/ICU data: regex `\p{...}` (Unicode property
 * escapes) is a SyntaxError there and breaks the whole main script (black screen, found 2026-11-24), and
 * `String.prototype.normalize` may not decompose accents. So this file uses explicit character ranges and its
 * own accent table. Do NOT use `\p{L}` / `normalize()` / `Intl` in Core or game code.
 */
export type NameError = 'length' | 'chars' | 'bad' | null;

// Compared after removing accents/spaces, lower-case. Short words must match a whole word.
const BAD_WHOLE = ['dm', 'dmm', 'dcm', 'vcl', 'vl', 'cl', 'clm', 'dit', 'djt', 'lon', 'buoi', 'cac', 'cak', 'deo', 'fuck', 'shit', 'cunt', 'dick', 'fag'];
const BAD_ANYWHERE = ['dumay', 'dume', 'ditme', 'dichme', 'conchonhay', 'occho', 'fuck', 'bitch', 'pussy', 'nigger', 'nigga', 'asshole', 'motherf', 'hitler', 'nazi'];

export function normalizeName(raw: string): string {
    return raw.replace(/\s+/g, ' ').trim();
}

// Letters allowed in a name: A–Z, a–z, 0–9, space, Latin-1 letters (À–ÿ without × ÷), Latin Extended-A/B
// (Ă Đ Ĩ Ũ Ơ Ư...), Latin Extended Additional (ạ ả ấ ầ ẩ ẫ ậ ... ỹ) and combining accents (decomposed input).
const NAME_CHARS = /^[A-Za-z0-9 \u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u1E00-\u1EFF\u0300-\u036F]+$/;

// Vietnamese accent folding without String.normalize (not reliable on native V8).
const ACCENTS: [string, string][] = [
    ['àáạảãâầấậẩẫăằắặẳẵ', 'a'], ['èéẹẻẽêềếệểễ', 'e'], ['ìíịỉĩ', 'i'],
    ['òóọỏõôồốộổỗơờớợởỡ', 'o'], ['ùúụủũưừứựửữ', 'u'], ['ỳýỵỷỹ', 'y'], ['đ', 'd'],
];
const FOLD_MAP: Record<string, string> = {};
for (const [chars, base] of ACCENTS) for (const ch of chars) FOLD_MAP[ch] = base;

function fold(s: string): string {
    let out = '';
    for (const ch of s.toLowerCase()) {
        const code = ch.charCodeAt(0);
        if (code >= 0x300 && code <= 0x36f) continue;          // stray combining accent
        out += FOLD_MAP[ch] ?? ch;
    }
    return out;
}

export function checkName(raw: string): NameError {
    const name = normalizeName(raw);
    const len = [...name].length;
    if (len < 2 || len > 16) return 'length';
    if (!NAME_CHARS.test(name)) return 'chars';
    const folded = fold(name);
    const words = folded.split(' ');
    if (words.some((w) => BAD_WHOLE.includes(w))) return 'bad';
    const joined = folded.replace(/ /g, '');
    if (BAD_ANYWHERE.some((b) => joined.includes(b))) return 'bad';
    return null;
}
