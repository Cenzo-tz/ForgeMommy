"use strict";
/**
 * Katakana hard fix for pronunciation.
 *
 * A Japanese TTS voice (ja-JP-NanamiNeural) reading Latin respellings
 * ("Sen-zo", "A-luhks") will always mangle them — it guesses English
 * spelling rules through Japanese phonology. But katakana is pronounced
 * exactly as written: センゾ is always "sen-zo". So when the voice is
 * Japanese, the name token(s) in the (otherwise English) phrase are fed
 * to TTS in katakana: "Who is my good boy? センゾ is my good boy!"
 *
 * Phonemes (from Datamuse ARPAbet, dictionaryapi.dev IPA, heuristic
 * spelling rules, or a manual Latin respelling) are converted to a
 * katakana mora sequence with the usual loanword rules: epenthetic
 * vowels for clusters/final consonants (Yog -> ヨグ), ッ for geminates
 * (Alex -> アレックス), ン for nasal codas (Cenzo -> センゾ), small
 * ャュョ combos (Shadow -> シャドウ), ヴァ行 for v, フィ for fi, etc.
 *
 * English (or other non-Japanese) voices keep the Latin respelling.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isJapaneseVoice = isJapaneseVoice;
exports.phonemesToKatakana = phonemesToKatakana;
exports.arpabetToPhonemes = arpabetToPhonemes;
exports.arpabetToKatakana = arpabetToKatakana;
exports.ipaToPhonemes = ipaToPhonemes;
exports.ipaToKatakana = ipaToKatakana;
exports.heuristicPhonemes = heuristicPhonemes;
exports.heuristicKatakana = heuristicKatakana;
exports.respellingToKatakana = respellingToKatakana;
/** True when a voice id is Japanese, e.g. "ja-JP-NanamiNeural". */
function isJapaneseVoice(voice) {
    return !!voice && /^ja([-_]|$)/i.test(voice.trim());
}
const VOWEL_BASE = {
    a: "ア", i: "イ", u: "ウ", e: "エ", o: "オ",
    "a:": "アー", "i:": "イー", "u:": "ウー", "e:": "エー", "o:": "オー",
    ai: "アイ", au: "アウ", oi: "オイ", ei: "エイ", ou: "オウ",
};
const DIPHTHONG_TAIL = { ai: "イ", au: "ウ", oi: "イ", ei: "イ", ou: "ウ" };
function isVowel(p) {
    return !!p && p in VOWEL_BASE;
}
/** Consonant rows in a/i/u/e/o order. */
const ROWS = {
    b: ["バ", "ビ", "ブ", "ベ", "ボ"],
    ch: ["チャ", "チ", "チュ", "チェ", "チョ"],
    d: ["ダ", "ディ", "ドゥ", "デ", "ド"],
    dh: ["ザ", "ジ", "ズ", "ゼ", "ゾ"],
    f: ["ファ", "フィ", "フ", "フェ", "フォ"],
    g: ["ガ", "ギ", "グ", "ゲ", "ゴ"],
    gw: ["グァ", "グィ", "グ", "グェ", "グォ"],
    h: ["ハ", "ヒ", "フ", "ヘ", "ホ"],
    j: ["ジャ", "ジ", "ジュ", "ジェ", "ジョ"],
    k: ["カ", "キ", "ク", "ケ", "コ"],
    kw: ["クァ", "クィ", "ク", "クェ", "クォ"],
    l: ["ラ", "リ", "ル", "レ", "ロ"],
    m: ["マ", "ミ", "ム", "メ", "モ"],
    n: ["ナ", "ニ", "ヌ", "ネ", "ノ"],
    p: ["パ", "ピ", "プ", "ペ", "ポ"],
    r: ["ラ", "リ", "ル", "レ", "ロ"],
    s: ["サ", "シ", "ス", "セ", "ソ"],
    sh: ["シャ", "シ", "シュ", "シェ", "ショ"],
    t: ["タ", "ティ", "トゥ", "テ", "ト"],
    th: ["サ", "シ", "ス", "セ", "ソ"],
    ts: ["ツァ", "ツィ", "ツ", "ツェ", "ツォ"],
    v: ["ヴァ", "ヴィ", "ヴ", "ヴェ", "ヴォ"],
    w: ["ワ", "ウィ", "ウ", "ウェ", "ウォ"],
    y: ["ヤ", "イ", "ユ", "イェ", "ヨ"],
    z: ["ザ", "ジ", "ズ", "ゼ", "ゾ"],
    zh: ["ジャ", "ジ", "ジュ", "ジェ", "ジョ"],
};
const VOWEL_INDEX = { a: 0, i: 1, u: 2, e: 3, o: 4 };
/** Kana for consonant + vowel phoneme (diphthong tail / long mark appended by caller rules). */
function mora(consonant, vowel, isFinal) {
    // kw/gw before i/e lose the w: Ulquiorra -> ウルキオラ, not ウルクィオラ
    if ((consonant === "kw" || consonant === "gw") && (vowel === "i" || vowel === "e" || vowel === "ei")) {
        consonant = consonant === "kw" ? "k" : "g";
    }
    const base = vowel.replace(":", "");
    const head = base.slice(0, 1);
    const row = ROWS[consonant];
    if (!row)
        return VOWEL_BASE[vowel] ?? "";
    let kana = row[VOWEL_INDEX[head]];
    if (vowel.endsWith(":"))
        kana += "ー";
    else if (DIPHTHONG_TAIL[vowel]) {
        // ou shortens medially (Sophia -> ソフィア) but stays final (Shadow -> シャドウ)
        if (!(vowel === "ou" && !isFinal))
            kana += DIPHTHONG_TAIL[vowel];
    }
    return kana;
}
const GEMINATE_CODAS = new Set(["k", "p", "t", "b", "g", "d", "z", "j"]);
const PALATALIZABLE = new Set(["k", "g", "n", "h", "b", "p", "m", "r", "l"]);
/** Convert a phoneme sequence to katakana, loanword-style. */
function phonemesToKatakana(phonemes) {
    let out = "";
    for (let i = 0; i < phonemes.length; i++) {
        const p = phonemes[i];
        const next = phonemes[i + 1];
        if (isVowel(p)) {
            // ou shortens medially even standalone
            out += p === "ou" && next !== undefined ? "オ" : VOWEL_BASE[p];
            continue;
        }
        if (p === "ng") {
            if (isVowel(next)) {
                out += mora("g", next, i + 2 >= phonemes.length);
                i++;
            }
            else
                out += next === undefined ? "ング" : "ン";
            continue;
        }
        if ((p === "n" || p === "m") && !isVowel(next) && !(next === "y" && isVowel(phonemes[i + 2]))) {
            out += "ン"; // nasal coda: Cenzo -> センゾ
            continue;
        }
        // Palatalized onset: consonant + y + vowel (cute -> キュート, music -> ミュージック)
        if (next === "y" && isVowel(phonemes[i + 2]) && PALATALIZABLE.has(p)) {
            const v = phonemes[i + 2];
            const head = v.replace(":", "").slice(0, 1);
            const small = head === "a" ? "ャ" : head === "u" ? "ュ" : head === "o" ? "ョ" : null;
            if (small) {
                out += ROWS[p][1] + small;
                if (v.endsWith(":"))
                    out += "ー";
                else if (DIPHTHONG_TAIL[v] && !(v === "ou" && i + 3 < phonemes.length))
                    out += DIPHTHONG_TAIL[v];
                i += 2;
                continue;
            }
        }
        if (isVowel(next)) {
            out += mora(p, next, i + 2 >= phonemes.length);
            i++;
            continue;
        }
        // Coda consonant (cluster or final)
        if (next !== undefined && !isVowel(next)) {
            if ((p === "k" || p === "p") && next === "s") {
                out += "ッ" + mora(p, "u", false); // Alex -> アレックス, Fox -> フォックス
                continue;
            }
            if (p === "t" && next === "s") {
                out += "ッ";
                continue;
            } // cats -> キャッツ
            if (GEMINATE_CODAS.has(p) && (next === p || ["t", "d", "k", "g", "p", "b", "ch", "j"].includes(next))) {
                out += "ッ"; // Victor -> ヴィットル, happy -> ハッピー
                continue;
            }
        }
        if (p === "r" && next !== undefined) {
            // R coda lengthens the vowel: George -> ジョージ
            const prev = phonemes[i - 1];
            if (prev && isVowel(prev) && !prev.endsWith(":") && !DIPHTHONG_TAIL[prev])
                out += "ー";
            continue;
        }
        if (next === undefined && (p === "k" || p === "p" || p === "t")) {
            // Final voiceless obstruent after a short vowel geminates:
            // music -> ミュージック, ship -> シップ (but Luke -> ルーク)
            const prev = phonemes[i - 1];
            if (prev && ["a", "i", "u", "e", "o"].includes(prev)) {
                out += "ッ" + mora(p, "u", false);
                continue;
            }
        }
        if (p === "w") {
            out += "ウ";
            continue;
        }
        if (p === "y") {
            out += "イ";
            continue;
        }
        const epenthetic = p === "t" || p === "d" ? "o"
            : p === "ch" || p === "j" || p === "sh" || p === "zh" ? "i" : "u";
        out += mora(p, epenthetic, false);
    }
    return out;
}
// ---------------------------------------------------------------------------
// ARPAbet (Datamuse) -> phonemes -> katakana
// ---------------------------------------------------------------------------
const ARPABET_PHONEMES = {
    AA: "o", AE: "a", AH: "a", AO: "o:", AW: "au", AY: "ai", EH: "e",
    ER: "a:", EY: "ei", IH: "i", IY: "i", OW: "ou", OY: "oi", UH: "u", UW: "u:",
    B: "b", CH: "ch", D: "d", DH: "dh", F: "f", G: "g", HH: "h", JH: "j",
    K: "k", L: "l", M: "m", N: "n", NG: "ng", P: "p", R: "r", S: "s",
    SH: "sh", T: "t", TH: "th", V: "v", W: "w", Y: "y", Z: "z", ZH: "zh",
};
function arpabetToPhonemes(arpabet) {
    const codes = arpabet.trim().split(/\s+/).filter(Boolean);
    if (!codes.length)
        return null;
    const phonemes = [];
    for (let i = 0; i < codes.length; i++) {
        const code = codes[i].replace(/[0-9]$/, "").toUpperCase();
        let phoneme = ARPABET_PHONEMES[code];
        if (!phoneme)
            return null;
        // Schwa after l before a consonant reads as e in loanwords: Alex AE L AH K S -> アレックス
        if (code === "AH" && phonemes[phonemes.length - 1] === "l" && i + 1 < codes.length)
            phoneme = "e";
        phonemes.push(phoneme);
    }
    return phonemes;
}
function arpabetToKatakana(arpabet) {
    const phonemes = arpabetToPhonemes(arpabet);
    return phonemes ? phonemesToKatakana(phonemes) || null : null;
}
// ---------------------------------------------------------------------------
// IPA (dictionaryapi.dev) -> phonemes -> katakana
// ---------------------------------------------------------------------------
const IPA_PHONEMES = [
    ["tʃ", "ch"], ["dʒ", "j"], ["aɪ", "ai"], ["aʊ", "au"], ["ɔɪ", "oi"],
    ["oʊ", "ou"], ["eɪ", "ei"], ["əʊ", "ou"],
    ["æ", "a"], ["ɑ", "o"], ["ɒ", "o"], ["ʌ", "a"], ["ə", "a"],
    ["ɚ", "a:"], ["ɝ", "a:"], ["ɪ", "i"], ["i", "i"], ["ʊ", "u"], ["u", "u:"],
    ["ɛ", "e"], ["e", "e"], ["o", "ou"], ["ɔ", "o:"], ["a", "a"],
    ["ʃ", "sh"], ["ʒ", "zh"], ["θ", "th"], ["ð", "dh"], ["ŋ", "ng"],
    ["ɹ", "r"], ["ɾ", "t"], ["j", "y"], ["x", "h"], ["ç", "h"],
];
const IPA_PLAIN = {
    b: "b", d: "d", f: "f", g: "g", h: "h", k: "k", l: "l", m: "m",
    n: "n", p: "p", r: "r", s: "s", t: "t", v: "v", w: "w", z: "z",
};
function ipaToPhonemes(ipa) {
    const cleaned = ipa.replace(/[/[\]ˈˌ.]/g, "").trim();
    if (!cleaned)
        return null;
    const phonemes = [];
    let i = 0;
    while (i < cleaned.length) {
        if (cleaned[i] === "ː") { // length mark lengthens previous vowel
            const last = phonemes[phonemes.length - 1];
            if (last && isVowel(last) && !last.endsWith(":") && !DIPHTHONG_TAIL[last]) {
                phonemes[phonemes.length - 1] = last + ":";
            }
            i++;
            continue;
        }
        const hit = IPA_PHONEMES.find(([sym]) => cleaned.startsWith(sym, i));
        if (hit) {
            let phoneme = hit[1];
            // Schwa after l before a consonant -> e (Alex /ˈæl.əks/ -> アレックス)
            if (hit[0] === "ə" && phonemes[phonemes.length - 1] === "l" && i + hit[0].length < cleaned.length)
                phoneme = "e";
            phonemes.push(phoneme);
            i += hit[0].length;
        }
        else if (IPA_PLAIN[cleaned[i]]) {
            phonemes.push(IPA_PLAIN[cleaned[i]]);
            i++;
        }
        else {
            i++; // skip unknown symbol rather than fail
        }
    }
    return phonemes.some((p) => isVowel(p)) ? phonemes : null;
}
function ipaToKatakana(ipa) {
    const phonemes = ipaToPhonemes(ipa);
    return phonemes ? phonemesToKatakana(phonemes) || null : null;
}
// ---------------------------------------------------------------------------
// Heuristic spelling -> phonemes (invented usernames, offline)
// ---------------------------------------------------------------------------
const VOWEL_TEAMS = {
    ee: ["i"], ea: ["i"], oo: ["u"], ai: ["ai"], ay: ["ai"], ei: ["ei"],
    ey: ["ei"], ou: ["au"], oi: ["oi"], oy: ["oi"], au: ["o"], aw: ["o"],
    ie: ["i"], eu: ["y", "u"], ue: ["u"], ui: ["u"], oa: ["ou"],
};
function heuristicPhonemes(token) {
    let w = token.toLowerCase();
    if (!/^[a-z]+$/.test(w))
        return null;
    w = w
        .replace(/ph/g, "f")
        .replace(/ck/g, "k")
        .replace(/c(?=[eiy])/g, "s") // Cenzo -> senzo
        .replace(/c/g, "k")
        .replace(/g(?=[eiy])/g, "j")
        .replace(/([lrfzvw y])\1+/g, "$1"); // double l/r/f/... collapse (Ulquiorra rr -> r)
    if (w.length > 3 && /[^aeiou]e$/.test(w))
        w = w.slice(0, -1); // silent e
    const phonemes = [];
    let i = 0;
    while (i < w.length) {
        const two = w.slice(i, i + 2);
        if (two === "qu") {
            phonemes.push("kw");
            i += 2;
        }
        else if (two === "ch" || two === "sh" || two === "th" || two === "ng") {
            phonemes.push(two);
            i += 2;
        }
        else if (two === "ow") {
            phonemes.push(i + 2 >= w.length ? "ou" : "au");
            i += 2;
        }
        else if (VOWEL_TEAMS[two]) {
            phonemes.push(...VOWEL_TEAMS[two]);
            i += 2;
        }
        else if ("aeiou".includes(w[i])) {
            phonemes.push(w[i]);
            i++;
        }
        else if (w[i] === "x") {
            phonemes.push("k", "s");
            i++;
        }
        else if (w[i] === "y") {
            phonemes.push(i === 0 ? "y" : "i");
            i++;
        }
        else if (w[i] === "j") {
            phonemes.push("j");
            i++;
        }
        else {
            phonemes.push(w[i]);
            i++;
        }
    }
    return phonemes;
}
function heuristicKatakana(token) {
    const phonemes = heuristicPhonemes(token);
    return phonemes ? phonemesToKatakana(phonemes) || null : null;
}
// ---------------------------------------------------------------------------
// Manual Latin respelling ("Sen-zo", "Soh-fee-uh") -> katakana.
// Katakana/kana input is returned as-is.
// ---------------------------------------------------------------------------
const JAPANESE_RE = /[\u3040-\u30ff\u3400-\u9fff]/;
const RESPELLING_TOKENS = [
    ["yoo", ["y", "u"]], ["oh", ["o"]], ["ah", ["a"]], ["eh", ["e"]],
    ["ih", ["i"]], ["uh", ["a"]], ["aw", ["o"]], ["ay", ["ai"]],
    ["ow", ["au"]], ["oy", ["oi"]], ["ee", ["i"]], ["oo", ["u"]],
    ["er", ["a:"]], ["kh", ["k"]], ["zh", ["zh"]], ["ch", ["ch"]],
    ["sh", ["sh"]], ["th", ["th"]], ["ng", ["ng"]],
];
function respellingToKatakana(text) {
    const trimmed = text.trim();
    if (!trimmed || JAPANESE_RE.test(trimmed))
        return trimmed;
    if (!/^[A-Za-z\s'-]+$/.test(trimmed))
        return trimmed;
    const words = trimmed.toLowerCase().split(/[\s-]+/).filter(Boolean);
    const converted = words.map((word) => {
        const phonemes = [];
        let i = 0;
        while (i < word.length) {
            const hit = RESPELLING_TOKENS.find(([tok]) => word.startsWith(tok, i));
            if (hit) {
                phonemes.push(...hit[1]);
                i += hit[0].length;
            }
            else if ("aeiou".includes(word[i])) {
                phonemes.push(word[i]);
                i++;
            }
            else if (word[i] === "c") {
                phonemes.push("k");
                i++;
            }
            else if (word[i] === "x") {
                phonemes.push("k", "s");
                i++;
            }
            else if (word[i] === "y") {
                phonemes.push(i === 0 ? "y" : "i");
                i++;
            }
            else {
                phonemes.push(word[i]);
                i++;
            }
        }
        return phonemesToKatakana(phonemes);
    });
    return converted.join("") || trimmed;
}
