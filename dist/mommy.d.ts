import { IForgeMommyOptions, MommyMode, PhraseKey, SpeakResult } from "./types";
export interface SpeakContext {
    client: any;
    channelId: string;
    guildId?: string | null;
    /** Display name of the command author, used when no name is passed. */
    authorName?: string;
}
/**
 * Core ForgeMommy service: turns a phrase + ANY custom name into a native
 * Discord voice note. Names are never hardcoded — pass "Alex", a username,
 * a display name, a mention or a user ID and mommy says that name.
 */
export declare class MommyService {
    mode: MommyMode;
    pronunciations: Record<string, string>;
    private provider;
    private voice;
    private pitch;
    private rate;
    private cooldownMs;
    private maxSayLength;
    private ffmpeg;
    private cache;
    private autoPronounce;
    private pronunciationFetch?;
    private lastSent;
    private scoldCounts;
    constructor(options?: IForgeMommyOptions);
    setMode(mode: string): boolean;
    setPronunciation(name: string, phonetic: string): void;
    /**
     * Resolve a raw name argument (name / mention / user ID / empty) to the
     * spoken name. Manual pronunciations win; otherwise mommy looks the name
     * up online (cached) and falls back to heuristic respelling, so owners
     * rarely need $mommyPronounce at all. With a Japanese voice the name is
     * returned in katakana (センゾ), which she pronounces exactly as written.
     */
    resolveSpokenName(ctx: SpeakContext, rawName?: string): Promise<string>;
    private lookupDisplayName;
    private checkCooldown;
    /** Speak a built-in phrase for a custom name. */
    speakPhrase(ctx: SpeakContext, phrase: PhraseKey, rawName?: string, reason?: string): Promise<SpeakResult>;
    /** Speak arbitrary text ($mommySay), with pronunciation overrides applied. */
    say(ctx: SpeakContext, text: string): Promise<SpeakResult>;
    private speakText;
}
