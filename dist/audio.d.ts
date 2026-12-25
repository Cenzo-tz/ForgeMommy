import { VoiceNoteAudio } from "./types";
export declare const SAMPLE_RATE = 48000;
export declare function resolveFfmpegPath(configured?: string): string;
/** Decode any TTS audio to mono 48kHz s16le PCM, applying pitch + volume. */
export declare function decodeToPcm(ffmpeg: string, audio: Buffer, pitch?: number, volume?: number): Promise<Buffer>;
/** Encode mono 48kHz s16le PCM to OGG/Opus (Discord voice-note format). */
export declare function encodeOggOpus(ffmpeg: string, pcm: Buffer): Promise<Buffer>;
/** Real waveform from PCM: up to 256 peak samples (0-255), base64. */
export declare function waveformFromPcm(pcm: Buffer, samples?: number): string;
export declare function pcmDurationSecs(pcm: Buffer): number;
/** Synthesized sound effects (48kHz mono s16le PCM), prepended to speech. */
export declare function sfxPcm(kind: "slipper" | "headpat" | "alarm"): Buffer;
export interface BuildOptions {
    pitch?: number;
    volume?: number;
    sfx?: "slipper" | "headpat" | "alarm";
}
/** Full pipeline: TTS audio -> pitch/volume -> optional SFX -> voice-note payload. */
export declare function buildVoiceNote(ffmpeg: string, ttsAudio: Buffer, opts?: BuildOptions): Promise<VoiceNoteAudio>;
