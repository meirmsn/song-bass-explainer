/**
 * Roman numerals under the chord row.
 *
 * Private Dm/F output is pinned to the numerals the old romanFor returned.
 * The walk matches makeChords: the view is section.first .. section.end - 1,
 * next is the next bar's chord inside that view (empty on the last bar),
 * and kind is the section kind. The key is the section key when it has one,
 * otherwise the header key (demo.keys).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { romanFor, harmonyKeyFor } from "../src/roman.mjs";

const root = dirname(fileURLToPath(import.meta.url));

function loadJson(rel) {
  return JSON.parse(readFileSync(join(root, rel), "utf8"));
}

function playerRomanModule() {
  const src = readFileSync(join(root, "../public/js/player.js"), "utf8");
  const m = src.match(/\/\/ ROMAN_MODULE_START\n([\s\S]*?)\n[ ]*\/\/ ROMAN_MODULE_END/);
  if (!m) throw new Error("roman module markers missing from player.js");
  return m[1].split("\n").map((line) => (line.startsWith("  ") ? line.slice(2) : line)).join("\n").trim();
}

function srcRomanModule() {
  return readFileSync(join(root, "../src/roman.mjs"), "utf8").replace(/^export /gm, "").trim();
}

/** Same bar window makeChords uses for one section. */
function sectionNumerals(demo, sec) {
  const bars = demo.raw.map((r) => ({ bar: r[0], chord: r[2] }));
  const key = harmonyKeyFor(demo, sec);
  const n = sec.end - sec.first;
  const out = [];
  for (let i = 0; i < n; i++) {
    const b = bars[sec.first + i];
    const next = i + 1 < n ? bars[sec.first + i + 1].chord : "";
    out.push({ bar: b.bar, chord: b.chord || "", next: next || "", roman: romanFor(b.chord, sec.kind, next, key) });
  }
  return out;
}

describe("roman module stays the player copy", () => {
  it("player.js embeds src/roman.mjs and passes the section key", () => {
    expect(playerRomanModule()).toBe(srcRomanModule());
    const src = readFileSync(join(root, "../public/js/player.js"), "utf8");
    expect(src).toContain("romanFor(b.chord, kind, next, key)");
    expect(src).toContain("harmonyKeyFor(demo, sec)");
  });
});

describe("private Dm/F roman numerals (pinned)", () => {
  const fixture = loadJson("fixtures/private-dm-f-harmony.json");
  const expected = loadJson("fixtures/private-dm-f-harmony.expected.json");

  function pinned(chord, kind, next) {
    return romanFor(chord, kind, next, fixture.keys);
  }

  it("walks every section view the chord row renders", () => {
    expect(fixture.keys).toBe("Dm/F");
    const got = fixture.secs.map((sec) => {
      const n = sec.end - sec.first;
      const bars = [];
      for (let i = 0; i < n; i++) {
        const bar = sec.first + i;
        const chord = fixture.barChords[bar] ?? "";
        const next = i + 1 < n ? (fixture.barChords[bar + 1] ?? "") : "";
        bars.push({ bar, chord, next, roman: pinned(chord, sec.kind, next) });
      }
      return { id: sec.id, name: sec.name, kind: sec.kind, viewLo: sec.first, viewHi: sec.end - 1, n, bars };
    });
    const cellCount = got.reduce((n, sec) => n + sec.bars.length, 0);
    expect(cellCount).toBe(84);
    expect(cellCount).toBe(expected.cellCount);
    expect(got).toEqual(expected.sections);
  });

  it("keeps the old lookup, including its special labels", () => {
    expect(expected.lookup.length).toBeGreaterThan(0);
    for (const row of expected.lookup) {
      expect(pinned(row.chord, row.kind, row.next), `${row.kind} ${row.chord} next=${row.next}`).toBe(row.roman);
    }
    const labels = new Set(expected.lookup.map((row) => row.roman));
    expect(labels.has("II (V of V)")).toBe(true);
    expect(labels.has("V/ii")).toBe(true);
    expect(labels.has("V/vi")).toBe(true);
    expect(labels.has("♭VII (→♭III)")).toBe(true);
  });
});

/** Every bar of each public demo, in section order. Minor keys use ♭III ♭VI ♭VII. */
const PUBLIC = {
  "pocket-funk": {
    intro: ["i7", "i7", "i7", "i7"],
    a1: ["i7", "i7", "i7", "i7", "i7", "i7", "i7", "i7"],
    a2: ["i7", "i7", "i7", "i7", "i7", "i7", "i7", "i7"],
    b1: ["IV7", "IV7", "IV7", "IV7", "IV7", "IV7", "IV7", "IV7"],
    a3: ["i7", "i7", "i7", "i7", "i7", "i7"],
    br: ["V7", "V7", "V7"],
    out: ["i7", "i7", "i7"],
  },
  "radio-pop": {
    intro: ["I", "I", "I", "I"],
    v1: ["I", "I", "V", "V", "vi", "vi", "IV", "IV"],
    pre: ["ii", "ii", "V7", "V7"],
    ch1: ["I", "V", "vi", "IV", "I", "V", "vi", "IV"],
    v2: ["I", "I", "V", "V", "vi", "vi", "IV", "IV"],
    br: ["vi", "vi", "IV", "IV", "I", "I", "V7", "V7"],
    ch2: ["I", "V", "vi", "IV", "I", "I", "I", "I"],
  },
  "backbeat-rock": {
    intro: ["i", "i", "i", "i"],
    v1: ["i", "i", "♭III", "♭III", "♭VII", "♭VII", "iv", "iv"],
    pre: ["♭VI", "♭VI", "V7", "V7"],
    ch1: ["i", "♭VI", "♭III", "♭VII", "i", "♭VI", "♭III", "♭VII"],
    v2: ["i", "i", "♭III", "♭III", "♭VII", "♭VII", "iv", "iv"],
    br: ["♭VI", "♭VI", "♭III", "♭III", "♭VII", "♭VII", "V7", "V7"],
    ch2: ["i", "♭VI", "♭III", "♭VII", "i", "i", "i", "i"],
  },
};

describe("public demo roman numerals", () => {
  for (const slug of ["pocket-funk", "radio-pop", "backbeat-rock"]) {
    it(`${slug} numbers every chord in every section from its key`, () => {
      const demo = loadJson(`../work/demo-${slug}/demo-data.json`);
      expect(demo.raw.every((r, i) => r[0] === i)).toBe(true);
      const want = PUBLIC[slug];
      expect(demo.secs.map((s) => s.id)).toEqual(Object.keys(want));
      for (const sec of demo.secs) {
        const got = sectionNumerals(demo, sec);
        expect(got.map((b) => b.roman), sec.id).toEqual(want[sec.id]);
        expect(harmonyKeyFor(demo, sec)).toBe(demo.keys);
      }
    });
  }

  it("uses a section key when the section has one", () => {
    expect(harmonyKeyFor({ keys: "Dm/F" }, { kind: "verse" })).toBe("Dm/F");
    expect(harmonyKeyFor({ keys: "Dm/F" }, { kind: "verse", key: "F" })).toBe("F");
    expect(harmonyKeyFor({ keys: "C", key: "Am" }, {})).toBe("C");
    expect(harmonyKeyFor({ key: "Em" }, null)).toBe("Em");
    expect(romanFor("Bb", "verse", "", "F")).toBe("IV");
    expect(romanFor("Bb", "verse", "", "Dm/F")).toBe("♭VI");
  });
});

describe("roman qualities, borrowing, and secondary dominants", () => {
  it("keeps quality case and suffix, and ignores slash bass", () => {
    expect(romanFor("Am7", "verse", "", "Am")).toBe("i7");
    expect(romanFor("D7", "chorus", "", "Am")).toBe("IV7");
    expect(romanFor("E7", "bridge", "", "Am")).toBe("V7");
    expect(romanFor("Cmaj7", "verse", "", "C")).toBe("Imaj7");
    expect(romanFor("Dm", "verse", "", "C")).toBe("ii");
    expect(romanFor("Bdim", "verse", "", "C")).toBe("vii°");
    expect(romanFor("Bdim7", "verse", "", "C")).toBe("vii°7");
    expect(romanFor("Gsus", "verse", "", "C")).toBe("Vsus");
    expect(romanFor("Gsus4", "verse", "", "C")).toBe("Vsus4");
    expect(romanFor("C/E", "verse", "", "C")).toBe("I");
    expect(romanFor("Am7/G", "verse", "", "C")).toBe("vi7");
    expect(romanFor("", "verse", "C", "C")).toBe("");
  });

  it("spells borrowed chords with ♭ and ♯ against the parallel major", () => {
    expect(romanFor("Bb", "verse", "", "C")).toBe("♭VII");
    expect(romanFor("Ab", "verse", "", "C")).toBe("♭VI");
    expect(romanFor("Eb", "verse", "", "C")).toBe("♭III");
    expect(romanFor("F#", "verse", "", "C")).toBe("♯IV");
    expect(romanFor("C", "chorus", "", "Em")).toBe("♭VI");
    expect(romanFor("G", "chorus", "", "Em")).toBe("♭III");
    expect(romanFor("D", "chorus", "", "Em")).toBe("♭VII");
    expect(romanFor("D#", "verse", "", "Em")).toBe("VII");
    expect(romanFor("B7", "pre", "", "Em")).toBe("V7");
  });

  it("writes V/x only when the next chord is that target", () => {
    expect(romanFor("D", "chorus", "Gm", "F")).toBe("V/ii");
    expect(romanFor("D", "chorus", "G", "F")).toBe("V/II");
    expect(romanFor("A", "chorus", "Dm", "F")).toBe("V/vi");
    expect(romanFor("D", "chorus", "", "F")).toBe("VI");
    expect(romanFor("D7", "verse", "G", "C")).toBe("V7/V");
    expect(romanFor("D", "verse", "Am", "C")).toBe("II");
    expect(romanFor("G7", "verse", "C", "C")).toBe("V7");
    expect(romanFor("E7", "bridge", "Am", "Am")).toBe("V7");
    expect(romanFor("A7", "verse", "D7", "Am")).toBe("I7");
    expect(romanFor("G", "chorus", "C", "F")).toBe("V/V");
    expect(romanFor("G", "chorus", "", "Dm/F")).toBe("II (V of V)");
    expect(romanFor("C", "verse", "F", "Dm/F")).toBe("♭VII (→♭III)");
  });
});
