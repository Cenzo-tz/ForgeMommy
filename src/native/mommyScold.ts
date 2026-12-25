import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { getMommy, speakContext, splitChannelArg } from "../functions/context"

export default new NativeFunction({
    name: "$mommyScold",
    version: "1.0.0",
    description: "Mommy scolds someone by voice note, escalating with repeat offences",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "name",
            description: "Name, username, mention or user ID to scold (defaults to you)",
            rest: false,
            required: false,
            type: ArgType.String,
        },
        {
            name: "reason",
            description: "What they did wrong",
            rest: false,
            required: false,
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
        const result = await getMommy(ctx).mommy.speakPhrase(
            speakContext(ctx, channelId), "scold", args[0], args[1]
        )
        return this.success(result.ok ? result.messageId : undefined)
    },
})
