import { promises as fs } from "fs"
import { tmpdir } from "os"
import { join } from "path"
import { randomUUID } from "crypto"
import { ITtsProvider } from "../types"

/**
 * Edge TTS provider (free default).
 *
 * Uses Microsoft Edge's online read-aloud service through the unofficial
 * `node-edge-tts` package. No API key, but it is unofficial and can break
 * if Microsoft changes the service — that is exactly why it sits behind the
 * ITtsProvider interface. Swap in voicevox / elevenlabs / openai later
 * without touching the rest of ForgeMommy.
 */
export class EdgeTtsProvider implements ITtsProvider {
    name = "edge"

    constructor(private proxy?: string) {}

    async synthesize(text: string, voice: string, rate: number): Promise<Buffer> {
        let EdgeTTS: any
        try {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            EdgeTTS = require("node-edge-tts").EdgeTTS
        } catch {
            throw new Error("ForgeMommy: node-edge-tts is not installed. Run: npm install node-edge-tts")
        }
        const lang = voice.split("-").slice(0, 2).join("-") || "ja-JP"
        const ratePct = Math.round((rate - 1) * 100)
        const tts = new EdgeTTS({
            voice,
            lang,
            outputFormat: "audio-24khz-48kbitrate-mono-mp3",
            rate: ratePct === 0 ? "default" : `${ratePct > 0 ? "+" : ""}${ratePct}%`,
            proxy: this.proxy ?? process.env.HTTPS_PROXY ?? process.env.https_proxy ?? undefined,
            timeout: 20000,
        })
        const file = join(tmpdir(), `forgemommy-${randomUUID()}.mp3`)
        try {
            await tts.ttsPromise(text, file)
            const buffer = await fs.readFile(file)
            if (!buffer.length) throw new Error("Edge TTS returned empty audio")
            return buffer
        } finally {
            fs.unlink(file).catch(() => undefined)
        }
    }
}

export function createProvider(name: string, proxy?: string): ITtsProvider {
    switch (name.toLowerCase()) {
        case "edge":
            return new EdgeTtsProvider(proxy)
        default:
            throw new Error(
                `ForgeMommy: unknown TTS provider "${name}". v1 ships "edge"; ` +
                `pass a custom provider instance for voicevox/elevenlabs/openai.`
            )
    }
}
