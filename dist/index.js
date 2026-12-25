"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.heuristicKatakana = exports.respellingToKatakana = exports.isJapaneseVoice = exports.heuristicRespell = exports.autoSpokenName = exports.spokenName = exports.sanitizeName = exports.MommyService = exports.ForgeMommy = void 0;
const forgescript_1 = require("@tryforge/forgescript");
const package_json_1 = require("../package.json");
const mommy_1 = require("./mommy");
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
class ForgeMommy extends forgescript_1.ForgeExtension {
    options;
    name = "@cenzo-tz/forgemommy";
    description = package_json_1.description;
    version = package_json_1.version;
    mommy;
    client;
    constructor(options = {}) {
        super();
        this.options = options;
        this.mommy = new mommy_1.MommyService(options);
    }
    init(client) {
        this.client = client;
        this.load(__dirname + "/native");
    }
}
exports.ForgeMommy = ForgeMommy;
__exportStar(require("./types"), exports);
var mommy_2 = require("./mommy");
Object.defineProperty(exports, "MommyService", { enumerable: true, get: function () { return mommy_2.MommyService; } });
var names_1 = require("./names");
Object.defineProperty(exports, "sanitizeName", { enumerable: true, get: function () { return names_1.sanitizeName; } });
Object.defineProperty(exports, "spokenName", { enumerable: true, get: function () { return names_1.spokenName; } });
var pronounce_1 = require("./pronounce");
Object.defineProperty(exports, "autoSpokenName", { enumerable: true, get: function () { return pronounce_1.autoSpokenName; } });
Object.defineProperty(exports, "heuristicRespell", { enumerable: true, get: function () { return pronounce_1.heuristicRespell; } });
var katakana_1 = require("./katakana");
Object.defineProperty(exports, "isJapaneseVoice", { enumerable: true, get: function () { return katakana_1.isJapaneseVoice; } });
Object.defineProperty(exports, "respellingToKatakana", { enumerable: true, get: function () { return katakana_1.respellingToKatakana; } });
Object.defineProperty(exports, "heuristicKatakana", { enumerable: true, get: function () { return katakana_1.heuristicKatakana; } });
