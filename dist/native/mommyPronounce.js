"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const context_1 = require("../functions/context");
exports.default = new forgescript_1.NativeFunction({
    name: "$mommyPronounce",
    version: "1.0.0",
    description: "Optional manual pronunciation override, e.g. $mommyPronounce[Cenzo;Sen-zo] or katakana $mommyPronounce[Cenzo;センゾ]. Mommy already looks names up automatically and speaks them in katakana; this always wins",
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
            description: "How mommy should say it (respelling or katakana)",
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
