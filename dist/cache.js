"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AudioCache = void 0;
const crypto_1 = require("crypto");
/**
 * In-memory LRU cache for generated voice notes.
 * The key includes the exact spoken text — which includes the spoken name —
 * so "good boy Alex" and "good boy Sophia" never collide, and repeats of
 * the same line for the same name send instantly without another TTS call.
 */
class AudioCache {
    maxEntries;
    map = new Map();
    constructor(maxEntries = 100) {
        this.maxEntries = maxEntries;
    }
    static key(parts) {
        return (0, crypto_1.createHash)("sha256").update(parts.join("\u0000")).digest("hex");
    }
    get(key) {
        const hit = this.map.get(key);
        if (hit) {
            this.map.delete(key);
            this.map.set(key, hit);
        }
        return hit;
    }
    set(key, value) {
        if (this.map.has(key))
            this.map.delete(key);
        this.map.set(key, value);
        while (this.map.size > this.maxEntries) {
            const oldest = this.map.keys().next().value;
            if (oldest === undefined)
                break;
            this.map.delete(oldest);
        }
    }
    get size() {
        return this.map.size;
    }
}
exports.AudioCache = AudioCache;
