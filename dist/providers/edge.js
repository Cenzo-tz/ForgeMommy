"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EdgeTtsProvider = void 0;
exports.createProvider = createProvider;
const fs_1 = require("fs");
const os_1 = require("os");
const path_1 = require("path");
const crypto_1 = require("crypto");
/**
 * Edge TTS provider (free default).
 *
 * Uses Microsoft Edge's online read-aloud service through the unofficial
 * `node-edge-tts` package. No API key, but it is unofficial and can break
 * if Microsoft changes the service — that is exactly why it sits behind the
 * ITtsProvider interface. Swap in voicevox / elevenlabs / openai later
 * without touching the rest of ForgeMommy.
 */
class EdgeTtsProvider {
    proxy;
    name = "edge";
    constructor(proxy) {
        this.proxy = proxy;
    }
    async synthesize(text, voice, rate) {
        let EdgeTTS;
        try {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            EdgeTTS = require("node-edge-tts").EdgeTTS;
        }
        catch {
            throw new Error("ForgeMommy: node-edge-tts is not installed. Run: npm install node-edge-tts");
        }
        const lang = voice.split("-").slice(0, 2).join("-") || "en-US";
        const ratePct = Math.round((rate - 1) * 100);
        const tts = new EdgeTTS({
            voice,
            lang,
            outputFormat: "audio-24khz-48kbitrate-mono-mp3",
            rate: ratePct === 0 ? "default" : `${ratePct > 0 ? "+" : ""}${ratePct}%`,
            proxy: this.proxy ?? process.env.HTTPS_PROXY ?? process.env.https_proxy ?? undefined,
            timeout: 20000,
        });
        const file = (0, path_1.join)((0, os_1.tmpdir)(), `forgemommy-${(0, crypto_1.randomUUID)()}.mp3`);
        try {
            await tts.ttsPromise(text, file);
            const buffer = await fs_1.promises.readFile(file);
            if (!buffer.length)
                throw new Error("Edge TTS returned empty audio");
            return buffer;
        }
        finally {
            fs_1.promises.unlink(file).catch(() => undefined);
        }
    }
}
exports.EdgeTtsProvider = EdgeTtsProvider;
function createProvider(name, proxy) {
    switch (name.toLowerCase()) {
        case "edge":
            return new EdgeTtsProvider(proxy);
        default:
            throw new Error(`ForgeMommy: unknown TTS provider "${name}". v1 ships "edge"; ` +
                `pass a custom provider instance for voicevox/elevenlabs/openai.`);
    }
}
