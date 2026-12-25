"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const context_1 = require("../functions/context");
exports.default = new forgescript_1.NativeFunction({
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
            type: forgescript_1.ArgType.String,
        },
        {
            name: "reason",
            description: "What they did wrong",
            rest: false,
            required: false,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "channel ID",
            description: "Channel to send the voice note in (defaults to current)",
            rest: false,
            required: false,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.String,
    async execute(ctx, rawArgs) {
        const { args, channelId } = (0, context_1.splitChannelArg)(ctx, rawArgs);
        const result = await (0, context_1.getMommy)(ctx).mommy.speakPhrase((0, context_1.speakContext)(ctx, channelId), "scold", args[0], args[1]);
        return this.success(result.ok ? result.messageId : undefined);
    },
});
