/**
 * Roman numerals under the chord row.
 *
 * The private Dm/F song is pinned to the numerals player.js romanFor returned
 * before the key-aware rewrite. The walk matches makeChords: the view is
 * section.first .. section.end - 1, next is the next bar's chord inside that
 * view (empty on the last bar), and kind is the section kind.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));

function loadRomanForFromPlayer() {
  const src = readFileSync(join(root, "../public/js/player.js"), "utf8");
  const m = src.match(/function romanFor\(chord, kind, nextChord\) \{[\s\S]*?\n  \}/);
  if (!m) throw new Error("could not find romanFor(chord, kind, nextChord) in player.js");
  return new Function(`${m[0]}\nreturn romanFor;`)();
}

function sectionView(sec, barChords, romanFor) {
  const n = sec.end - sec.first;
  const bars = [];
  for (let i = 0; i < n; i++) {
    const bar = sec.first + i;
    const chord = barChords[bar] ?? "";
    const next = i + 1 < n ? (barChords[bar + 1] ?? "") : "";
    bars.push({ bar, chord, next, roman: romanFor(chord, sec.kind, next) });
  }
  return {
    id: sec.id,
    name: sec.name,
    kind: sec.kind,
    viewLo: sec.first,
    viewHi: sec.end - 1,
    n,
    bars,
  };
}

describe("private Dm/F roman numerals (pinned to the pre-rewrite function)", () => {
  const fixture = JSON.parse(readFileSync(join(root, "fixtures/private-dm-f-harmony.json"), "utf8"));
  const expected = JSON.parse(readFileSync(join(root, "fixtures/private-dm-f-harmony.expected.json"), "utf8"));
  const romanFor = loadRomanForFromPlayer();

  it("walks every section view the chord row renders", () => {
    expect(fixture.keys).toBe("Dm/F");
    const got = fixture.secs.map((sec) => sectionView(sec, fixture.barChords, romanFor));
    const cellCount = got.reduce((n, sec) => n + sec.bars.length, 0);
    expect(cellCount).toBe(expected.cellCount);
    expect(cellCount).toBe(84);
    expect(got).toEqual(expected.sections);
  });

  it("pins every chord the old function knows, including its special labels", () => {
    expect(expected.lookup.length).toBeGreaterThan(0);
    for (const row of expected.lookup) {
      expect(romanFor(row.chord, row.kind, row.next), `${row.kind} ${row.chord} next=${row.next}`).toBe(row.roman);
    }
    const labels = new Set(expected.lookup.map((row) => row.roman));
    expect(labels.has("II (V of V)")).toBe(true);
    expect(labels.has("V/ii")).toBe(true);
    expect(labels.has("V/vi")).toBe(true);
    expect(labels.has("♭VII (→♭III)")).toBe(true);
  });
});
