# Dialog

Stops the game for one message and one button.

- `title` is one short line. `action` is the button, and `onAction` runs when it is tapped.
- Pause, results and failed shifts have their own parts now: PauseDialog, ResultScreen and ClosedScreen. Use Dialog for any other message with one button.
- It covers the whole screen, number panel included. Place it inside the screen, which needs `position: relative`.
- It is 340px wide, so it fits a 640 x 360 screen with space around it.
- Move the focus to the button when it opens.
