import { ForgeMommy } from "../index";
import { SpeakContext } from "../mommy";
/** Build a SpeakContext from a ForgeScript function context. Defensive about shapes. */
export declare function speakContext(ctx: any, channelIdOverride?: string): SpeakContext;
export declare function getMommy(ctx: any): ForgeMommy;
/**
 * If the last argument looks like a channel ID that exists, treat it as a
 * channel override; otherwise it is part of the phrase arguments.
 */
export declare function splitChannelArg(ctx: any, args: Array<string | undefined>): {
    args: Array<string | undefined>;
    channelId?: string;
};
