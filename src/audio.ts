import { spawn } from "child_process"
import { VoiceNoteAudio } from "./types"

export const SAMPLE_RATE = 48000

export function resolveFfmpegPath(configured?: string): string {
    if (configured) return configured
    if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH
    try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const bundled = require("ffmpeg-static")
        if (typeof bundled === "string" && bundled) return bundled
    } catch { /* fall through to PATH */ }
    return "ffmpeg"
}

function runFfmpeg(ffmpeg: string, args: string[], input?: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const proc = spawn(ffmpeg, args, { stdio: ["pipe", "pipe", "pipe"] })
        const out: Buffer[] = []
        const err: Buffer[] = []
        proc.stdout.on("data", (d) => out.push(d))
        proc.stderr.on("data", (d) => err.push(d))
        proc.on("error", (e) => reject(new Error(`ForgeMommy: could not run ffmpeg (${e.message}). Install ffmpeg or set ffmpegPath.`)))
        proc.on("close", (code) => {
            if (code === 0) resolve(Buffer.concat(out))
            else reject(new Error(`ForgeMommy: ffmpeg failed (${code}): ${Buffer.concat(err).toString().slice(-400)}`))
        })
        if (input) proc.stdin.end(input)
        else proc.stdin.end()
    })
}

/** Decode any TTS audio to mono 48kHz s16le PCM, applying pitch + volume. */
export async function decodeToPcm(ffmpeg: string, audio: Buffer, pitch = 1, volume = 1): Promise<Buffer> {
    const filters: string[] = []
    if (pitch !== 1) {
        const p = Math.min(2, Math.max(0.5, pitch))
        // Resample first: asetrate math assumes the stream is already at SAMPLE_RATE
        filters.push(`aresample=${SAMPLE_RATE}`, `asetrate=${SAMPLE_RATE}*${p}`, `aresample=${SAMPLE_RATE}`, `atempo=${(1 / p).toFixed(4)}`)
    }
    if (volume !== 1) filters.push(`volume=${volume}`)
    const args = ["-v", "error", "-i", "pipe:0"]
    if (filters.length) args.push("-af", filters.join(","))
    args.push("-f", "s16le", "-ac", "1", "-ar", String(SAMPLE_RATE), "pipe:1")
    return runFfmpeg(ffmpeg, args, audio)
}

/** Encode mono 48kHz s16le PCM to OGG/Opus (Discord voice-note format). */
export async function encodeOggOpus(ffmpeg: string, pcm: Buffer): Promise<Buffer> {
    return runFfmpeg(ffmpeg, [
        "-v", "error", "-f", "s16le", "-ac", "1", "-ar", String(SAMPLE_RATE), "-i", "pipe:0",
        "-c:a", "libopus", "-b:a", "64k", "-f", "ogg", "pipe:1",
    ], pcm)
}

/** Real waveform from PCM: up to 256 peak samples (0-255), base64. */
export function waveformFromPcm(pcm: Buffer, samples = 256): string {
    const totalSamples = Math.floor(pcm.length / 2)
    if (!totalSamples) return Buffer.alloc(1).toString("base64")
    const count = Math.min(samples, totalSamples)
    const bucket = Math.max(1, Math.floor(totalSamples / count))
    const peaks = Buffer.alloc(count)
    let max = 1
    for (let i = 0; i < count; i++) {
        let peak = 0
        const start = i * bucket
        const end = Math.min(totalSamples, start + bucket)
        for (let s = start; s < end; s++) {
            const v = Math.abs(pcm.readInt16LE(s * 2))
            if (v > peak) peak = v
        }
        peaks[i] = Math.round((peak / 32768) * 255)
        if (peaks[i] > max) max = peaks[i]
    }
    // Normalize so quiet notes still show a visible waveform
    if (max < 200) {
        const scale = 220 / max
        for (let i = 0; i < count; i++) peaks[i] = Math.min(255, Math.round(peaks[i] * scale))
    }
    return peaks.toString("base64")
}

export function pcmDurationSecs(pcm: Buffer): number {
    return pcm.length / 2 / SAMPLE_RATE
}

/** Synthesized sound effects (48kHz mono s16le PCM), prepended to speech. */
export function sfxPcm(kind: "slipper" | "headpat" | "alarm"): Buffer {
    const seconds = kind === "alarm" ? 0.9 : 0.35
    const total = Math.floor(SAMPLE_RATE * seconds)
    const pcm = Buffer.alloc(total * 2)
    for (let i = 0; i < total; i++) {
        const t = i / SAMPLE_RATE
        let v = 0
        if (kind === "slipper") {
            // Noise burst with fast decay = slap
            v = (Math.random() * 2 - 1) * Math.exp(-t * 28) * 0.9
            v += Math.sin(2 * Math.PI * 180 * t) * Math.exp(-t * 22) * 0.5
        } else if (kind === "headpat") {
            // Soft pitch-drop boing
            const freq = 520 - 300 * (t / seconds)
            v = Math.sin(2 * Math.PI * freq * t) * Math.sin(Math.PI * (t / seconds)) * 0.55
        } else {
            // Three alarm beeps
            const beep = Math.floor(t / 0.3)
            const inBeep = t - beep * 0.3 < 0.18
            v = inBeep ? Math.sin(2 * Math.PI * 880 * t) * 0.45 : 0
        }
        pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), i * 2)
    }
    return pcm
}

export interface BuildOptions {
    pitch?: number
    volume?: number
    sfx?: "slipper" | "headpat" | "alarm"
}

/** Full pipeline: TTS audio -> pitch/volume -> optional SFX -> voice-note payload. */
export async function buildVoiceNote(ffmpeg: string, ttsAudio: Buffer, opts: BuildOptions = {}): Promise<VoiceNoteAudio> {
    let pcm = await decodeToPcm(ffmpeg, ttsAudio, opts.pitch ?? 1, opts.volume ?? 1)
    if (opts.sfx) pcm = Buffer.concat([sfxPcm(opts.sfx), pcm])
    const ogg = await encodeOggOpus(ffmpeg, pcm)
    return { ogg, durationSecs: pcmDurationSecs(pcm), waveform: waveformFromPcm(pcm) }
}
