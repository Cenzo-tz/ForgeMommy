import { buildVoiceNote, resolveFfmpegPath } from "./audio"
import { AudioCache } from "./cache"
import { isMode, pickLine } from "./lines"
import { applyPronunciationsToText, parseMentionOrId } from "./names"
import { autoSpokenName } from "./pronounce"
import { isJapaneseVoice, respellingToKatakana } from "./katakana"
import { createProvider } from "./providers/edge"
import { IForgeMommyOptions, ITtsProvider, MommyMode, PhraseKey, SpeakResult } from "./types"
import { sendVoiceNote } from "./voiceNote"

export interface SpeakContext {
    client: any
    channelId: string
    guildId?: string | null
    /** Display name of the command author, used when no name is passed. */
    authorName?: string
}

const PHRASE_STYLE: Partial<Record<PhraseKey, { pitch?: number; volume?: number; sfx?: "slipper" | "headpat" | "alarm" }>> = {
    slipper: { sfx: "slipper" },
    headpat: { sfx: "headpat" },
    wakeUp: { sfx: "alarm", volume: 1.15 },
    tuckIn: { pitch: 0.92, volume: 0.8 },
    araAra: { pitch: 1.05 },
}

/**
 * Core ForgeMommy service: turns a phrase + ANY custom name into a native
 * Discord voice note. Names are never hardcoded — pass "Alex", a username,
 * a display name, a mention or a user ID and mommy says that name.
 */
export class MommyService {
    mode: MommyMode
    pronunciations: Record<string, string>
    private provider: ITtsProvider
    private voice: string
    private pitch: number
    private rate: number
    private cooldownMs: number
    private maxSayLength: number
    private ffmpeg: string
    private cache: AudioCache
    private autoPronounce: boolean
    private pronunciationFetch?: typeof fetch
    private lastSent = new Map<string, number>()
    private scoldCounts = new Map<string, number>()

    constructor(options: IForgeMommyOptions = {}) {
        this.mode = options.mode && isMode(options.mode) ? options.mode : "sweet"
        this.pronunciations = { ...(options.pronunciations ?? {}) }
        this.provider = options.provider ?? createProvider(options.voice?.provider ?? "edge", options.voice?.proxy)
        this.voice = options.voice?.voice ?? "ja-JP-NanamiNeural"
        this.pitch = options.voice?.pitch ?? 1.08
        this.rate = options.voice?.rate ?? 0.95
        this.cooldownMs = (options.cooldown ?? 10) * 1000
        this.maxSayLength = options.maxSayLength ?? 200
        this.ffmpeg = resolveFfmpegPath(options.ffmpegPath)
        this.cache = new AudioCache(options.cacheSize ?? 100)
        this.autoPronounce = options.autoPronounce ?? true
        this.pronunciationFetch = options.pronunciationFetch
    }

    setMode(mode: string): boolean {
        if (!isMode(mode)) return false
        this.mode = mode.toLowerCase() as MommyMode
        return true
    }

    setPronunciation(name: string, phonetic: string): void {
        this.pronunciations[name] = phonetic
    }

    /**
     * Resolve a raw name argument (name / mention / user ID / empty) to the
     * spoken name. Manual pronunciations win; otherwise mommy looks the name
     * up online (cached) and falls back to heuristic respelling, so owners
     * rarely need $mommyPronounce at all. With a Japanese voice the name is
     * returned in katakana (センゾ), which she pronounces exactly as written.
     */
    async resolveSpokenName(ctx: SpeakContext, rawName?: string): Promise<string> {
        const opts = { autoPronounce: this.autoPronounce, fetchFn: this.pronunciationFetch, voice: this.voice }
        const raw = (rawName ?? "").trim()
        if (!raw) return autoSpokenName(ctx.authorName ?? "", this.pronunciations, opts)
        const id = parseMentionOrId(raw)
        if (id) {
            const resolved = await this.lookupDisplayName(ctx, id)
            if (resolved) return autoSpokenName(resolved, this.pronunciations, opts)
            return autoSpokenName(ctx.authorName ?? "", this.pronunciations, opts)
        }
        return autoSpokenName(raw, this.pronunciations, opts)
    }

    private async lookupDisplayName(ctx: SpeakContext, userId: string): Promise<string | null> {
        try {
            const guild = ctx.guildId ? ctx.client?.guilds?.cache?.get(ctx.guildId) : null
            const member = guild?.members?.cache?.get(userId)
                ?? (await guild?.members?.fetch?.(userId).catch(() => null))
            if (member?.displayName) return member.displayName
            const user = ctx.client?.users?.cache?.get(userId)
                ?? (await ctx.client?.users?.fetch?.(userId).catch(() => null))
            return user?.displayName ?? user?.username ?? null
        } catch {
            return null
        }
    }

    private checkCooldown(channelId: string): number {
        if (!this.cooldownMs) return 0
        const now = Date.now()
        const last = this.lastSent.get(channelId) ?? 0
        const remaining = this.cooldownMs - (now - last)
        return remaining > 0 ? Math.ceil(remaining / 1000) : 0
    }

    /** Speak a built-in phrase for a custom name. */
    async speakPhrase(ctx: SpeakContext, phrase: PhraseKey, rawName?: string, reason?: string): Promise<SpeakResult> {
        const name = await this.resolveSpokenName(ctx, rawName)
        let text = pickLine(this.mode, phrase, name, reason)
        if (phrase === "scold") {
            const key = `${ctx.guildId ?? "dm"}:${name.toLowerCase()}`
            const count = (this.scoldCounts.get(key) ?? 0) + 1
            this.scoldCounts.set(key, count)
            if (count >= 3) text += ` This is the ${count}th time, ${name}. Mommy is counting.`
        }
        const style = PHRASE_STYLE[phrase] ?? {}
        return this.speakText(ctx, text, {
            pitch: this.pitch * (style.pitch ?? 1),
            volume: style.volume ?? 1,
            sfx: style.sfx,
        })
    }

    /** Speak arbitrary text ($mommySay), with pronunciation overrides applied. */
    async say(ctx: SpeakContext, text: string): Promise<SpeakResult> {
        // Japanese voice: manual Latin respellings become katakana so she
        // pronounces them exactly; katakana overrides pass through as-is.
        const pronunciations = isJapaneseVoice(this.voice)
            ? Object.fromEntries(Object.entries(this.pronunciations).map(([k, v]) => [k, respellingToKatakana(v)]))
            : this.pronunciations
        const clean = applyPronunciationsToText(text.trim().slice(0, this.maxSayLength), pronunciations)
        if (!clean) return { ok: false, spokenText: "", error: "nothing to say" }
        return this.speakText(ctx, clean, { pitch: this.pitch, volume: 1 })
    }

    private async speakText(
        ctx: SpeakContext,
        text: string,
        style: { pitch: number; volume: number; sfx?: "slipper" | "headpat" | "alarm" }
    ): Promise<SpeakResult> {
        const wait = this.checkCooldown(ctx.channelId)
        if (wait > 0) return { ok: false, spokenText: text, error: `cooldown: mommy needs ${wait}s` }
        try {
            // Cache key includes the exact spoken text (name included) + voice settings
            const key = AudioCache.key([this.provider.name, this.voice, this.rate, this.mode, text, style.pitch, style.volume, style.sfx ?? ""])
            let audio = this.cache.get(key)
            if (!audio) {
                const ttsAudio = await this.provider.synthesize(text, this.voice, this.rate)
                audio = await buildVoiceNote(this.ffmpeg, ttsAudio, style)
                this.cache.set(key, audio)
            }
            const outcome = await sendVoiceNote(ctx.client, ctx.channelId, audio)
            this.lastSent.set(ctx.channelId, Date.now())
            return { ok: true, messageId: outcome.messageId, fallback: outcome.fallback, spokenText: text }
        } catch (err: any) {
            return { ok: false, spokenText: text, error: err?.message ?? String(err) }
        }
    }
}
