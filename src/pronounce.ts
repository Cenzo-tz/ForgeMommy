/**
 * Automatic pronunciation for arbitrary usernames.
 *
 * Resolution order (per name token):
 *   1. Manual override ($mommyPronounce / options.pronunciations) — always wins
 *   2. Online lookup, cached: Datamuse (exact-match ARPAbet) then
 *      dictionaryapi.dev (IPA). Both free, no API key.
 *   3. Heuristic respelling for invented usernames no dictionary knows
 *      (Cenzo -> Sen-zo, Ulquiorra -> Ul-kwi-o-ra)
 *   4. The raw sanitized token
 *
 * With a Japanese voice the resolved name is converted to KATAKANA
 * (Cenzo -> センゾ, Alex -> アレックス): a Japanese voice pronounces
 * katakana exactly as written, while Latin respellings get mangled.
 * The rest of the phrase stays English. English voices keep respelling.
 *
 * Lookup is best-effort with a hard time budget: any failure, 404 or timeout
 * falls through to the heuristic, so a voice note never breaks or hangs.
 */

import { sanitizeName } from "./names"
import {
    arpabetToKatakana, heuristicKatakana, ipaToKatakana,
    isJapaneseVoice, respellingToKatakana,
} from "./katakana"

export interface AutoPronounceOptions {
    /** Set false to disable online lookup + heuristic (manual overrides only). Default true. */
    autoPronounce?: boolean
    /** Injectable fetch (tests / custom environments). Defaults to global fetch. */
    fetchFn?: typeof fetch
    /** Total lookup budget in ms across all tokens of one name. Default 1500. */
    timeoutMs?: number
    /** TTS voice id. Japanese voices (ja-*) get katakana names; others get respelling. */
    voice?: string
}

const DEFAULT_TIMEOUT_MS = 1500
const CACHE_MAX = 500

/** One resolved pronunciation in both scripts. */
export interface Pronunciation { respelling: string; katakana: string | null }

/** LRU cache: token -> pronunciation, or null for a definitive "not in dictionary". */
const cache = new Map<string, Pronunciation | null>()

function cacheGet(key: string): Pronunciation | null | undefined {
    if (!cache.has(key)) return undefined
    const value = cache.get(key) as Pronunciation | null
    cache.delete(key)
    cache.set(key, value) // refresh LRU position
    return value
}

function cacheSet(key: string, value: Pronunciation | null): void {
    cache.delete(key)
    cache.set(key, value)
    while (cache.size > CACHE_MAX) {
        const oldest = cache.keys().next().value as string
        cache.delete(oldest)
    }
}

/** Test hook: forget all cached lookups. */
export function clearPronunciationCache(): void {
    cache.clear()
}

/** Split a sanitized name into speakable tokens: camelCase, spaces, digits dropped. */
export function nameTokens(sanitized: string): string[] {
    return sanitized
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
        .split(/[\s'-]+/)
        .map((t) => t.replace(/[0-9]+/g, ""))
        .filter((t) => /\p{L}/u.test(t))
}

// ---------------------------------------------------------------------------
// Respelling converters: ARPAbet / IPA -> simple hyphenated respelling that a
// Japanese TTS voice reads clearly (Soh-fee-uh, Sha-doh, A-luhks).
// ---------------------------------------------------------------------------

const ARPABET: Record<string, { text: string; vowel: boolean }> = {
    AA: { text: "ah", vowel: true }, AE: { text: "a", vowel: true },
    AH: { text: "uh", vowel: true }, AO: { text: "aw", vowel: true },
    AW: { text: "ow", vowel: true }, AY: { text: "ay", vowel: true },
    EH: { text: "eh", vowel: true }, ER: { text: "er", vowel: true },
    EY: { text: "ay", vowel: true }, IH: { text: "ih", vowel: true },
    IY: { text: "ee", vowel: true }, OW: { text: "oh", vowel: true },
    OY: { text: "oy", vowel: true }, UH: { text: "oo", vowel: true },
    UW: { text: "oo", vowel: true },
    B: { text: "b", vowel: false }, CH: { text: "ch", vowel: false },
    D: { text: "d", vowel: false }, DH: { text: "th", vowel: false },
    F: { text: "f", vowel: false }, G: { text: "g", vowel: false },
    HH: { text: "h", vowel: false }, JH: { text: "j", vowel: false },
    K: { text: "k", vowel: false }, L: { text: "l", vowel: false },
    M: { text: "m", vowel: false }, N: { text: "n", vowel: false },
    NG: { text: "ng", vowel: false }, P: { text: "p", vowel: false },
    R: { text: "r", vowel: false }, S: { text: "s", vowel: false },
    SH: { text: "sh", vowel: false }, T: { text: "t", vowel: false },
    TH: { text: "th", vowel: false }, V: { text: "v", vowel: false },
    W: { text: "w", vowel: false }, Y: { text: "y", vowel: false },
    Z: { text: "z", vowel: false }, ZH: { text: "zh", vowel: false },
}

interface Unit { text: string; vowel: boolean }

/** Group phoneme units into syllables: one vowel nucleus each, onset goes to the next syllable. */
function syllabify(units: Unit[]): string {
    const vowelIdx = units.map((u, i) => (u.vowel ? i : -1)).filter((i) => i >= 0)
    if (!vowelIdx.length) return units.map((u) => u.text).join("")
    const syllables: string[] = []
    let start = 0
    for (let v = 0; v < vowelIdx.length - 1; v++) {
        const cluster = vowelIdx[v + 1] - vowelIdx[v] - 1 // consonants between nuclei
        // 0-1 consonants: all onset of next syllable. 2+: first is coda.
        const boundary = cluster <= 1 ? vowelIdx[v] + 1 : vowelIdx[v] + 2
        syllables.push(units.slice(start, boundary).map((u) => u.text).join(""))
        start = boundary
    }
    syllables.push(units.slice(start).map((u) => u.text).join(""))
    const joined = syllables.filter(Boolean).join("-")
    return joined.charAt(0).toUpperCase() + joined.slice(1)
}

export function arpabetToRespelling(arpabet: string): string | null {
    const units: Unit[] = []
    for (const raw of arpabet.trim().split(/\s+/)) {
        const code = raw.replace(/[0-9]$/, "").toUpperCase()
        const unit = ARPABET[code]
        if (!unit) return null
        units.push(unit)
    }
    return units.length ? syllabify(units) : null
}

const IPA_MAP: Array<[string, Unit]> = [
    ["tʃ", { text: "ch", vowel: false }], ["dʒ", { text: "j", vowel: false }],
    ["aɪ", { text: "ay", vowel: true }], ["aʊ", { text: "ow", vowel: true }],
    ["ɔɪ", { text: "oy", vowel: true }], ["oʊ", { text: "oh", vowel: true }],
    ["eɪ", { text: "ay", vowel: true }], ["əʊ", { text: "oh", vowel: true }],
    ["æ", { text: "a", vowel: true }], ["ɑ", { text: "ah", vowel: true }],
    ["ɒ", { text: "ah", vowel: true }], ["ʌ", { text: "uh", vowel: true }],
    ["ə", { text: "uh", vowel: true }], ["ɚ", { text: "er", vowel: true }],
    ["ɝ", { text: "er", vowel: true }], ["ɪ", { text: "ih", vowel: true }],
    ["i", { text: "ee", vowel: true }], ["ʊ", { text: "oo", vowel: true }],
    ["u", { text: "oo", vowel: true }], ["ɛ", { text: "eh", vowel: true }],
    ["e", { text: "eh", vowel: true }], ["o", { text: "oh", vowel: true }],
    ["ɔ", { text: "aw", vowel: true }], ["a", { text: "ah", vowel: true }],
    ["ʃ", { text: "sh", vowel: false }], ["ʒ", { text: "zh", vowel: false }],
    ["θ", { text: "th", vowel: false }], ["ð", { text: "th", vowel: false }],
    ["ŋ", { text: "ng", vowel: false }], ["ɹ", { text: "r", vowel: false }],
    ["ɾ", { text: "t", vowel: false }], ["j", { text: "y", vowel: false }],
    ["x", { text: "kh", vowel: false }], ["ç", { text: "h", vowel: false }],
]

export function ipaToRespelling(ipa: string): string | null {
    const cleaned = ipa.replace(/[/[\]ˈˌː.]/g, "").trim()
    if (!cleaned) return null
    const units: Unit[] = []
    let i = 0
    while (i < cleaned.length) {
        const hit = IPA_MAP.find(([sym]) => cleaned.startsWith(sym, i))
        if (hit) {
            units.push(hit[1])
            i += hit[0].length
        } else if (/[a-z]/.test(cleaned[i])) {
            units.push({ text: cleaned[i], vowel: "aeiou".includes(cleaned[i]) })
            i++
        } else {
            i++ // skip unknown symbol rather than fail
        }
    }
    return units.some((u) => u.vowel) ? syllabify(units) : null
}

// ---------------------------------------------------------------------------
// Heuristic respelling for invented usernames (offline, no dictionary).
// ---------------------------------------------------------------------------

const VOWEL_TEAMS: Record<string, string> = {
    ee: "ee", ea: "ee", oo: "oo", ai: "ay", ay: "ay", ei: "ay", ey: "ay",
    ow: "ow", ou: "ow", oi: "oy", oy: "oy", au: "aw", aw: "aw", ie: "ee",
    eu: "yoo", ue: "oo", ui: "oo",
}

export function heuristicRespell(token: string): string {
    let w = token.toLowerCase()
    if (!/^[a-z]+$/.test(w)) {
        // Non-Latin names: say them as written, capitalized.
        return token.charAt(0).toUpperCase() + token.slice(1)
    }
    w = w
        .replace(/ph/g, "f")
        .replace(/ck/g, "k")
        .replace(/qu/g, "kw")
        .replace(/x/g, "ks")
        .replace(/c(?=[eiy])/g, "s") // Cenzo -> senzo
        .replace(/c/g, "k")
        .replace(/g(?=[eiy])/g, "j")
        .replace(/([bcdfghjklmnpqrstvwxz])\1+/g, "$1") // double consonants
    if (w.length > 3 && /[^aeiou]e$/.test(w)) w = w.slice(0, -1) // silent e

    // Tokenize into units, keeping digraphs and vowel teams together.
    const units: Unit[] = []
    let i = 0
    while (i < w.length) {
        const two = w.slice(i, i + 2)
        if (["ch", "sh", "th", "ng"].includes(two)) {
            units.push({ text: two, vowel: false }); i += 2
        } else if (VOWEL_TEAMS[two]) {
            units.push({ text: VOWEL_TEAMS[two], vowel: true }); i += 2
        } else if ("aeiou".includes(w[i])) {
            units.push({ text: w[i], vowel: true }); i++
        } else if (w[i] === "y" && i > 0 && !units[units.length - 1]?.vowel) {
            units.push({ text: "ee", vowel: true }); i++
        } else {
            units.push({ text: w[i], vowel: false }); i++
        }
    }
    return syllabify(units)
}

// ---------------------------------------------------------------------------
// Online lookup
// ---------------------------------------------------------------------------

async function fetchJson(fetchFn: typeof fetch, url: string, deadline: number): Promise<any | null> {
    const remaining = deadline - Date.now()
    if (remaining <= 0) return null
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), remaining)
    try {
        const res = await fetchFn(url, { signal: controller.signal })
        if (!res.ok) return null
        return await res.json()
    } catch {
        return null
    } finally {
        clearTimeout(timer)
    }
}

/**
 * Look one token up online. Returns a pronunciation, null for a definitive
 * dictionary miss (safe to negative-cache), or undefined when the lookup
 * could not complete (timeout/network — do not cache, retry next time).
 */
async function lookupOnline(token: string, fetchFn: typeof fetch, deadline: number): Promise<Pronunciation | null | undefined> {
    const lower = token.toLowerCase()
    // Both sources in parallel (Datamuse preferred): a slow 404 from one
    // must not delay the voice note. Results are cached, so this is once
    // per name.
    const [dm, dict] = await Promise.all([
        fetchJson(fetchFn, `https://api.datamuse.com/words?sp=${encodeURIComponent(lower)}&md=r&max=5`, deadline),
        fetchJson(fetchFn, `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lower)}`, deadline),
    ])
    if (Array.isArray(dm)) {
        const exact = dm.find((e: any) => typeof e?.word === "string" && e.word.toLowerCase() === lower)
        const pronTag = exact?.tags?.find((t: string) => t.startsWith("pron:"))
        if (pronTag) {
            const arpabet = pronTag.slice(5).trim()
            const respelled = arpabetToRespelling(arpabet)
            if (respelled) return { respelling: respelled, katakana: arpabetToKatakana(arpabet) }
        }
    }
    if (Array.isArray(dict)) {
        const ipa = dict[0]?.phonetic
            ?? dict[0]?.phonetics?.find((p: any) => p?.text)?.text
        if (ipa) {
            const respelled = ipaToRespelling(ipa)
            if (respelled) return { respelling: respelled, katakana: ipaToKatakana(ipa) }
        }
        return null
    }
    // Neither source answered definitively: if we ran out of budget, do not
    // negative-cache (retry next time); otherwise it is a dictionary miss.
    if (dm === null && dict === null && Date.now() >= deadline) return undefined
    return null
}

/**
 * Full name pipeline: raw input -> text mommy actually says.
 * Manual overrides win, then cached online lookup, then heuristic respelling.
 * Japanese voices get the name in katakana (pronounced exactly as written);
 * other voices get the Latin respelling.
 */
export async function autoSpokenName(
    raw: string,
    pronunciations: Record<string, string>,
    options: AutoPronounceOptions = {}
): Promise<string> {
    const sanitized = sanitizeName(raw)
    const japanese = isJapaneseVoice(options.voice)
    const manual = new Map(Object.entries(pronunciations).map(([k, v]) => [k.toLowerCase(), v]))
    const fromManual = (value: string) => japanese ? respellingToKatakana(value) : value
    const heuristic = (token: string) => japanese
        ? heuristicKatakana(token) ?? heuristicRespell(token)
        : heuristicRespell(token)
    // Whole-name manual override (e.g. multi-word display names)
    const whole = manual.get(sanitized.toLowerCase())
    if (whole) return fromManual(whole)
    if (options.autoPronounce === false) {
        // Manual-only / offline: no lookup, but a Japanese voice still gets
        // katakana (manual override converted, otherwise heuristic spelling).
        const parts = sanitized.split(/\s+/).map((t) => {
            const override = manual.get(t.toLowerCase())
            if (override) return fromManual(override)
            return japanese ? heuristic(t) : t
        })
        return parts.join(japanese ? "" : " ")
    }
    const tokens = nameTokens(sanitized)
    if (!tokens.length) return sanitized
    const fetchFn = options.fetchFn ?? (typeof fetch === "function" ? fetch : undefined)
    const deadline = Date.now() + (options.timeoutMs ?? DEFAULT_TIMEOUT_MS)
    const spoken: string[] = []
    for (const token of tokens) {
        const override = manual.get(token.toLowerCase())
        if (override) { spoken.push(fromManual(override)); continue }
        if (!/^[A-Za-z]+$/.test(token) || token.length < 2 || !fetchFn) {
            spoken.push(heuristic(token)); continue
        }
        const key = token.toLowerCase()
        const cached = cacheGet(key)
        if (cached !== undefined) {
            spoken.push(cached ? (japanese ? cached.katakana ?? heuristic(token) : cached.respelling) : heuristic(token))
            continue
        }
        const found = await lookupOnline(token, fetchFn, deadline)
        if (found !== undefined) cacheSet(key, found)
        spoken.push(found ? (japanese ? found.katakana ?? heuristic(token) : found.respelling) : heuristic(token))
    }
    return spoken.join(japanese ? "" : " ")
}
