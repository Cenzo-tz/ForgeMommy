/**
 * ForgeMommy test bot 🎀
 *
 * Minimal ForgeScript bot to try ForgeMommy live (e.g. on bot-hosting.net).
 * Copy-paste ready: set TOKEN in your environment / .env and run `node examples/test-bot.js`.
 * Optional: set FORGEMOMMY_GUILD_ID=<guild id> to restrict commands to one
 * server (silently ignored everywhere else, DMs included). Unset = open.
 *
 * Commands:
 *   !mommyhelp         help embed with every function (alias: !mommy)
 *   !showcase [name]   mommy demos ALL voice functions, one by one (~2 min)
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

const mommy = new ForgeMommy({
    mode: "sweet",
    cooldown: 5,
    // Teach mommy names TTS gets wrong. Add your own!
    pronunciations: {
        Cenzo: "Sen-zo",
    },
})

const client = new ForgeClient({
    intents: ["Guilds", "GuildMessages", "MessageContent"],
    events: ["messageCreate"],
    prefixes: ["!"],
    extensions: [mommy],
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

// ---------------------------------------------------------------------------
// !mommyhelp (alias !mommy) + !showcase
//
// These two live in the JS layer instead of ForgeScript code: help needs a
// clean embed, and showcase must send 13 voice notes one by one, spaced out
// so none of them hit mommy's per-channel cooldown. Showcase calls the
// extension's service directly (mommy.mommy) — same engine the $mommy*
// functions use.
// ---------------------------------------------------------------------------

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const HELP_EMBED = {
    title: "ForgeMommy 🎀",
    description:
        "She raised this server. She can ground it too.\n" +
        "Mommy sends **native Discord voice notes** in a Japanese anime mommy voice, saying " +
        "**any custom name** you pass — raw name, username, display name, mention or user ID. " +
        "Omit the name and she uses you. She looks up how to pronounce names automatically " +
        "and says them in katakana (センゾ) so they come out exact. " +
        "Optional last arg = channel ID to send elsewhere.",
    color: 0xff8fab,
    fields: [
        {
            name: "Praise",
            value:
                "`$mommyGoodBoy[name?;channelID?]`\n" +
                "`$mommyGoodGirl[name?;channelID?]`\n" +
                "`$mommyAraAra[name?;channelID?]`\n" +
                "`$mommyHeadpat[name?;channelID?]` — boing included",
        },
        {
            name: "Scold",
            value:
                "`$mommyScold[name?;reason?;channelID?]` — escalates if repeated\n" +
                "`$mommyDisappointed[name?;channelID?]`\n" +
                "`$mommySlipper[name?;channelID?]` — slap sound\n" +
                "`$mommyBecauseISaidSo[channelID?]`",
        },
        {
            name: "Care",
            value:
                "`$mommyDidYouEat[name?;channelID?]`\n" +
                "`$mommyTuckIn[name?;channelID?]` — soft voice\n" +
                "`$mommyWakeUp[name?;channelID?]` — alarm included",
        },
        {
            name: "Control",
            value:
                "`$mommySay[text;channelID?]` — she says anything\n" +
                "`$mommyMode[mode?]` — set/read personality\n" +
                "`$mommyPronounce[name;phonetic]` — optional manual override, respelling or katakana (she looks names up automatically)",
        },
        {
            name: "Modes",
            value: "`sweet` · `strict` · `dramatic` · `genz` · `desi` — same functions, different mommy.",
        },
        {
            name: "Test bot commands",
            value:
                "`!mommyhelp` this embed · `!showcase [name]` all voice functions demoed (~2 min)\n" +
                "`!goodboy [name]` · `!goodgirl [name]` · `!scold [name]` · `!slipper [name]`\n" +
                "`!say <text>` · `!mode <mode>`",
        },
    ],
    footer: { text: "ForgeMommy · github.com/Cenzo-tz/ForgeMommy" },
}

const SHOWCASE_GAP_MS = 5600 // > mommy's 5s/channel cooldown, so no note is blocked
const SHOWCASE_LIMIT_MS = 5 * 60 * 1000 // once per 5 min per channel
const showcaseRunning = new Set()
const showcaseLastRun = new Map()

async function runShowcase(msg, rawName) {
    const svc = mommy.mommy
    const ctx = {
        client,
        channelId: msg.channelId,
        guildId: msg.guildId,
        authorName: msg.member?.displayName || msg.author.displayName || msg.author.username,
    }
    const displayName = rawName || ctx.authorName
    const spoken = await svc.resolveSpokenName(ctx, rawName || undefined)

    // One retry if a note lands inside the cooldown (e.g. someone just ran
    // !goodboy right before the showcase started).
    const speak = async (fn) => {
        let result = await fn()
        if (!result.ok && /^cooldown/.test(result.error || "")) {
            const waitSecs = parseInt((result.error.match(/(\d+)s/) || [])[1] || "5", 10)
            await sleep(waitSecs * 1000 + 600)
            result = await fn()
        }
        return result
    }

    const steps = [
        ["$mommyGoodBoy", () => speak(() => svc.speakPhrase(ctx, "goodBoy", rawName || undefined))],
        ["$mommyGoodGirl", () => speak(() => svc.speakPhrase(ctx, "goodGirl", rawName || undefined))],
        ["$mommyAraAra", () => speak(() => svc.speakPhrase(ctx, "araAra", rawName || undefined))],
        ["$mommyHeadpat", () => speak(() => svc.speakPhrase(ctx, "headpat", rawName || undefined))],
        ["$mommyScold", () => speak(() => svc.speakPhrase(ctx, "scold", rawName || undefined, "eating all the snacks and blaming the cat"))],
        ["$mommyDisappointed", () => speak(() => svc.speakPhrase(ctx, "disappointed", rawName || undefined))],
        ["$mommySlipper", () => speak(() => svc.speakPhrase(ctx, "slipper", rawName || undefined))],
        ["$mommyBecauseISaidSo", () => speak(() => svc.speakPhrase(ctx, "becauseISaidSo"))],
        ["$mommyDidYouEat", () => speak(() => svc.speakPhrase(ctx, "didYouEat", rawName || undefined))],
        ["$mommyTuckIn", () => speak(() => svc.speakPhrase(ctx, "tuckIn", rawName || undefined))],
        ["$mommyWakeUp", () => speak(() => svc.speakPhrase(ctx, "wakeUp", rawName || undefined))],
        ["$mommySay", () => speak(() => svc.say(ctx, `${spoken}, mommy can say absolutely anything you type. Even this.`))],
    ]

    await msg.channel.send(
        `🎀 **ForgeMommy showcase** for **${displayName}** — ${steps.length + 1} voice notes, about 2 minutes. Sit properly.`
    )

    for (let i = 0; i < steps.length; i++) {
        const [label, fn] = steps[i]
        await msg.channel.send(`🎀 ${i + 1}/${steps.length + 1} \`${label}\``)
        const result = await fn()
        if (!result.ok) await msg.channel.send(`(mommy tripped on \`${label}\`: ${result.error})`)
        await sleep(SHOWCASE_GAP_MS)
    }

    // Mode demo: switch personality for one line, then switch back.
    const previousMode = svc.mode
    const demoMode = previousMode === "desi" ? "strict" : "desi"
    await msg.channel.send(
        `🎀 ${steps.length + 1}/${steps.length + 1} \`$mommyMode[${demoMode}]\` — same function, different mommy:`
    )
    try {
        svc.setMode(demoMode)
        const result = await speak(() => svc.speakPhrase(ctx, "goodBoy", rawName || undefined))
        if (!result.ok) await msg.channel.send(`(mommy tripped on the mode demo: ${result.error})`)
    } finally {
        svc.setMode(previousMode)
    }

    await msg.channel.send(
        `🎀 Showcase done. Mommy is proud of you, ${displayName}.\n` +
            "She looked that name's pronunciation up herself, by the way. " +
            "`$mommyPronounce[name;phonetic]` exists if she ever gets one wrong.\n" +
            "Full list: `!mommyhelp`"
    )
}

client.on("messageCreate", async (msg) => {
    try {
        if (msg.author.bot || !msg.content.startsWith("!")) return
        if (GUILD_ID && msg.guildId !== GUILD_ID) return // guild lock, DMs included
        const [rawCmd, ...rest] = msg.content.slice(1).trim().split(/\s+/)
        const cmd = (rawCmd || "").toLowerCase()
        const arg = rest.join(" ").trim()

        if (cmd === "mommyhelp" || cmd === "mommy") {
            await msg.channel.send({ embeds: [HELP_EMBED] })
            return
        }

        if (cmd === "showcase") {
            if (showcaseRunning.has(msg.channelId)) {
                await msg.reply("🎀 Mommy is already showcasing in this channel. Patience, sweetie.")
                return
            }
            const sinceLast = Date.now() - (showcaseLastRun.get(msg.channelId) || 0)
            if (sinceLast < SHOWCASE_LIMIT_MS) {
                const waitSecs = Math.ceil((SHOWCASE_LIMIT_MS - sinceLast) / 1000)
                await msg.reply(`🎀 Mommy needs a breather. Showcase again in ${Math.floor(waitSecs / 60)}m ${waitSecs % 60}s.`)
                return
            }
            showcaseRunning.add(msg.channelId)
            showcaseLastRun.set(msg.channelId, Date.now())
            try {
                await runShowcase(msg, arg)
            } finally {
                showcaseRunning.delete(msg.channelId)
            }
        }
    } catch (err) {
        console.error("[ForgeMommy] help/showcase error:", err.message)
    }
})

if (!process.env.TOKEN) {
    console.error("Set TOKEN in your environment first (bot token).")
    process.exit(1)
}

client.login(process.env.TOKEN)
