"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const context_1 = require("../functions/context");
exports.default = new forgescript_1.NativeFunction({
    name: "$mommyPronounce",
    version: "1.0.0",
    description: "Teaches mommy how to pronounce a name, e.g. $mommyPronounce[Cenzo;Sen-zo]. Works for any name",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "name",
            description: "The name as written",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
        {
            name: "phonetic",
            description: "How mommy should say it",
            rest: false,
            required: true,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.String,
    execute(ctx, [name, phonetic]) {
        if (name && phonetic)
            (0, context_1.getMommy)(ctx).mommy.setPronunciation(name, phonetic);
        return this.success(phonetic);
    },
});
