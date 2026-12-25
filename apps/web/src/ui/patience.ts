// `value` is 100 to 0.
export const patienceLevel = (value: number) => {
  if (value > 50) {
    return "good";
  }
  return value > 25 ? "mid" : "low";
};
