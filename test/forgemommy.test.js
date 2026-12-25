const { test } = require("node:test")
const assert = require("node:assert")
const fs = require("fs")
const path = require("path")

const { ForgeMommy, sanitizeName, spokenName } = require("../dist")
const { MommyService } = require("../dist/mommy")
const { buildVoiceNote, waveformFromPcm, resolveFfmpegPath } = require("../dist/audio")
const { sendVoiceNote, IS_VOICE_MESSAGE } = require("../dist/voiceNote")

/** Tiny WAV (sine) the mock TTS returns; ffmpeg decodes it like real TTS audio. */
function sineWav(seconds = 0.6, freq = 440) {
    const rate = 24000
    const samples = Math.floor(rate * seconds)
    const data = Buffer.alloc(samples * 2)
    for (let i = 0; i < samples; i++) {
        data.writeInt16LE(Math.round(Math.sin(2 * Math.PI * freq * i / rate) * 12000), i * 2)
    }
    const header = Buffer.alloc(44)
    header.write("RIFF", 0); header.writeUInt32LE(36 + data.length, 4); header.write("WAVE", 8)
    header.write("fmt ", 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20)
    header.writeUInt16LE(1, 22); header.writeUInt32LE(rate, 24); header.writeUInt32LE(rate * 2, 28)
    header.writeUInt16LE(2, 32); header.writeUInt16LE(16, 34)
    header.write("data", 36); header.writeUInt32LE(data.length, 40)
    return Buffer.concat([header, data])
}

function mockProvider() {
    const calls = []
    return {
        name: "mock",
        calls,
        async synthesize(text) {
            calls.push(text)
            return sineWav()
        },
    }
}

function mockClient() {
    const sent = []
    const channel = {
        id: "111111111111111111",
        async send(payload) {
            sent.push(payload)
            return { id: "999999999999999999" }
        },
    }
    return {
        token: null,
        sent,
        channels: { cache: new Map([[channel.id, channel]]), fetch: async () => channel },
        guilds: { cache: new Map() },
        users: { cache: new Map(), fetch: async () => null },
    }
}

function ctx(client, authorName = "Alex") {
    return { client, channelId: "111111111111111111", guildId: "222222222222222222", authorName }
}

test("sanitizeName strips decorations from arbitrary usernames", () => {
    assert.strictEqual(sanitizeName("✧･ﾟAlex_99･ﾟ✧"), "Alex 99")
    assert.strictEqual(sanitizeName("🎀sophia🎀"), "sophia")
    assert.strictEqual(sanitizeName("xX_Dragon_Xx"), "Dragon")
    assert.strictEqual(sanitizeName("🎀🎀🎀"), "sweetie")
    assert.strictEqual(sanitizeName(""), "sweetie")
})

test("pronunciation overrides are a generic per-name map", () => {
    const map = { Cenzo: "Sen-zo", Alex: "Ah-lex" }
    assert.strictEqual(spokenName("Cenzo", map), "Sen-zo")
    assert.strictEqual(spokenName("alex", map), "Ah-lex")
    assert.strictEqual(spokenName("Sophia", map), "Sophia")
})

test("mommy speaks ANY custom name passed in (two different names)", async () => {
    const provider = mockProvider()
    const mommy = new MommyService({ provider, cooldown: 0, autoPronounce: false, voice: { voice: "en-US-AriaNeural" }, pronunciations: { Cenzo: "Sen-zo" } })
    const client = mockClient()

    const a = await mommy.speakPhrase(ctx(client), "goodBoy", "Alex")
    const b = await mommy.speakPhrase(ctx(client), "goodBoy", "Sophia")
    const c = await mommy.speakPhrase(ctx(client), "goodBoy", "Cenzo")

    assert.ok(a.ok && b.ok && c.ok)
    assert.match(provider.calls[0], /Alex/)
    assert.doesNotMatch(provider.calls[0], /Sophia|Cenzo|Sen-zo/)
    assert.match(provider.calls[1], /Sophia/)
    assert.doesNotMatch(provider.calls[1], /Alex/)
    assert.match(provider.calls[2], /Sen-zo/)
    assert.doesNotMatch(provider.calls[2], /Cenzo/)
    // Voice notes were actually sent as OGG audio
    assert.strictEqual(client.sent.length, 3)
    assert.strictEqual(client.sent[0].files[0].attachment.subarray(0, 4).toString(), "OggS")
})

test("cache key includes the spoken name; repeats skip TTS", async () => {
    const provider = mockProvider()
    const mommy = new MommyService({ provider, cooldown: 0, autoPronounce: false })
    const client = mockClient()
    // Force deterministic line choice by using mommySay (exact text)
    await mommy.say(ctx(client), "Good boy Alex")
    await mommy.say(ctx(client), "Good boy Alex")
    await mommy.say(ctx(client), "Good boy Sophia")
    assert.strictEqual(provider.calls.length, 2)
})

test("cooldown blocks spam per channel", async () => {
    const provider = mockProvider()
    const mommy = new MommyService({ provider, cooldown: 60, autoPronounce: false })
    const client = mockClient()
    const first = await mommy.speakPhrase(ctx(client), "araAra", "Alex")
    const second = await mommy.speakPhrase(ctx(client), "araAra", "Alex")
    assert.ok(first.ok)
    assert.ok(!second.ok)
    assert.match(second.error, /cooldown/)
})

test("mode switching changes the line pack", async () => {
    const provider = mockProvider()
    const mommy = new MommyService({ provider, cooldown: 0, autoPronounce: false, voice: { voice: "en-US-AriaNeural" } })
    assert.ok(mommy.setMode("desi"))
    assert.ok(!mommy.setMode("nonsense"))
    const client = mockClient()
    const res = await mommy.speakPhrase(ctx(client), "didYouEat", "Alex")
    assert.ok(res.ok)
    assert.match(res.spokenText, /Alex/)
    assert.match(res.spokenText, /khana|beta/i)
})

test("buildVoiceNote produces real ogg + waveform + duration", async () => {
    const audio = await buildVoiceNote(resolveFfmpegPath(), sineWav(1), { pitch: 1.15, sfx: "headpat" })
    assert.strictEqual(audio.ogg.subarray(0, 4).toString(), "OggS")
    assert.ok(audio.durationSecs > 1.2 && audio.durationSecs < 1.6, `duration ${audio.durationSecs}`)
    const wave = Buffer.from(audio.waveform, "base64")
    assert.ok(wave.length > 0 && wave.length <= 256)
    assert.ok(Math.max(...wave) > 100)
})

test("waveformFromPcm handles silence and short audio", () => {
    assert.ok(Buffer.from(waveformFromPcm(Buffer.alloc(0)), "base64").length >= 1)
    assert.ok(Buffer.from(waveformFromPcm(Buffer.alloc(200)), "base64").length <= 256)
})

test("sendVoiceNote uses the Discord voice-message API flow", async () => {
    const requests = []
    const fakeFetch = async (url, opts) => {
        requests.push({ url, opts })
        if (url.endsWith("/attachments")) {
            return { ok: true, json: async () => ({ attachments: [{ upload_url: "https://upload.example/x", upload_filename: "abc/voice-message.ogg" }] }) }
        }
        if (url === "https://upload.example/x") return { ok: true, json: async () => ({}) }
        return { ok: true, json: async () => ({ id: "555555555555555555" }) }
    }
    const audio = await buildVoiceNote(resolveFfmpegPath(), sineWav(0.5), {})
    const outcome = await sendVoiceNote({ token: "fake-token" }, "111111111111111111", audio, fakeFetch)
    assert.strictEqual(outcome.fallback, false)
    assert.strictEqual(outcome.messageId, "555555555555555555")
    const post = JSON.parse(requests[2].opts.body)
    assert.strictEqual(post.flags, IS_VOICE_MESSAGE)
    assert.strictEqual(post.attachments[0].uploaded_filename, "abc/voice-message.ogg")
    assert.ok(post.attachments[0].duration_secs > 0)
    assert.ok(Buffer.from(post.attachments[0].waveform, "base64").length <= 256)
    assert.strictEqual(post.content, undefined)
})

test("extension class + all 14 native functions load", () => {
    const ext = new ForgeMommy({ pronunciations: { Cenzo: "Sen-zo" } })
    assert.strictEqual(ext.name, "@cenzo-tz/forgemommy")
    assert.ok(ext.version)
    const files = fs.readdirSync(path.join(__dirname, "..", "dist", "native")).filter((f) => f.endsWith(".js"))
    assert.strictEqual(files.length, 14)
    const names = files.map((f) => require(path.join(__dirname, "..", "dist", "native", f)).default.name).sort()
    assert.deepStrictEqual(names, [
        "$mommyAraAra", "$mommyBecauseISaidSo", "$mommyDidYouEat", "$mommyDisappointed",
        "$mommyGoodBoy", "$mommyGoodGirl", "$mommyHeadpat", "$mommyMode",
        "$mommyPronounce", "$mommySay", "$mommyScold", "$mommySlipper",
        "$mommyTuckIn", "$mommyWakeUp",
    ])
})

// --- Automatic pronunciation (mocked fetch, no live network) ---

const { autoSpokenName, heuristicRespell, clearPronunciationCache } = require("../dist/pronounce")

function mockFetch(routes) {
    const calls = []
    const fn = async (url, opts) => {
        calls.push(url)
        for (const [match, handler] of routes) {
            if (url.includes(match)) return handler(url, opts)
        }
        return { ok: false, status: 404, json: async () => ({}) }
    }
    fn.calls = calls
    return fn
}

const datamuse = (word, pron) => ({
    ok: true,
    json: async () => [{ word, tags: [`pron:${pron}`] }],
})

test("auto pronunciation: manual override wins over online lookup", async () => {
    clearPronunciationCache()
    const fetchFn = mockFetch([["datamuse", () => datamuse("alex", "AE1 L AH0 K S")]])
    const spoken = await autoSpokenName("Alex", { Alex: "Ah-lex" }, { fetchFn })
    assert.strictEqual(spoken, "Ah-lex")
    assert.strictEqual(fetchFn.calls.length, 0)
})

test("auto pronunciation: online ARPAbet converted to respelling", async () => {
    clearPronunciationCache()
    const fetchFn = mockFetch([["datamuse", () => datamuse("sophia", "S OW0 F IY1 AH0")]])
    assert.strictEqual(await autoSpokenName("Sophia", {}, { fetchFn }), "Soh-fee-uh")
})

test("auto pronunciation: dictionaryapi IPA fallback", async () => {
    clearPronunciationCache()
    const fetchFn = mockFetch([
        ["datamuse", () => ({ ok: true, json: async () => [] })],
        ["dictionaryapi", () => ({ ok: true, json: async () => [{ phonetic: "/\u02c8\u0283\u00e6do\u028a/" }] })],
    ])
    assert.strictEqual(await autoSpokenName("Shadow", {}, { fetchFn }), "Sha-doh")
})

test("auto pronunciation: dictionary miss falls back to heuristic (Cenzo -> Sen-zo)", async () => {
    clearPronunciationCache()
    const fetchFn = mockFetch([
        ["datamuse", () => ({ ok: true, json: async () => [{ word: "cento", tags: ["pron:S EH1 N T OW0"] }] })],
        ["dictionaryapi", () => ({ ok: false, status: 404, json: async () => ({}) })],
    ])
    assert.strictEqual(await autoSpokenName("Cenzo", {}, { fetchFn }), "Sen-zo")
    assert.strictEqual(heuristicRespell("Cenzo"), "Sen-zo")
    assert.strictEqual(heuristicRespell("Ulquiorra"), "Ul-kwi-o-ra")
})

test("auto pronunciation: timeout falls back to heuristic, never hangs", async () => {
    clearPronunciationCache()
    const fetchFn = (url, opts) => new Promise((_, reject) => {
        opts.signal.addEventListener("abort", () => reject(new Error("aborted")))
    })
    const started = Date.now()
    const spoken = await autoSpokenName("Cenzo", {}, { fetchFn, timeoutMs: 50 })
    assert.strictEqual(spoken, "Sen-zo")
    assert.ok(Date.now() - started < 1000)
})

test("auto pronunciation: cache avoids a second fetch (positive + negative)", async () => {
    clearPronunciationCache()
    const fetchFn = mockFetch([
        ["sp=alex", () => datamuse("alex", "AE1 L AH0 K S")],
        ["datamuse", () => ({ ok: true, json: async () => [] })],
        ["dictionaryapi", () => ({ ok: false, status: 404, json: async () => ({}) })],
    ])
    assert.strictEqual(await autoSpokenName("Alex", {}, { fetchFn }), "A-luhks")
    const afterFirst = fetchFn.calls.length
    assert.strictEqual(await autoSpokenName("Alex", {}, { fetchFn }), "A-luhks")
    assert.strictEqual(fetchFn.calls.length, afterFirst)
    // Negative cache: invented name looked up once, then heuristic from cache
    assert.strictEqual(await autoSpokenName("Cenzo", {}, { fetchFn }), "Sen-zo")
    const afterCenzo = fetchFn.calls.length
    assert.strictEqual(await autoSpokenName("Cenzo", {}, { fetchFn }), "Sen-zo")
    assert.strictEqual(fetchFn.calls.length, afterCenzo)
})

test("auto pronunciation: camelCase and digits in usernames", async () => {
    clearPronunciationCache()
    const fetchFn = mockFetch([
        ["sp=shadow", () => datamuse("shadow", "SH AE1 D OW0")],
        ["sp=fox", () => datamuse("fox", "F AA1 K S")],
    ])
    assert.strictEqual(await autoSpokenName("ShadowFox99", {}, { fetchFn }), "Sha-doh Fahks")
})

// --- Katakana hard fix (Japanese voice pronounces katakana exactly) ---

const { arpabetToKatakana, ipaToKatakana, heuristicKatakana, respellingToKatakana, isJapaneseVoice } = require("../dist/katakana")

test("katakana: converter cases (clusters, geminates, nasal coda, diphthongs)", () => {
    assert.strictEqual(heuristicKatakana("Cenzo"), "センゾ")
    assert.strictEqual(arpabetToKatakana("AE1 L AH0 K S"), "アレックス")
    assert.strictEqual(arpabetToKatakana("S OW0 F IY1 AH0"), "ソフィア")
    assert.strictEqual(arpabetToKatakana("SH AE1 D OW0"), "シャドウ")
    assert.strictEqual(arpabetToKatakana("Y AA1 G"), "ヨグ")
    assert.strictEqual(heuristicKatakana("Ulquiorra"), "ウルキオラ")
    assert.strictEqual(ipaToKatakana("/\u02c8\u0283\u00e6do\u028a/"), "シャドウ")
    assert.strictEqual(respellingToKatakana("Sen-zo"), "センゾ")
    assert.strictEqual(respellingToKatakana("センゾ"), "センゾ") // katakana passes through
    assert.ok(isJapaneseVoice("ja-JP-NanamiNeural"))
    assert.ok(!isJapaneseVoice("en-US-AriaNeural"))
})

test("katakana: Japanese voice speaks names in katakana, English voice keeps respelling", async () => {
    clearPronunciationCache()
    const fetchFn = mockFetch([
        ["sp=alex", () => datamuse("alex", "AE1 L AH0 K S")],
        ["sp=sophia", () => datamuse("sophia", "S OW0 F IY1 AH0")],
        ["datamuse", () => ({ ok: true, json: async () => [] })],
        ["dictionaryapi", () => ({ ok: false, status: 404, json: async () => ({}) })],
    ])
    const ja = { fetchFn, voice: "ja-JP-NanamiNeural" }
    assert.strictEqual(await autoSpokenName("Cenzo", {}, ja), "センゾ")
    assert.strictEqual(await autoSpokenName("Alex", {}, ja), "アレックス")
    assert.strictEqual(await autoSpokenName("Sophia", {}, ja), "ソフィア")
    assert.strictEqual(await autoSpokenName("Ulquiorra", {}, ja), "ウルキオラ")
    // Same cache, English voice: Latin respelling unchanged
    assert.strictEqual(await autoSpokenName("Alex", {}, { fetchFn, voice: "en-US-AriaNeural" }), "A-luhks")
    assert.strictEqual(await autoSpokenName("Cenzo", {}, { fetchFn, voice: "en-US-AriaNeural" }), "Sen-zo")
})

test("katakana: manual override wins and converts; katakana override as-is", async () => {
    clearPronunciationCache()
    const fetchFn = mockFetch([["datamuse", () => datamuse("alex", "AE1 L AH0 K S")]])
    const ja = { fetchFn, voice: "ja-JP-NanamiNeural" }
    assert.strictEqual(await autoSpokenName("Alex", { Alex: "Ah-lex" }, ja), "アレックス")
    assert.strictEqual(await autoSpokenName("Cenzo", { Cenzo: "センゾ" }, ja), "センゾ")
    assert.strictEqual(await autoSpokenName("Cenzo", { Cenzo: "Sen-zo" }, ja), "センゾ")
    assert.strictEqual(fetchFn.calls.length, 0)
})

test("katakana: MommyService default Japanese voice embeds katakana name in English phrase", async () => {
    const provider = mockProvider()
    const mommy = new MommyService({ provider, cooldown: 0, autoPronounce: false, pronunciations: { Cenzo: "Sen-zo" } })
    const client = mockClient()
    const res = await mommy.speakPhrase(ctx(client), "goodBoy", "Cenzo")
    assert.ok(res.ok)
    assert.match(provider.calls[0], /センゾ/)
    assert.doesNotMatch(provider.calls[0], /Sen-zo|Cenzo/)
    // $mommySay manual override also converts for the Japanese voice
    await mommy.say(ctx(client), "Good boy Cenzo")
    assert.match(provider.calls[1], /センゾ/)
})
