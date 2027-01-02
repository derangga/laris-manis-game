// The end of a shift, which a hidden page and the last goodbye may both ask for. It is saved once, and
// then its report or its results show. A child who leaves from the pause card only has it saved.
export function endingOf(on: {
  readonly save: () => void;
  readonly hasReport: () => boolean;
  readonly report: () => void;
  readonly results: () => void;
}) {
  let saved = false;
  let ended = false;
  const save = () => {
    if (!saved) {
      saved = true;
      on.save();
    }
  };
  return {
    get ended() {
      return ended;
    },
    save,
    end() {
      if (ended) {
        return;
      }
      ended = true;
      save();
      if (on.hasReport()) {
        on.report();
      } else {
        on.results();
      }
    },
  };
}
