import { ForgeMommy } from "../index"
import { SpeakContext } from "../mommy"

/** Build a SpeakContext from a ForgeScript function context. Defensive about shapes. */
export function speakContext(ctx: any, channelIdOverride?: string): SpeakContext {
    const channel = ctx?.channel ?? ctx?.message?.channel ?? null
    const author = ctx?.message?.author ?? ctx?.user ?? null
    const member = ctx?.message?.member ?? null
    return {
        client: ctx?.client,
        channelId: channelIdOverride || channel?.id || ctx?.message?.channelId || "",
        guildId: ctx?.guild?.id ?? ctx?.message?.guildId ?? channel?.guildId ?? null,
        authorName: member?.displayName ?? author?.displayName ?? author?.username ?? "",
    }
}

export function getMommy(ctx: any): ForgeMommy {
    // Real ForgeScript pattern: ctx.client.getExtension(Class, true)
    if (typeof ctx?.client?.getExtension === "function") {
        return ctx.client.getExtension(ForgeMommy, true)
    }
    if (typeof ctx?.getExtension === "function") {
        return ctx.getExtension(ForgeMommy, true)
    }
    throw new Error("ForgeMommy extension is not loaded")
}

/**
 * If the last argument looks like a channel ID that exists, treat it as a
 * channel override; otherwise it is part of the phrase arguments.
 */
export function splitChannelArg(ctx: any, args: Array<string | undefined>): { args: Array<string | undefined>, channelId?: string } {
    const last = args[args.length - 1]
    if (last && /^\d{17,20}$/.test(last.trim())) {
        const exists = ctx?.client?.channels?.cache?.has?.(last.trim())
        if (exists) return { args: args.slice(0, -1), channelId: last.trim() }
    }
    return { args }
}
