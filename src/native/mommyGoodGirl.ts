import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { getMommy, speakContext, splitChannelArg } from "../functions/context"

export default new NativeFunction({
    name: "$mommyGoodGirl",
    version: "1.0.0",
    description: "Mommy sends a voice note praising a good girl, saying any custom name you pass",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "name",
            description: "Name, username, mention or user ID to praise (defaults to you)",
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
            speakContext(ctx, channelId), "goodGirl", args[0]
        )
        return this.success(result.ok ? result.messageId : undefined)
    },
})
