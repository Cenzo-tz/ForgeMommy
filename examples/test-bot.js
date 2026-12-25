/**
 * ForgeMommy test bot 🎀
 *
 * Minimal ForgeScript bot to try ForgeMommy live (e.g. on bot-hosting.net).
 * Copy-paste ready: set TOKEN in your environment / .env and run `node examples/test-bot.js`.
 *
 * Commands:
 *   !goodboy [name]    mommy praises a good boy (any custom name!)
 *   !goodgirl [name]   mommy praises a good girl
 *   !scold [name]      mommy scolds
 *   !slipper [name]    slipper time
 *   !say <text>        mommy says anything
 *   !mode <mode>       sweet | strict | dramatic | genz | desi
 */
const { ForgeClient } = require("@tryforge/forgescript")
const { ForgeMommy } = require("../dist")

const client = new ForgeClient({
    intents: ["Guilds", "GuildMessages", "MessageContent"],
    events: ["messageCreate"],
    prefixes: ["!"],
    extensions: [
        new ForgeMommy({
            mode: "sweet",
            cooldown: 5,
            // Teach mommy names TTS gets wrong. Add your own!
            pronunciations: {
                Cenzo: "Sen-zo",
            },
        }),
    ],
})

client.commands.add({
    type: "messageCreate",
    name: "goodboy",
    code: `$mommyGoodBoy[$message]`,
})

client.commands.add({
    type: "messageCreate",
    name: "goodgirl",
    code: `$mommyGoodGirl[$message]`,
})

client.commands.add({
    type: "messageCreate",
    name: "scold",
    code: `$mommyScold[$message]`,
})

client.commands.add({
    type: "messageCreate",
    name: "slipper",
    code: `$mommySlipper[$message]`,
})

client.commands.add({
    type: "messageCreate",
    name: "say",
    code: `$mommySay[$message]`,
})

client.commands.add({
    type: "messageCreate",
    name: "mode",
    code: `Mommy mode: $mommyMode[$message]`,
})

if (!process.env.TOKEN) {
    console.error("Set TOKEN in your environment first (bot token).")
    process.exit(1)
}

client.login(process.env.TOKEN)
