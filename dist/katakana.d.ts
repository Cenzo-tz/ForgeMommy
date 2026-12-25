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
/** True when a voice id is Japanese, e.g. "ja-JP-NanamiNeural". */
export declare function isJapaneseVoice(voice?: string | null): boolean;
/**
 * Phoneme inventory (strings):
 * vowels: a i u e o, long: a: i: u: e: o:, diphthongs: ai au oi ei ou
 * consonants: b ch d dh f g h j k kw gw l m n ng p r s sh t th ts v w y z zh
 */
export type Phoneme = string;
/** Convert a phoneme sequence to katakana, loanword-style. */
export declare function phonemesToKatakana(phonemes: Phoneme[]): string;
export declare function arpabetToPhonemes(arpabet: string): Phoneme[] | null;
export declare function arpabetToKatakana(arpabet: string): string | null;
export declare function ipaToPhonemes(ipa: string): Phoneme[] | null;
export declare function ipaToKatakana(ipa: string): string | null;
export declare function heuristicPhonemes(token: string): Phoneme[] | null;
export declare function heuristicKatakana(token: string): string | null;
export declare function respellingToKatakana(text: string): string;
