"use strict";
/**
 * Name handling for arbitrary usernames.
 *
 * Every ForgeMommy function speaks whatever name it is given — a raw string,
 * a username, a display name, a mention, or a user ID resolved by the caller.
 * Nothing is hardcoded to one person. Pronunciation overrides are a generic
 * per-name map the bot owner can extend, e.g. { Cenzo: "Sen-zo" } because
 * TTS otherwise reads "Cenzo" as "Zenco".
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseMentionOrId = parseMentionOrId;
exports.sanitizeName = sanitizeName;
exports.applyPronunciations = applyPronunciations;
exports.spokenName = spokenName;
exports.applyPronunciationsToText = applyPronunciationsToText;
const MENTION_RE = /^<@!?(\d{17,20})>$/;
const SNOWFLAKE_RE = /^\d{17,20}$/;
function parseMentionOrId(input) {
    const trimmed = input.trim();
    const mention = trimmed.match(MENTION_RE);
    if (mention)
        return mention[1];
    if (SNOWFLAKE_RE.test(trimmed))
        return trimmed;
    return null;
}
/**
 * Strip emoji, symbols and decorations from a username so TTS can read it.
 * "✧･ﾟAlex_99･ﾟ✧" -> "Alex 99", "xX_Dragon_Xx" -> "Dragon",
 * "🎀sophia🎀" -> "sophia". Falls back to "sweetie" if nothing speakable remains.
 */
function sanitizeName(raw, fallback = "sweetie") {
    if (!raw)
        return fallback;
    let name = raw
        // Remove Discord custom emoji markup and mentions
        .replace(/<a?:\w+:\d+>/g, " ")
        .replace(/<@!?\d+>/g, " ")
        // Keep letters (any language), numbers, spaces, hyphens, apostrophes.
        // Modifier letters (decorations like ﾟ) are stripped first.
        .replace(/\p{Lm}+/gu, " ")
        .replace(/[^\p{L}\p{N}\s'-]+/gu, " ")
        .replace(/[_]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    // Drop common username wrappers like "xX ... Xx"
    name = name.replace(/^x+\s+/i, "").replace(/\s+x+$/i, "").trim();
    if (!name || !/\p{L}/u.test(name))
        return fallback;
    // TTS reads ALL-CAPS names letter by letter sometimes; title-case shouty names
    if (name === name.toUpperCase() && name.length > 3) {
        name = name.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
    }
    return name.slice(0, 40);
}
/**
 * Apply pronunciation overrides to a name (case-insensitive, whole-name or
 * whole-word match). Overrides are keyed by the name as written by the owner.
 */
function applyPronunciations(name, pronunciations) {
    let result = name;
    for (const [written, spoken] of Object.entries(pronunciations)) {
        if (!written || !spoken)
            continue;
        const escaped = written.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        result = result.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, "gi"), `$1${spoken}`);
    }
    return result;
}
/** Full pipeline: raw input name -> text mommy actually says. */
function spokenName(raw, pronunciations) {
    return applyPronunciations(sanitizeName(raw), pronunciations);
}
/** Apply pronunciation overrides inside free text ($mommySay). */
function applyPronunciationsToText(text, pronunciations) {
    let result = text;
    for (const [written, spoken] of Object.entries(pronunciations)) {
        if (!written || !spoken)
            continue;
        const escaped = written.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        result = result.replace(new RegExp(`\\b${escaped}\\b`, "gi"), spoken);
    }
    return result;
}
