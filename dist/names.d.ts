/**
 * Name handling for arbitrary usernames.
 *
 * Every ForgeMommy function speaks whatever name it is given — a raw string,
 * a username, a display name, a mention, or a user ID resolved by the caller.
 * Nothing is hardcoded to one person. Pronunciation overrides are a generic
 * per-name map the bot owner can extend, e.g. { Cenzo: "Sen-zo" } because
 * TTS otherwise reads "Cenzo" as "Zenco".
 */
export declare function parseMentionOrId(input: string): string | null;
/**
 * Strip emoji, symbols and decorations from a username so TTS can read it.
 * "✧･ﾟAlex_99･ﾟ✧" -> "Alex 99", "xX_Dragon_Xx" -> "Dragon",
 * "🎀sophia🎀" -> "sophia". Falls back to "sweetie" if nothing speakable remains.
 */
export declare function sanitizeName(raw: string, fallback?: string): string;
/**
 * Apply pronunciation overrides to a name (case-insensitive, whole-name or
 * whole-word match). Overrides are keyed by the name as written by the owner.
 */
export declare function applyPronunciations(name: string, pronunciations: Record<string, string>): string;
/** Full pipeline: raw input name -> text mommy actually says. */
export declare function spokenName(raw: string, pronunciations: Record<string, string>): string;
/** Apply pronunciation overrides inside free text ($mommySay). */
export declare function applyPronunciationsToText(text: string, pronunciations: Record<string, string>): string;
