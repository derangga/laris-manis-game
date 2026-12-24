# PauseDialog

Pause during a shift, and the settings everywhere else.

- During a shift it has Lanjut, Ulangi and Peta on the left and the settings on the right.
- With `settingsOnly` it holds only the settings and a close button, for the title and the map.
- `settings` has `sound`, `music`, `language` and `noTimer`. `onChange` gets the whole new object.
- No-timer mode works right away, also in the middle of a shift: the clock and the patience bar disappear.
- `onContinue` closes it. During a shift, show Countdown next.
