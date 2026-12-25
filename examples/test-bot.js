/**
 * ForgeMommy test bot 🎀
 *
 * Minimal ForgeScript bot to try ForgeMommy live (e.g. on bot-hosting.net).
 * Copy-paste ready: set TOKEN in your environment / .env and run `node examples/test-bot.js`.
 * Optional: set FORGEMOMMY_GUILD_ID=<guild id> to restrict commands to one
 * server (silently ignored everywhere else, DMs included). Unset = open.
 *
 * Commands:
 *   !goodboy [name]    mommy praises a good boy (any custom name!)
 *   !goodgirl [name]   mommy praises a good girl
 *   !scold [name]      mommy scolds
 *   !slipper [name]    slipper time
 *   !say <text>        mommy says anything
 *   !mode <mode>       sweet | strict | dramatic | genz | desi
 */
// Optional guild lock: only respond in this server when set.
const GUILD_ID = /^\d{17,20}$/.test(process.env.FORGEMOMMY_GUILD_ID || "")
    ? process.env.FORGEMOMMY_GUILD_ID
    : null
const GUILD_GUARD = GUILD_ID ? `$onlyIf[$guildID==${GUILD_ID}]` : ""
if (GUILD_ID) console.log(`[ForgeMommy] Restricted to guild ${GUILD_ID}`)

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
    code: `${GUILD_GUARD}\n$mommyGoodBoy[$message]`,
})

client.commands.add({
    type: "messageCreate",
    name: "goodgirl",
    code: `${GUILD_GUARD}\n$mommyGoodGirl[$message]`,
})

client.commands.add({
    type: "messageCreate",
    name: "scold",
    code: `${GUILD_GUARD}\n$mommyScold[$message]`,
})

client.commands.add({
    type: "messageCreate",
    name: "slipper",
    code: `${GUILD_GUARD}\n$mommySlipper[$message]`,
})

client.commands.add({
    type: "messageCreate",
    name: "say",
    code: `${GUILD_GUARD}\n$mommySay[$message]`,
})

client.commands.add({
    type: "messageCreate",
    name: "mode",
    code: `${GUILD_GUARD}\nMommy mode: $mommyMode[$message]`,
})

if (!process.env.TOKEN) {
    console.error("Set TOKEN in your environment first (bot token).")
    process.exit(1)
}

client.login(process.env.TOKEN)
