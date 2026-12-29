// The end of a shift, which a hidden page and the last goodbye may both ask for. It is saved once, and
// then its report or its results show.
export function endingOf(on: {
  readonly save: () => void;
  readonly hasReport: () => boolean;
  readonly report: () => void;
  readonly results: () => void;
}) {
  let ended = false;
  return {
    get ended() {
      return ended;
    },
    end() {
      if (ended) {
        return;
      }
      ended = true;
      on.save();
      if (on.hasReport()) {
        on.report();
      } else {
        on.results();
      }
    },
  };
}
