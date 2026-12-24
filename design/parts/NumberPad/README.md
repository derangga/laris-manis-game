# NumberPad

The keys a player uses to type the total. Try it here: tap 1, 2 and Oke.

- It fills the space under the Receipt, inside a `lm-panel` that is 232px wide.
- `onKey` receives "0" to "9", "del" or "ok".
- Set `canCheck` to true when every price is known and an answer is typed. Until then, Oke stays dark.
- It is always visible during a shift. While the customer pays, taps on it do nothing. While the drawer is open, Hapus takes back the last coin and Oke gives the change.
- On a 640 x 360 screen each key is 62 x 50px. Do not add a row.
