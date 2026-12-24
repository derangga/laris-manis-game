# Receipt

The sum and the player's answer, on torn paper. It never shows the total for the player.

- `prices` is a list. Use null for a price that is not checked yet, and it shows a question mark.
- With four or five prices, the sum gets smaller by itself.
- `state` is `typing`, `wrong` or `right`. After a wrong answer, empty `typed` so the player can start again.
- For change, pass `change` with `paid` and `total` instead of `prices`. It shows "20 − 12 =" and "Kembali", with two coins in the box while the player picks. Pass the amount in `typed` only when the change is right.
- For a multiplication, pass `sum` with `a`, `b` and `op` instead of `prices`. It shows "6 × 3 =". The number of pieces comes first, as in school. Use null for a price that is not checked yet.
- For a half price, pass `sum` with `op: ':'` and `b: 2`. It shows "24 : 2 =" and "Setengah", with the division sign used in Indonesian schools.
- For "buy 2, get 1 free", pass `pieces`. It shows "6 buah" and "Dibayar", and the player types how many pieces to pay for.
- For World 6, pass `sum` and `label` together. `op: '%'` shows "25% dari 80 =" with `b` as the percentage, `op: '−'` a subtraction, and `op: ':'` a price in shells divided by 5. `label` is the word beside the answer, such as "Potongan", "Harga baru", "2 kotak" or "Untung".
- `part` adds small dots for an order with more than one sum: green is done, yellow is now. With `label`, the dots move under the label, so sums with three-digit numbers fit.
- While packing, pass `boxes`. It shows "Isi 10" and the full boxes, such as 0/1.
- It has no outline, because it sits on the dark panel.
- It is 203px wide inside the panel. Five prices fit when only one has two digits.
