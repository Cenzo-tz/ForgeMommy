"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const forgescript_1 = require("@tryforge/forgescript");
const context_1 = require("../functions/context");
exports.default = new forgescript_1.NativeFunction({
    name: "$mommyMode",
    version: "1.0.0",
    description: "Sets mommy's personality: sweet, strict, dramatic, genz or desi. Returns the active mode",
    unwrap: true,
    brackets: true,
    args: [
        {
            name: "mode",
            description: "sweet | strict | dramatic | genz | desi (omit to read current mode)",
            rest: false,
            required: false,
            type: forgescript_1.ArgType.String,
        },
    ],
    output: forgescript_1.ArgType.String,
    execute(ctx, [mode]) {
        const mommy = (0, context_1.getMommy)(ctx).mommy;
        if (mode)
            mommy.setMode(mode);
        return this.success(mommy.mode);
    },
});
