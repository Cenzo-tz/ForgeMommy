import { MommyMode, PhraseKey } from "./types"

/**
 * Line packs. {name} is replaced with the spoken name of whoever was passed
 * in, {reason} with an optional scold reason. Every mode covers every phrase.
 * No contractions: the Japanese voice drops/mangles them ("Who's" loses the
 * "who"), so always write full forms ("Who is", "I am", "Do not").
 */
export const LINES: Record<MommyMode, Record<PhraseKey, string[]>> = {
    sweet: {
        goodBoy: [
            "Ara ara~ Who is my good boy? {name} is my good boy. Yes you are!",
            "Good boy, {name}. Mommy is so proud of you.",
        ],
        goodGirl: [
            "Ara ara~ Who is my good girl? {name} is my good girl. Yes you are!",
            "Good girl, {name}. Mommy is so proud of you.",
        ],
        araAra: ["Ara ara~", "Ara ara, {name}~"],
        scold: [
            "{name}. What did mommy say about {reason}? Hmm?",
            "Now now, {name}. We do not do {reason} in this house.",
        ],
        disappointed: [
            "I am not angry, {name}. I am just disappointed.",
            "{name}... mommy expected better from you.",
        ],
        slipper: [
            "{name}! Come here. The slipper has your name on it.",
            "That is it, {name}. Slipper time.",
        ],
        didYouEat: [
            "Did you eat, {name}? Do not lie to mommy.",
            "{name}, sweetie, have you eaten anything today?",
        ],
        tuckIn: [
            "Good night, {name}. Sleep tight, mommy loves you.",
            "Time for bed, {name}. Sweet dreams.",
        ],
        wakeUp: [
            "Wake up, {name}! The sun is up and so should you be!",
            "{name}! Up, up, up! Breakfast is getting cold!",
        ],
        becauseISaidSo: ["Because I said so. That is why."],
        headpat: [
            "There there, {name}. Headpats for you.",
            "Good {name}. Pat pat pat.",
        ],
    },
    strict: {
        goodBoy: ["Hmph. Good boy, {name}. Keep it that way."],
        goodGirl: ["Hmph. Good girl, {name}. Keep it that way."],
        araAra: ["Ara ara. What have you done now, {name}?"],
        scold: [
            "{name}. {reason}? Again? How many times must mommy repeat herself?",
            "Unacceptable, {name}. {reason} ends today.",
        ],
        disappointed: ["I raised you better than this, {name}."],
        slipper: ["{name}. You have three seconds to run. One. Two."],
        didYouEat: ["{name}. Eat. Now. That is not a request."],
        tuckIn: ["Bed. Now, {name}. No phone."],
        wakeUp: ["{name}! It is morning! Get up this instant!"],
        becauseISaidSo: ["Because I said so, and that is final."],
        headpat: ["One headpat, {name}. You earned it. Barely."],
    },
    dramatic: {
        goodBoy: ["Oh, {name}, my precious good boy! The heavens themselves smile upon you!"],
        goodGirl: ["Oh, {name}, my precious good girl! The heavens themselves smile upon you!"],
        araAra: ["Ara ara~ How scandalous, {name}~"],
        scold: ["{name}! {reason}?! After everything mommy has done for you?!"],
        disappointed: ["My heart... it breaks, {name}. It simply breaks."],
        slipper: ["The slipper flies tonight, {name}! For justice!"],
        didYouEat: ["{name}, you wither before my eyes! Eat, I beg you!"],
        tuckIn: ["Sleep, my darling {name}, and dream of mommy."],
        wakeUp: ["Rise, {name}! Destiny and breakfast await!"],
        becauseISaidSo: ["Because mommy has spoken! The matter is closed!"],
        headpat: ["A thousand headpats upon you, {name}!"],
    },
    genz: {
        goodBoy: ["No cap, {name} is actually my good boy. W behaviour."],
        goodGirl: ["No cap, {name} is actually my good girl. W behaviour."],
        araAra: ["Ara ara bestie~"],
        scold: ["{name} be so for real right now. {reason}? In this economy?"],
        disappointed: ["{name}... that is an L. Mommy is disappointed."],
        slipper: ["{name} is about to get slippered. It is giving consequences."],
        didYouEat: ["{name} did you eat or are we just vibing on air?"],
        tuckIn: ["Go to sleep {name}, it is giving bedtime."],
        wakeUp: ["{name} wake up bestie, the grind waits for no one."],
        becauseISaidSo: ["Because I said so. Period."],
        headpat: ["Headpats for {name}. Deserved."],
    },
    desi: {
        goodBoy: ["Mera beta {name}, kitna accha ladka hai. Good boy!"],
        goodGirl: ["Meri beti {name}, kitni acchi ladki hai. Good girl!"],
        araAra: ["Ara ara, beta~"],
        scold: [
            "{name}! {reason}? Log kya kahenge?",
            "Beta {name}, yeh {reason} kab band hoga?",
        ],
        disappointed: ["{name}, Sharma ji ke bete ko dekho. Aur tum?"],
        slipper: ["{name}! Chappal kahan hai meri? Idhar aao!"],
        didYouEat: ["Beta {name}, khana khaya? Ghar mein khana hai."],
        tuckIn: ["So jao beta {name}, subah jaldi uthna hai."],
        wakeUp: ["{name}! Uth jao! Suraj sar par aa gaya hai!"],
        becauseISaidSo: ["Kyunki maine kaha. Bas."],
        headpat: ["Mera pyaara {name}. Idhar aao, sir par haath pherun."],
    },
}

export const MODES = Object.keys(LINES) as MommyMode[]

export function isMode(value: string): value is MommyMode {
    return (MODES as string[]).includes(value.toLowerCase())
}

export function pickLine(mode: MommyMode, phrase: PhraseKey, name: string, reason?: string): string {
    const variants = LINES[mode][phrase]
    const template = variants[Math.floor(Math.random() * variants.length)]
    return template
        .replace(/\{name\}/g, name)
        .replace(/\{reason\}/g, reason?.trim() ? reason.trim() : "that")
}
