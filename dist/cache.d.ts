import { VoiceNoteAudio } from "./types";
/**
 * In-memory LRU cache for generated voice notes.
 * The key includes the exact spoken text — which includes the spoken name —
 * so "good boy Alex" and "good boy Sophia" never collide, and repeats of
 * the same line for the same name send instantly without another TTS call.
 */
export declare class AudioCache {
    private maxEntries;
    private map;
    constructor(maxEntries?: number);
    static key(parts: Array<string | number>): string;
    get(key: string): VoiceNoteAudio | undefined;
    set(key: string, value: VoiceNoteAudio): void;
    get size(): number;
}
