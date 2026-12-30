import { present } from "../../present";

export const DURATION_MS = 120_000;

export function createMeasure() {
  let first: number | undefined;
  let last = 0;
  let frames = 0;
  let quick = 0;
  let slowest = 0;
  return {
    // `time` is a frame's timestamp. Returns the milliseconds measured so far.
    add(time: number) {
      if (first === undefined) {
        first = time;
      } else {
        const interval = time - last;
        frames++;
        if (interval < 20) {
          quick++;
        }
        slowest = Math.max(slowest, interval);
      }
      last = time;
      return time - first;
    },
    summary() {
      const average = frames ? (frames * 1000) / (last - present(first, "the first frame")) : 0;
      const share = frames ? quick / frames : 0;
      return { average, share, slowest, passed: average >= 58 && share >= 0.95 };
    },
  };
}

type Summary = ReturnType<ReturnType<typeof createMeasure>["summary"]>;

type Facts = {
  loadTime: number;
  screen: { width: number; height: number };
  pixelRatio: number;
  sideways: boolean;
  dev: boolean;
  still: boolean;
  userAgent: string;
  // What the page itself adds, a line each.
  more?: ReadonlyArray<string>;
};

// Rounded down, so a value under a limit never reads as the limit.
const down = (value: number) => (Math.floor(value * 10) / 10).toFixed(1);

function verdictOf({ passed }: Summary, { still }: Facts) {
  if (still) {
    return "no verdict. Run again with reduced motion off.";
  }
  return passed ? "passed" : "not passed";
}

export function reportText(summary: Summary, facts: Facts) {
  const { average, share, slowest } = summary;
  return [
    `Result: ${verdictOf(summary, facts)}`,
    `Average fps: ${down(average)}`,
    `Share under 20 ms: ${down(share * 100)}%`,
    `Slowest frame: ${slowest.toFixed(1)} ms`,
    `Load time: ${Math.round(facts.loadTime)} ms`,
    `Screen size: ${facts.screen.width} x ${facts.screen.height}`,
    `Pixel ratio: ${facts.pixelRatio}`,
    `Direction: ${facts.sideways ? "sideways" : "upright"}`,
    `Build: ${facts.dev ? "dev server" : "phone test"}`,
    `Reduced motion: ${facts.still ? "on" : "off"}`,
    `Browser: ${facts.userAgent}`,
    ...(facts.more ?? []),
  ].join("\n");
}
