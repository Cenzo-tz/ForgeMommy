import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { getMommy, speakContext, splitChannelArg } from "../functions/context"

export default new NativeFunction({
    name: "$mommySay",
    version: "1.0.0",
    description: "Mommy says any custom text as a voice note (pronunciation overrides apply)",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "text",
            description: "The text mommy should say",
            rest: false,
            required: true,
            type: ArgType.String,
        },
        {
            name: "channel ID",
            description: "Channel to send the voice note in (defaults to current)",
            rest: false,
            required: false,
            type: ArgType.String,
        },
    ],
    output: ArgType.String,
    async execute(ctx, rawArgs) {
        const { args, channelId } = splitChannelArg(ctx, rawArgs as Array<string | undefined>)
        const result = await getMommy(ctx).mommy.say(speakContext(ctx, channelId), args[0] ?? "")
        return this.success(result.ok ? result.messageId : undefined)
    },
})
