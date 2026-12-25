import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { getMommy } from "../functions/context"

export default new NativeFunction({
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
            type: ArgType.String,
        },
    ],
    output: ArgType.String,
    execute(ctx, [mode]) {
        const mommy = getMommy(ctx).mommy
        if (mode) mommy.setMode(mode)
        return this.success(mommy.mode)
    },
})
