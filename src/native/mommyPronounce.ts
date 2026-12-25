import { ArgType, NativeFunction } from "@tryforge/forgescript"
import { getMommy } from "../functions/context"

export default new NativeFunction({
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
            type: ArgType.String,
        },
        {
            name: "phonetic",
            description: "How mommy should say it",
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
