import { createHash } from "crypto"
import { VoiceNoteAudio } from "./types"

/**
 * In-memory LRU cache for generated voice notes.
 * The key includes the exact spoken text — which includes the spoken name —
 * so "good boy Alex" and "good boy Sophia" never collide, and repeats of
 * the same line for the same name send instantly without another TTS call.
 */
export class AudioCache {
    private map = new Map<string, VoiceNoteAudio>()

    constructor(private maxEntries = 100) {}

    static key(parts: Array<string | number>): string {
        return createHash("sha256").update(parts.join("\u0000")).digest("hex")
    }

    get(key: string): VoiceNoteAudio | undefined {
        const hit = this.map.get(key)
        if (hit) {
            this.map.delete(key)
            this.map.set(key, hit)
        }
        return hit
    }

    set(key: string, value: VoiceNoteAudio): void {
        if (this.map.has(key)) this.map.delete(key)
        this.map.set(key, value)
        while (this.map.size > this.maxEntries) {
            const oldest = this.map.keys().next().value
            if (oldest === undefined) break
            this.map.delete(oldest)
        }
    }

    get size(): number {
        return this.map.size
    }
}
