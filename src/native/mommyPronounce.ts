import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { getMommy } from "../functions/context"

export default new NativeFunction({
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
            type: ArgType.String,
        },
        {
            name: "phonetic",
            description: "How mommy should say it (respelling or katakana)",
            rest: false,
            required: true,
            type: ArgType.String,
        },
    ],
    output: ArgType.String,
    execute(ctx, [name, phonetic]) {
        if (name && phonetic) getMommy(ctx).mommy.setPronunciation(name, phonetic)
        return this.success(phonetic)
    },
})
