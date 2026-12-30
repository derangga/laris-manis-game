import { present } from "../present";

// The tracks as data. One entry is one bar: the chord, then the melody in eighths.
export type TrackName =
  | "warung"
  | "map"
  | "night"
  | "bakery"
  | "market"
  | "minimarket"
  | "hypermarket"
  // The four versions of `branches`, one for each city, and the ending.
  | "bandung"
  | "yogya"
  | "bali"
  | "jakarta"
  | "home";
export type Instrument =
  | "marimba"
  | "pluck"
  | "shaker"
  | "bell"
  | "flute"
  | "metal"
  | "smallMetal"
  | "horn";
export type Note = { beat: number; instrument: Instrument; midi: number };
export type Track = { bpm: number; beats: number; notes: ReadonlyArray<Note> };

// Bass, then three chord tones, as MIDI numbers.
const CHORDS = new Map(
  Object.entries({
    C: [48, 60, 64, 67],
    Am: [45, 57, 60, 64],
    F: [41, 57, 60, 65],
    G: [43, 59, 62, 67],
    Dm: [50, 57, 62, 65],
    Em: [40, 59, 64, 67],
    Fmaj7: [41, 57, 60, 64],
    Am7: [45, 55, 60, 64],
    Cmaj7: [48, 59, 64, 67],
    G6: [43, 59, 62, 64],
    Dm7: [38, 57, 60, 65],
  } satisfies Record<string, [number, number, number, number]>),
);

// Melody signs, from B4 up: "1" is C5, "8" is C6. A dot is a rest.
const MELODY = "0123456789a";
const SCALE = [71, 72, 74, 76, 77, 79, 81, 83, 84, 86, 88];

type Score = {
  bpm: number;
  // Eighths of one bar, which sets its length: 0 bass, 5 its fifth, 1 to 3 one chord tone, c the whole chord.
  strings: string;
  // Eighths of one bar: x a shake, o a lighter one.
  shaker?: string;
  // Strings, horn and metallophone play the melody an octave down. "both": marimba, and strings under it
  // on every second beat. "turns": two metallophones, a bar each, the second one smaller and higher.
  lead: "marimba" | "pluck" | "bell" | "both" | "flute" | "metal" | "horn" | "turns";
  bars: ReadonlyArray<string>;
};

const LOW: ReadonlySet<Score["lead"]> = new Set(["pluck", "metal", "horn"] as const);

export function track({ bpm, strings, shaker, lead, bars }: Score): Track {
  const notes: Array<Note> = [];
  const barBeats = strings.length / 2;
  bars.forEach((bar, b) => {
    const [name = "", melody = ""] = bar.split(" ");
    if (melody.length !== strings.length || (shaker && shaker.length !== strings.length)) {
      throw new Error(`Wrong length in bar "${bar}"`);
    }
    const [bass, ...tones] = present(CHORDS.get(name), `the chord of bar "${bar}"`);
    for (let step = 0; step < strings.length; step++) {
      const beat = b * barBeats + step / 2;
      const add = (instrument: Instrument, midi: number, late = 0) =>
        notes.push({ beat: beat + late, instrument, midi });
      const sign = present(melody[step], "a melody sign");
      if (sign !== ".") {
        const pitch = present(SCALE[MELODY.indexOf(sign)], `the pitch of "${sign}"`);
        if (lead === "both") {
          add("marimba", pitch);
          // Only on the beat, or it is louder than the other tracks.
          if (step % 4 === 0) {
            add("pluck", pitch - 12);
          }
        } else if (lead === "turns") {
          add(b % 2 ? "smallMetal" : "metal", pitch + (b % 2) * 12);
        } else {
          add(lead, pitch - (LOW.has(lead) ? 12 : 0));
        }
      }
      const string = present(strings[step], "a string sign");
      if (string === "0") {
        add("pluck", bass);
      } else if (string === "5") {
        add("pluck", bass + 7);
      }
      // A little apart, like a strum.
      else if (string === "c") {
        tones.forEach((midi, i) => add("pluck", midi, i * 0.03));
      } else if (string !== ".") {
        add("pluck", present(tones[Number(string) - 1], `the chord tone ${string}`));
      }
      const shake = shaker?.[step];
      // A lighter shake is the same sound, played higher and so shorter.
      if (shake === "x" || shake === "o") {
        add("shaker", shake === "x" ? 60 : 65);
      }
    }
  });
  return { bpm, beats: bars.length * barBeats, notes };
}

// A A' B A'' C A'''
// oxfmt-ignore
const WARUNG_BARS = [
  "C 3.5.8.6.", "Am 5..3....", "F 6.86.5..", "G 3.2.....",
  "C 3.5.8.6.", "Am 9..8....", "F 6.86.53.", "C 2.1.....",
  "F 8..8a.9.", "C 8.6.....", "Dm 9..98.6.", "G 5.......",
  "C 3535.8..", "Am 6.5.3...", "F 6868.9..", "G 5.......",
  "Am ....5.6.", "F 8.......", "C ....3.5.", "G 2.......",
  "C 3.5.8.6.", "Am 5..3....", "F 6.8.9.a.", "C 8.......",
];

// The one melody of World 6, ours and no folk song. A A' B B' A'' C
// oxfmt-ignore
const BRANCH_BARS = [
  "C 1.35.65.", "Am 8.65.3..", "F 4.68.a8.", "G 9.75.2..",
  "C 1.35.65.", "Am 8.65.3..", "Dm 46.9.86.", "G 5...023.",
  "F 88..6.4.", "C 55..3.1.", "F 4.6.8.a.", "G 97..5...",
  "Am 66..8.6.", "Em 55..7.5.", "Dm 6.42.46.", "G 5.7.9...",
  "C 1.35.65.", "Am 8.a8.6..", "F 4.68.a8.", "G 9.75.7..",
  "C 8..9a.8.", "F 6..86.4.", "G 5.72..3.", "C 1.......",
];

// Only the lead tells the cities apart.
const branches = (lead: Score["lead"]) =>
  track({ bpm: 100, strings: "0.2.5.3.", shaker: "..x...o.", lead, bars: BRANCH_BARS });

export const TRACKS: Record<TrackName, Track> = {
  warung: track({
    bpm: 100,
    strings: "0.c.5.c.",
    shaker: ".o.x.o.x",
    lead: "marimba",
    bars: WARUNG_BARS,
  }),
  map: track({
    bpm: 88,
    strings: "0.125.3.",
    shaker: "..x...o.",
    lead: "marimba",
    // oxfmt-ignore
    bars: [
      "C 5...3...", "F 6...5...", "Am 3...2.3.", "G 5.......",
      "C 8...6...", "Am 5...3...", "Dm 2...3.5.", "G 2.......",
      "C 5...3...", "F 6...8...", "G 6.5.3.2.", "C 1.......",
      "F ....3.5.", "C 6...5...", "Dm ....2.3.", "G 5...3...",
      "C 8...9...", "Am 8...6...", "G 5.3.2.3.", "C 1.......",
    ],
  }),
  night: track({
    bpm: 66,
    strings: "0.1.2.3.",
    lead: "pluck",
    // oxfmt-ignore
    bars: [
      "Fmaj7 ........", "Cmaj7 ....5...", "Am7 6.......", "G6 ....3...",
      "Fmaj7 ........", "Em ....3.5.", "Dm7 6...5...", "Cmaj7 3.......",
      "Am7 ........", "Fmaj7 ....8...", "Cmaj7 5.......", "G6 ....2...",
      "Fmaj7 3...5...", "G6 6...5...", "Am7 3...2...", "Cmaj7 3.......",
    ],
  }),
  // A waltz: A A' B A''
  bakery: track({
    bpm: 96,
    strings: "0.c.c.",
    shaker: "..x.o.",
    lead: "marimba",
    // oxfmt-ignore
    bars: [
      "C 3...5.", "Am 8..76.", "F 4...6.", "G 5.....",
      "C 3...5.", "Am a...8.", "Dm7 9.8.6.", "G 7...5.",
      "C 3...5.", "Am 8..76.", "F 4...6.", "G 5.....",
      "F 6...8.", "C 5...3.", "G 5..32.", "C 1.....",
      "Fmaj7 6.8.a.", "Em a..97.", "Dm 9...6.", "Am 8.....",
      "F 4.6.8.", "C a...8.", "Dm7 9..86.", "G 5...2.",
      "C 3...5.", "Am 8..76.", "F 4...6.", "G 5...9.",
      "Em a..87.", "F 8...6.", "C 5..31.", "G 0...2.",
    ],
  }),
  // A A' B A''
  market: track({
    bpm: 104,
    strings: "0..c5.c.",
    shaker: "x.oxx.ox",
    lead: "pluck",
    // oxfmt-ignore
    bars: [
      "C 5.356.5.", "F 6.468.6.", "G 7.572.4.", "C 3.21.1..",
      "C 5.356.5.", "Am 8.68a.8.", "Dm 9.86.42.", "G 5.77.2..",
      "F 88.6.46.", "C 55.3.13.", "Dm 99.8.68.", "G 77.5.2..",
      "F 8.8a9.8.", "Em 7.79.5..", "Am 6.65.36.", "G 5.4.2...",
      "C 5.356.5.", "F 6.468.9.", "G a.97.75.", "C 8..5.3..",
      "F 46.68.4.", "C 35.58.3.", "G 24.57.9.", "C 8.8.1...",
    ],
  }),
  // A A' B, and the G at the end leads back to the start.
  minimarket: track({
    bpm: 104,
    strings: "0.2.5.3.",
    lead: "bell",
    // oxfmt-ignore
    bars: [
      "C 5..8..a.", "Am 8.6.3...", "F 4..6..8.", "G 9.7.5...",
      "C 5..8..a.", "Em a.7.5...", "Dm 9.6.4.2.", "G 5.......",
      "C a.8.5.8.", "Am 6...8...", "F 8.6.4.6.", "G 7.9.7...",
      "C a.8.5.3.", "F 4.6.8...", "G 5.42.0..", "C 1.......",
      "F 6.8.6.4.", "C 3.5.8...", "Dm 4.6.9...", "Am a.8.6...",
      "F 8..96.4.", "Em 3.5.7...", "Dm 6.4.2.4.", "G 5...7.9.",
    ],
  }),
  // A B A'
  hypermarket: track({
    bpm: 108,
    strings: "0.2.5.3.",
    shaker: ".x.o.x.o",
    lead: "both",
    // oxfmt-ignore
    bars: [
      "C 1.35.8..", "Am 6.53.6..", "F 4.68.a..", "G 9.75.5..",
      "C 1.35.8..", "Em 7.53.7..", "Dm 2.46.9..", "G 75.2....",
      "F 88.6.4.6", "C 55.3.1.3", "Dm 99.6.4.6", "Am 886.3...",
      "F 8a.86.4.", "Em 79.75.3.", "Dm 6.89.6.4", "G 5.7.9...",
      "C 1.35.8a.", "Am 8.6..53.", "F 4.68.a9.", "G 9.75.2..",
      "C a.85.3.5", "F 6.8a.86.", "G 975.420.", "C 1...8...",
    ],
  }),
  bandung: branches("flute"),
  yogya: branches("metal"),
  bali: branches("turns"),
  jakarta: branches("horn"),
  // Only the strings, with no strum over the melody.
  home: track({ bpm: 80, strings: "0.1.2.3.", lead: "pluck", bars: WARUNG_BARS }),
};
