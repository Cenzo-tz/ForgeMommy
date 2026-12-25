import { ForgeClient, ForgeExtension } from "@tryforge/forgescript";
import { MommyService } from "./mommy";
import { IForgeMommyOptions } from "./types";
/**
 * ForgeMommy 🎀
 *
 * She raised this server. She can ground it too.
 *
 * A pure-meme ForgeScript extension: mommy sends native Discord voice notes
 * in a Japanese anime mommy voice to praise, scold and tuck in your members — saying
 * whatever custom name you pass her.
 *
 * @example
 * const { ForgeClient } = require("@tryforge/forgescript")
 * const { ForgeMommy } = require("@cenzo-tz/forgemommy")
 *
 * const client = new ForgeClient({
 *     intents: ["Guilds", "GuildMessages", "MessageContent"],
 *     events: ["messageCreate"],
 *     prefixes: ["!"],
 *     extensions: [
 *         new ForgeMommy({
 *             // Pronunciation is automatic (online lookup, spoken in katakana);
 *             // manual overrides are optional and always win:
 *             // pronunciations: { Cenzo: "Sen-zo" },
 *         }),
 *     ],
 * })
 */
export declare class ForgeMommy extends ForgeExtension {
    readonly options: IForgeMommyOptions;
    name: string;
    description: string;
    version: string;
    mommy: MommyService;
    client?: ForgeClient;
    constructor(options?: IForgeMommyOptions);
    init(client: ForgeClient): void;
}
export * from "./types";
export { MommyService } from "./mommy";
export { sanitizeName, spokenName } from "./names";
export { autoSpokenName, heuristicRespell } from "./pronounce";
export { isJapaneseVoice, respellingToKatakana, heuristicKatakana } from "./katakana";
