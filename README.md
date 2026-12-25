# ForgeMommy 🎀

**She raised this server. She can ground it too.**

A pure-meme [ForgeScript](https://docs.botforge.org) extension: mommy sends
**native Discord voice notes** (the waveform bubble) in a Japanese anime
mommy voice to
praise, scold, and tuck in your members — saying **whatever custom name you
pass her**.

```js
$mommyGoodBoy[Alex]        // "Ara ara~ Who is my good boy? Alex is my good boy!"
$mommyGoodGirl[Sophia]     // "Ara ara~ Who is my good girl? Sophia is my good girl!"
$mommyScold[$mentioned[0];spamming]
$mommySay[any custom text here]
```

## Installation

```bash
npm i @cenzo-tz/forgemommy
```

Requires Node.js >= 18, ForgeScript 2.x and discord.js 14 (peer dependencies).
ffmpeg is bundled via `ffmpeg-static` (or set `ffmpegPath` / `FFMPEG_PATH`).

## Setup

```js
const { ForgeClient } = require("@tryforge/forgescript")
const { ForgeMommy } = require("@cenzo-tz/forgemommy")

const client = new ForgeClient({
    intents: ["Guilds", "GuildMessages", "MessageContent"],
    events: ["messageCreate"],
    prefixes: ["!"],
    extensions: [
        new ForgeMommy({
            mode: "sweet",
            cooldown: 10,
            // Pronunciation is automatic: mommy looks names up online and
            // respells invented usernames herself (Cenzo -> Sen-zo).
            // Manual overrides are optional and always win:
            // pronunciations: { Cenzo: "Sen-zo" },
        }),
    ],
})

client.commands.add({
    type: "messageCreate",
    name: "goodboy",
    code: `$mommyGoodBoy[$message]`,
})

client.login(process.env.TOKEN)
```

Add as many commands as you like — each one is just a function call:

```js
client.commands.add({ type: "messageCreate", name: "goodgirl", code: `$mommyGoodGirl[$message]` })
client.commands.add({ type: "messageCreate", name: "scold", code: `$mommyScold[$mentioned[0]]` })
client.commands.add({ type: "messageCreate", name: "slipper", code: `$mommySlipper[$message]` })
client.commands.add({ type: "messageCreate", name: "say", code: `$mommySay[$message]` })
client.commands.add({ type: "messageCreate", name: "mode", code: `$mommyMode[$message]` })
```

**Restrict her to one server:** add a `$onlyIf[$guildID==<your guild id>]`
guard at the top of each command and she silently ignores commands
everywhere else (DMs included). Handy when your bot sits in lots of guilds.

### Commands in folders

Prefer one file per command? Mommy functions work in any command file once
the extension is registered — folder loading is built into ForgeScript:

```js
// index.js, after creating the client
client.commands.load("./commands")
client.applicationCommands.load("./slashes") // slash commands, if you use them
```

```js
// commands/goodboy.js
module.exports = {
    name: "goodboy",
    type: "messageCreate",
    code: `$mommyGoodBoy[$message]`,
}
```

## Functions

Every name argument accepts **any custom name**: raw text (`Alex`), a
username, a display name, a mention, or a user ID. Omit it and mommy uses
the command author. Emoji/decorations in usernames are stripped automatically
(`✧Alex_99✧` → "Alex 99"). An optional last argument can be a channel ID to
send the note somewhere else. Each function returns the voice note's message ID.

| Function | What mommy does |
| --- | --- |
| `$mommyGoodBoy[name?;channelID?]` | Praises a good boy |
| `$mommyGoodGirl[name?;channelID?]` | Praises a good girl |
| `$mommyAraAra[name?;channelID?]` | Ara ara~ |
| `$mommyScold[name?;reason?;channelID?]` | Scolds; escalates with repeat offences |
| `$mommyDisappointed[name?;channelID?]` | Not angry. Just disappointed. |
| `$mommySlipper[name?;channelID?]` | Slipper throw, with slap sound |
| `$mommyDidYouEat[name?;channelID?]` | "Did you eat? Do not lie to mommy." |
| `$mommyTuckIn[name?;channelID?]` | Soft good-night note |
| `$mommyWakeUp[name?;channelID?]` | Alarm + shouting |
| `$mommyBecauseISaidSo[channelID?]` | Ends any argument |
| `$mommyHeadpat[name?;channelID?]` | Headpats, with boing |
| `$mommySay[text;channelID?]` | Says any custom text |
| `$mommyMode[mode?]` | Sets/reads personality: `sweet` `strict` `dramatic` `genz` `desi` |
| `$mommyPronounce[name;phonetic]` | Optional manual pronunciation override (auto lookup is default) |

## Configuration

```js
new ForgeMommy({
    voice: {
        provider: "edge",              // free default (see below)
        voice: "ja-JP-NanamiNeural",   // Japanese anime mommy voice
        pitch: 1.08,                   // gentle lift, words stay understandable
        rate: 0.95,                    // slightly slower, clearer delivery
    },
    autoPronounce: true,  // online pronunciation lookup, spoken in katakana (default)
    pronunciations: { Cenzo: "Sen-zo" }, // optional manual overrides, always win
    mode: "sweet",        // sweet | strict | dramatic | genz | desi
    delivery: "note",     // native voice notes (VC delivery planned)
    cooldown: 10,         // seconds per channel, 0 disables
    maxSayLength: 200,    // cap for $mommySay
    cacheSize: 100,       // cached voice notes kept in memory
})
```

**Voice:** default is `ja-JP-NanamiNeural` — a Japanese anime mommy voice,
gently pitch-lifted (1.08) and slowed (0.95) so her English lines stay
understandable. Prefer a plain English voice instead? Set `voice.voice` to
`en-US-AriaNeural` (warm adult female), `en-US-JennyNeural` (younger,
friendly) or `en-GB-SoniaNeural` (British, calmer). Any Edge TTS voice id
works via `voice.voice`.

## How it works

1. Line is built with the spoken name. Pronunciation is automatic: manual
   overrides win, otherwise mommy looks the name up online (Datamuse +
   dictionaryapi.dev, free, no key, cached) and respells invented usernames
   heuristically. **Katakana hard fix:** with the Japanese voice, the name
   is converted to katakana inside the English phrase (Cenzo → センゾ,
   Alex → アレックス, Sophia → ソフィア, Shadow → シャドウ) — she
   pronounces katakana exactly as written, while Latin respellings get
   mangled. Manual overrides may be respellings (`Sen-zo`, converted) or
   katakana (`センゾ`, used as-is). English voices keep Latin respelling.
   Lookup has a 1.5s budget and any failure falls back silently — a note
   never hangs. Set `autoPronounce: false` for manual-only / offline bots.
2. TTS synthesizes it. Default provider is **Edge TTS** (Microsoft Edge
   read-aloud, free, no key) via the unofficial `node-edge-tts` package —
   unofficial means it can break if Microsoft changes the service, so it sits
   behind a provider interface ready for VOICEVOX / ElevenLabs / OpenAI.
3. ffmpeg pitch-shifts, layers sound effects (slipper slap, headpat boing,
   alarm), and encodes OGG/Opus. Waveform and duration are computed from the
   real audio.
4. Sent as a native Discord voice message (flag `8192`, waveform +
   `duration_secs`). If Discord rejects the voice-note format, mommy falls
   back to a plain audio attachment so she's still heard.
5. Generated notes are cached by exact spoken text + voice settings, so
   repeats for the same name send instantly without another TTS call.

Voice notes can't carry text/embeds in the same message (Discord rule), so
the note is sent alone — send any caption as a separate message.

## Roadmap

- VC delivery mode (`delivery: "vc"`) — mommy joins voice chat
- More functions: ground/unground, report card, favourite child, chores,
  allowance, guests-coming speedrun
- VOICEVOX / ElevenLabs / OpenAI providers

## Contributing

Issues and pull requests welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT © Cenzo-tz
