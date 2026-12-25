import { ITtsProvider } from "../types";
/**
 * Edge TTS provider (free default).
 *
 * Uses Microsoft Edge's online read-aloud service through the unofficial
 * `node-edge-tts` package. No API key, but it is unofficial and can break
 * if Microsoft changes the service — that is exactly why it sits behind the
 * ITtsProvider interface. Swap in voicevox / elevenlabs / openai later
 * without touching the rest of ForgeMommy.
 */
export declare class EdgeTtsProvider implements ITtsProvider {
    private proxy?;
    name: string;
    constructor(proxy?: string | undefined);
    synthesize(text: string, voice: string, rate: number): Promise<Buffer>;
}
export declare function createProvider(name: string, proxy?: string): ITtsProvider;
