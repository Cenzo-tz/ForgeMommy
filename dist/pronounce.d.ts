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
export interface AutoPronounceOptions {
    /** Set false to disable online lookup + heuristic (manual overrides only). Default true. */
    autoPronounce?: boolean;
    /** Injectable fetch (tests / custom environments). Defaults to global fetch. */
    fetchFn?: typeof fetch;
    /** Total lookup budget in ms across all tokens of one name. Default 1500. */
    timeoutMs?: number;
    /** TTS voice id. Japanese voices (ja-*) get katakana names; others get respelling. */
    voice?: string;
}
/** One resolved pronunciation in both scripts. */
export interface Pronunciation {
    respelling: string;
    katakana: string | null;
}
/** Test hook: forget all cached lookups. */
export declare function clearPronunciationCache(): void;
/** Split a sanitized name into speakable tokens: camelCase, spaces, digits dropped. */
export declare function nameTokens(sanitized: string): string[];
export declare function arpabetToRespelling(arpabet: string): string | null;
export declare function ipaToRespelling(ipa: string): string | null;
export declare function heuristicRespell(token: string): string;
/**
 * Full name pipeline: raw input -> text mommy actually says.
 * Manual overrides win, then cached online lookup, then heuristic respelling.
 * Japanese voices get the name in katakana (pronounced exactly as written);
 * other voices get the Latin respelling.
 */
export declare function autoSpokenName(raw: string, pronunciations: Record<string, string>, options?: AutoPronounceOptions): Promise<string>;
