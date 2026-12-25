import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { getMommy, speakContext, splitChannelArg } from "../functions/context"

export default new NativeFunction({
    name: "$mommyBecauseISaidSo",
    version: "1.0.0",
    description: "Mommy ends the argument (voice note)",
    unwrap: true,
    brackets: true,
    args: [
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
            speakContext(ctx, channelId), "becauseISaidSo", undefined
        )
        return this.success(result.ok ? result.messageId : undefined)
    },
})
