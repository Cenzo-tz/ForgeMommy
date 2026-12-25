"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MommyService = void 0;
const audio_1 = require("./audio");
const cache_1 = require("./cache");
const lines_1 = require("./lines");
const names_1 = require("./names");
const pronounce_1 = require("./pronounce");
const katakana_1 = require("./katakana");
const edge_1 = require("./providers/edge");
const voiceNote_1 = require("./voiceNote");
const PHRASE_STYLE = {
    slipper: { sfx: "slipper" },
    headpat: { sfx: "headpat" },
    wakeUp: { sfx: "alarm", volume: 1.15 },
    tuckIn: { pitch: 0.92, volume: 0.8 },
    araAra: { pitch: 1.05 },
};
/**
 * Core ForgeMommy service: turns a phrase + ANY custom name into a native
 * Discord voice note. Names are never hardcoded — pass "Alex", a username,
 * a display name, a mention or a user ID and mommy says that name.
 */
class MommyService {
    mode;
    pronunciations;
    provider;
    voice;
    pitch;
    rate;
    cooldownMs;
    maxSayLength;
    ffmpeg;
    cache;
    autoPronounce;
    pronunciationFetch;
    lastSent = new Map();
    scoldCounts = new Map();
    constructor(options = {}) {
        this.mode = options.mode && (0, lines_1.isMode)(options.mode) ? options.mode : "sweet";
        this.pronunciations = { ...(options.pronunciations ?? {}) };
        this.provider = options.provider ?? (0, edge_1.createProvider)(options.voice?.provider ?? "edge", options.voice?.proxy);
        this.voice = options.voice?.voice ?? "ja-JP-NanamiNeural";
        this.pitch = options.voice?.pitch ?? 1.08;
        this.rate = options.voice?.rate ?? 0.95;
        this.cooldownMs = (options.cooldown ?? 10) * 1000;
        this.maxSayLength = options.maxSayLength ?? 200;
        this.ffmpeg = (0, audio_1.resolveFfmpegPath)(options.ffmpegPath);
        this.cache = new cache_1.AudioCache(options.cacheSize ?? 100);
        this.autoPronounce = options.autoPronounce ?? true;
        this.pronunciationFetch = options.pronunciationFetch;
    }
    setMode(mode) {
        if (!(0, lines_1.isMode)(mode))
            return false;
        this.mode = mode.toLowerCase();
        return true;
    }
    setPronunciation(name, phonetic) {
        this.pronunciations[name] = phonetic;
    }
    /**
     * Resolve a raw name argument (name / mention / user ID / empty) to the
     * spoken name. Manual pronunciations win; otherwise mommy looks the name
     * up online (cached) and falls back to heuristic respelling, so owners
     * rarely need $mommyPronounce at all. With a Japanese voice the name is
     * returned in katakana (センゾ), which she pronounces exactly as written.
     */
    async resolveSpokenName(ctx, rawName) {
        const opts = { autoPronounce: this.autoPronounce, fetchFn: this.pronunciationFetch, voice: this.voice };
        const raw = (rawName ?? "").trim();
        if (!raw)
            return (0, pronounce_1.autoSpokenName)(ctx.authorName ?? "", this.pronunciations, opts);
        const id = (0, names_1.parseMentionOrId)(raw);
        if (id) {
            const resolved = await this.lookupDisplayName(ctx, id);
            if (resolved)
                return (0, pronounce_1.autoSpokenName)(resolved, this.pronunciations, opts);
            return (0, pronounce_1.autoSpokenName)(ctx.authorName ?? "", this.pronunciations, opts);
        }
        return (0, pronounce_1.autoSpokenName)(raw, this.pronunciations, opts);
    }
    async lookupDisplayName(ctx, userId) {
        try {
            const guild = ctx.guildId ? ctx.client?.guilds?.cache?.get(ctx.guildId) : null;
            const member = guild?.members?.cache?.get(userId)
                ?? (await guild?.members?.fetch?.(userId).catch(() => null));
            if (member?.displayName)
                return member.displayName;
            const user = ctx.client?.users?.cache?.get(userId)
                ?? (await ctx.client?.users?.fetch?.(userId).catch(() => null));
            return user?.displayName ?? user?.username ?? null;
        }
        catch {
            return null;
        }
    }
    checkCooldown(channelId) {
        if (!this.cooldownMs)
            return 0;
        const now = Date.now();
        const last = this.lastSent.get(channelId) ?? 0;
        const remaining = this.cooldownMs - (now - last);
        return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
    }
    /** Speak a built-in phrase for a custom name. */
    async speakPhrase(ctx, phrase, rawName, reason) {
        const name = await this.resolveSpokenName(ctx, rawName);
        let text = (0, lines_1.pickLine)(this.mode, phrase, name, reason);
        if (phrase === "scold") {
            const key = `${ctx.guildId ?? "dm"}:${name.toLowerCase()}`;
            const count = (this.scoldCounts.get(key) ?? 0) + 1;
            this.scoldCounts.set(key, count);
            if (count >= 3)
                text += ` This is the ${count}th time, ${name}. Mommy is counting.`;
        }
        const style = PHRASE_STYLE[phrase] ?? {};
        return this.speakText(ctx, text, {
            pitch: this.pitch * (style.pitch ?? 1),
            volume: style.volume ?? 1,
            sfx: style.sfx,
        });
    }
    /** Speak arbitrary text ($mommySay), with pronunciation overrides applied. */
    async say(ctx, text) {
        // Japanese voice: manual Latin respellings become katakana so she
        // pronounces them exactly; katakana overrides pass through as-is.
        const pronunciations = (0, katakana_1.isJapaneseVoice)(this.voice)
            ? Object.fromEntries(Object.entries(this.pronunciations).map(([k, v]) => [k, (0, katakana_1.respellingToKatakana)(v)]))
            : this.pronunciations;
        const clean = (0, names_1.applyPronunciationsToText)(text.trim().slice(0, this.maxSayLength), pronunciations);
        if (!clean)
            return { ok: false, spokenText: "", error: "nothing to say" };
        return this.speakText(ctx, clean, { pitch: this.pitch, volume: 1 });
    }
    async speakText(ctx, text, style) {
        const wait = this.checkCooldown(ctx.channelId);
        if (wait > 0)
            return { ok: false, spokenText: text, error: `cooldown: mommy needs ${wait}s` };
        try {
            // Cache key includes the exact spoken text (name included) + voice settings
            const key = cache_1.AudioCache.key([this.provider.name, this.voice, this.rate, this.mode, text, style.pitch, style.volume, style.sfx ?? ""]);
            let audio = this.cache.get(key);
            if (!audio) {
                const ttsAudio = await this.provider.synthesize(text, this.voice, this.rate);
                audio = await (0, audio_1.buildVoiceNote)(this.ffmpeg, ttsAudio, style);
                this.cache.set(key, audio);
            }
            const outcome = await (0, voiceNote_1.sendVoiceNote)(ctx.client, ctx.channelId, audio);
            this.lastSent.set(ctx.channelId, Date.now());
            return { ok: true, messageId: outcome.messageId, fallback: outcome.fallback, spokenText: text };
        }
        catch (err) {
            return { ok: false, spokenText: text, error: err?.message ?? String(err) };
        }
    }
}
exports.MommyService = MommyService;
