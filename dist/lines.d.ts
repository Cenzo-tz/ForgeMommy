import { MommyMode, PhraseKey } from "./types";
/**
 * Line packs. {name} is replaced with the spoken name of whoever was passed
 * in, {reason} with an optional scold reason. Every mode covers every phrase.
 * No contractions: the Japanese voice drops/mangles them ("Who's" loses the
 * "who"), so always write full forms ("Who is", "I am", "Do not").
 */
export declare const LINES: Record<MommyMode, Record<PhraseKey, string[]>>;
export declare const MODES: MommyMode[];
export declare function isMode(value: string): value is MommyMode;
export declare function pickLine(mode: MommyMode, phrase: PhraseKey, name: string, reason?: string): string;
