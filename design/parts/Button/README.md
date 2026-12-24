# Button

The main action in a dialog, a menu or a result screen.

- Use one on a screen. It says what happens next in one or two words: "Lanjut", "Mulai", "Coba lagi".
- It is 56px high and at least 180px wide. On TitleScreen and TurnPhoneScreen it is 64px high with 28px text.
- Give it `children` and `onClick`.
- It has the ink outline. Inside the number panel, use the Oke key of NumberPad instead.
- For the second choice on the same screen, use QuietButton.
- Add the class `lm-button-off` and `disabled` when it cannot be tapped yet, such as "Pilih" before a child is chosen. It turns dark green, like Oke when it is off.
