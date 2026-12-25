import { VoiceNoteAudio } from "./types";
export declare const IS_VOICE_MESSAGE = 8192;
export interface SendOutcome {
    messageId?: string;
    fallback: boolean;
}
/**
 * Send a native Discord voice note (the waveform bubble) to a channel.
 *
 * Flow: request an attachment upload URL, PUT the OGG/Opus bytes, then post
 * the message with flag 8192 (IS_VOICE_MESSAGE) plus duration_secs and the
 * base64 waveform. Voice notes cannot carry text/embeds/components, so the
 * note is sent alone.
 *
 * If Discord rejects the voice-note format (missing permission, API change),
 * falls back to a plain audio attachment so mommy is still heard.
 */
export declare function sendVoiceNote(client: any, channelId: string, audio: VoiceNoteAudio, fetchFn?: typeof fetch): Promise<SendOutcome>;
