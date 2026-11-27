/**
 * Roman numerals for the chord row.
 *
 * Every numeral is measured from the parallel major of the key. In a minor
 * key that is the borrowed-flat convention: natural-minor III, VI, and VII
 * sit a semitone under the major scale, so they read ♭III, ♭VI, and ♭VII.
 * The same spelling is used in every key. Chord quality sets the case
 * (minor and diminished are lowercase) and keeps a suffix such as 7, maj7,
 * °, or sus. Slash bass does not change the numeral; it comes from the root.
 *
 * A major triad or dominant 7 a perfect fifth above the next chord is a
 * secondary dominant (V/x or V7/x) only when that next chord is present,
 * is not the tonic, and this chord is not itself the tonic. Otherwise the
 * diatonic numeral stands.
 *
 * The compound key "Dm/F" is the one historical exception. Its numerals stay
 * exactly as the old hard-coded function wrote them: D minor except chorus
 * and vamp, which are F major, including "II (V of V)", "V/ii", "V/vi",
 * and "♭VII (→♭III)".
 */

const ROMAN_PC = {
  C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5,
  "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11,
};
const ROMAN_LETTER = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const ROMAN_DEGREE = ["I", "II", "III", "IV", "V", "VI", "VII"];
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const FLAT = "♭";
const SHARP = "♯";

/** Header key is demo.keys; section.key wins when a section names its own. */
export function harmonyKeyFor(demo, sec) {
  if (sec && sec.key != null && String(sec.key).trim() !== "") return String(sec.key).trim();
  const fromHeader = demo && demo.keys != null ? String(demo.keys).trim() : "";
  if (fromHeader) return fromHeader;
  const fromKey = demo && demo.key != null ? String(demo.key).trim() : "";
  return fromKey;
}

/**
 * @param {string} chord
 * @param {string} kind section kind (only the Dm/F legacy path reads it)
 * @param {string} nextChord next bar in the current view; "" on the last bar
 * @param {string} key demo.keys, or section.key when the section has one
 */
export function romanFor(chord, kind, nextChord, key) {
  const keyStr = key == null ? "" : String(key).trim();
  if (keyStr === "Dm/F") return legacyRomanForDmF(chord, kind, nextChord);
  if (!chord || !String(chord).trim()) return "";
  const parsed = parseRomanChord(chord);
  if (!parsed) return "";
  const tonic = parseRomanKey(keyStr);
  const applied = secondaryDominant(parsed, nextChord, tonic);
  if (applied) return applied;
  return degreeNumeral(parsed, tonic, true);
}

function legacyRomanForDmF(chord, kind, nextChord) {
  if (!chord) return "";
  const inF = kind === "chorus" || kind === "vamp";
  if (inF && chord === "G") return "II (V of V)";
  if (inF && chord === "D" && (nextChord === "Gm" || nextChord === "G")) return "V/ii";
  if (inF && chord === "A" && (nextChord === "Dm" || nextChord === "D")) return "V/vi";
  if (!inF && chord === "E") return "II (V of V)";
  if (!inF && chord === "A") return "V";
  if (!inF && chord === "C" && nextChord === "F") return "♭VII (→♭III)";
  const dm = { Dm:"i", D:"I", Am:"v", A:"V", C:"♭VII", Cm:"♭vii", Bb:"♭VI", Bbm:"♭vi", Gm:"iv", G:"IV", F:"♭III", Ab:"♭V", Eb:"♭II", Db:"♭i", Em:"ii" };
  const f = { F:"I", C:"V", Cm:"v", Bb:"IV", Bbm:"iv", Dm:"vi", D:"VI", Am:"iii", A:"III", Gm:"ii", G:"II", Ab:"♭III", Eb:"♭VII", Db:"♭VI" };
  return (inF ? f : dm)[chord] || "";
}

function normAcc(acc) {
  if (!acc) return "";
  if (acc === "♯" || acc === "#") return "#";
  if (acc === "♭" || acc === "b") return "b";
  return acc;
}

function parseRomanKey(raw) {
  const head = String(raw ?? "").trim().split(/[/\s,|]/)[0].trim();
  const m = head.match(/^([A-Ga-g])([#b♯♭]?)(m|min|minor|maj|major)?$/);
  if (!m) return { letter: "C", pc: 0, minor: false, label: "C" };
  const letter = m[1].toUpperCase();
  const acc = normAcc(m[2] || "");
  const name = letter + acc;
  const pc = ROMAN_PC[name];
  if (pc == null) return { letter: "C", pc: 0, minor: false, label: "C" };
  const qual = (m[3] || "").toLowerCase();
  const minor = qual === "m" || qual === "min" || qual === "minor";
  return { letter, pc, minor, label: name + (minor ? "m" : "") };
}

function parseRomanChord(sym) {
  const s = String(sym || "").trim();
  if (!s) return null;
  const m = s.match(/^([A-Ga-g])([#b♯♭]?)(maj7|maj|min7|min|m7|m|dim7|dim|aug|sus4|sus2|sus|add9|add2|7|6|9)?(?:\/([A-Ga-g])([#b♯♭]?))?$/);
  if (!m) return null;
  const letter = m[1].toUpperCase();
  const acc = normAcc(m[2] || "");
  const name = letter + acc;
  const pc = ROMAN_PC[name];
  if (pc == null) return null;
  return { letter, pc, q: (m[3] || "").toLowerCase(), symbol: s };
}

function minorCase(q) {
  return q === "m" || q === "min" || q === "m7" || q === "min7" || q === "dim" || q === "dim7";
}

function suffixFor(q) {
  if (q === "7" || q === "m7" || q === "min7") return "7";
  if (q === "maj7") return "maj7";
  if (q === "dim") return "°";
  if (q === "dim7") return "°7";
  if (q === "sus" || q === "sus2" || q === "sus4") return q;
  if (q === "aug" || q === "6" || q === "9" || q === "add9" || q === "add2") return q;
  return "";
}

function isDominantQuality(q) {
  return q === "" || q === "maj" || q === "7" || q === "9";
}

function accidental(delta) {
  if (delta === 1) return SHARP;
  if (delta === -1) return FLAT;
  if (delta === 2) return SHARP + SHARP;
  if (delta === -2) return FLAT + FLAT;
  return "";
}

/** Numeral of one chord against the parallel major. Suffix omitted for V/x targets. */
function degreeNumeral(parsed, key, withSuffix) {
  const deg = (ROMAN_LETTER[parsed.letter] - ROMAN_LETTER[key.letter] + 7) % 7;
  const expected = (key.pc + MAJOR_STEPS[deg]) % 12;
  let delta = (parsed.pc - expected + 12) % 12;
  if (delta > 6) delta -= 12;
  const name = ROMAN_DEGREE[deg];
  const body = minorCase(parsed.q) ? name.toLowerCase() : name;
  return accidental(delta) + body + (withSuffix ? suffixFor(parsed.q) : "");
}

function secondaryDominant(parsed, nextChord, key) {
  if (!nextChord || !isDominantQuality(parsed.q)) return null;
  if (parsed.pc === key.pc) return null;
  const next = parseRomanChord(nextChord);
  if (!next || next.pc === key.pc) return null;
  if ((parsed.pc - next.pc + 12) % 12 !== 7) return null;
  const suf = parsed.q === "7" ? "7" : parsed.q === "9" ? "9" : "";
  return "V" + suf + "/" + degreeNumeral(next, key, false);
}
