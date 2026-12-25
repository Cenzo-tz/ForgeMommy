export type MommyMode = "sweet" | "strict" | "dramatic" | "genz" | "desi";
export type PhraseKey = "goodBoy" | "goodGirl" | "araAra" | "scold" | "disappointed" | "slipper" | "didYouEat" | "tuckIn" | "wakeUp" | "becauseISaidSo" | "headpat";
export interface IVoiceOptions {
    /** TTS provider name. Only "edge" ships in v1; the interface is open for voicevox/elevenlabs/openai. */
    provider?: string;
    /** Provider voice id. Default: "ja-JP-NanamiNeural" (Japanese anime mommy voice). */
    voice?: string;
    /** Pitch multiplier applied with ffmpeg. 1 = normal, 1.08 = gently sweeter. Default 1.08 (gentler than the original 1.15 so words stay understandable). */
    pitch?: number;
    /** Speaking rate multiplier. Default 0.95 (slightly slower, clearer delivery). */
    rate?: number;
    /** Optional HTTP proxy for the TTS service. Defaults to HTTPS_PROXY/https_proxy env. */
    proxy?: string;
}
export interface IForgeMommyOptions {
    voice?: IVoiceOptions;
    /**
     * Optional manual pronunciation overrides, applied to ANY name passed to
     * a function and always winning over automatic lookup.
     * Example: { Cenzo: "Sen-zo" } (or katakana: { Cenzo: "センゾ" }).
     * With a Japanese voice, Latin respellings are converted to katakana.
     * Rarely needed — see autoPronounce.
     */
    pronunciations?: Record<string, string>;
    /**
     * Automatically look up how to pronounce names online (Datamuse +
     * dictionaryapi.dev, free, no key, cached), with heuristic respelling
     * for invented usernames (Cenzo -> Sen-zo). With a Japanese voice the
     * name is spoken in katakana (Cenzo -> センゾ, Alex -> アレックス),
     * which she pronounces exactly as written. Default true.
     * Set false for manual pronunciations only / fully offline bots.
     */
    autoPronounce?: boolean;
    /** Injectable fetch for pronunciation lookup (tests/custom env). Defaults to global fetch. */
    pronunciationFetch?: typeof fetch;
    /** Personality / reply pack. Default "sweet". */
    mode?: MommyMode;
    /** Delivery method. v1 ships "note" (native Discord voice notes); "vc" is planned. */
    delivery?: "note";
    /** Cooldown in seconds per channel. Default 10. Set 0 to disable. */
    cooldown?: number;
    /** Max characters for $mommySay. Default 200. */
    maxSayLength?: number;
    /** Max cached voice notes kept in memory. Default 100. */
    cacheSize?: number;
    /** Path to ffmpeg binary. Defaults to FFMPEG_PATH, then bundled ffmpeg-static, then "ffmpeg". */
    ffmpegPath?: string;
    /** Custom TTS provider instance (overrides voice.provider). */
    provider?: ITtsProvider;
}
export interface ITtsProvider {
    name: string;
    /** Synthesize text to an audio buffer (mp3/wav/ogg — anything ffmpeg can decode). */
    synthesize(text: string, voice: string, rate: number): Promise<Buffer>;
}
export interface VoiceNoteAudio {
    /** OGG/Opus bytes ready to upload. */
    ogg: Buffer;
    durationSecs: number;
    /** Base64 waveform, <= 256 samples, computed from the real audio. */
    waveform: string;
}
export interface SpeakResult {
    ok: boolean;
    /** Discord message id of the voice note, when sent. */
    messageId?: string;
    /** True when Discord rejected the voice-note format and a plain audio file was sent instead. */
    fallback?: boolean;
    /** The exact text that was spoken (after name sanitization + pronunciations). */
    spokenText: string;
    error?: string;
}
