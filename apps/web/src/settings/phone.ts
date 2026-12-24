export const isIPhone = (userAgent: string) => userAgent.includes("iPhone");

// `standalone` is Safari's own, for the Home Screen.
export function runsFromHomeScreen(
  matches: (query: string) => boolean,
  standalone: boolean | undefined,
) {
  return matches("(display-mode: standalone), (display-mode: fullscreen)") || standalone === true;
}
