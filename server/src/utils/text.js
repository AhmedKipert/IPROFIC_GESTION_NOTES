const MOJIBAKE_HINT = /[ÃÂ]|â€[™šœ]|\xC2\xA0/;

// Caractères Windows‑1252 souvent produits quand de l’UTF‑8 est lu comme du Latin‑1.
const CP1252_EXTRA = new Map([
   ['€', 0x80],
   ['‚', 0x82],
   ['ƒ', 0x83],
   ['„', 0x84],
   ['…', 0x85],
   ['†', 0x86],
   ['‡', 0x87],
   ['ˆ', 0x88],
   ['‰', 0x89],
   ['Š', 0x8a],
   ['‹', 0x8b],
   ['Œ', 0x8c],
   ['Ž', 0x8e],
   ['‘', 0x91],
   ['’', 0x92],
   ['“', 0x93],
   ['”', 0x94],
   ['•', 0x95],
   ['–', 0x96],
   ['—', 0x97],
   ['˜', 0x98],
   ['™', 0x99],
   ['š', 0x9a],
   ['›', 0x9b],
   ['œ', 0x9c],
   ['ž', 0x9e],
   ['Ÿ', 0x9f],
]);

const toByte = (character) => {
   const code = character.charCodeAt(0);
   if (code <= 0xff) return code;
   return CP1252_EXTRA.get(character) ?? null;
};

/**
 * Répare les chaînes encodées deux fois (UTF‑8 lu comme Windows‑1252/Latin‑1).
 * Les chaînes déjà valides sont retournées telles quelles.
 */
export const repairMojibake = (value) => {
   if (typeof value !== 'string' || !MOJIBAKE_HINT.test(value)) return value;
   const bytes = [];
   for (const character of value) {
      const byte = toByte(character);
      if (byte === null) return value;
      bytes.push(byte);
   }
   try {
      return new TextDecoder('utf-8', { fatal: true })
         .decode(Uint8Array.from(bytes))
         .replace(/\u00a0/g, ' ');
   } catch {
      return value;
   }
};
