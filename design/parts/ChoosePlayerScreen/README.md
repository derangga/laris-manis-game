# ChoosePlayerScreen

The child chooses to be Bimo or Tala.

- It comes right after OpeningScreen, and the World 1 map comes next. Nobody is chosen in advance, so "Pilih" is off until the child taps a card.
- After a tap the button says "Pilih Bimo" or "Pilih Tala". It calls `onDone` with `bimo` or `tala`. `onChoose` gets every tap on a card.
- `chosen` is the child to show first.
- `again` is for coming back from PlayerButton on a map. It adds the back button, `onBack`, which keeps the old choice, and "Lihat cerita", `onStory`, which plays the opening again. Set `chosen` too.
- After the opening is played again, come back to this screen.
- Changing the choice never changes stars or open stages.
