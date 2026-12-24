# Customer

A person at the counter, built from separate parts that can move.

- `look` is `ibu`, `kid` or `bapak`, the regulars who follow Nenek to every shop. New in World 2: `ojek` (Bang Ojek), `koki` (Mas Koki), `tante` (Tante Rol), `kakek` (Kakek Caping) and `adik` (Adik Kuncir). New in World 3: `pos` (Pak Pos), `guru` (Bu Guru), `kribo` (Kak Kribo), and the wedding couple `mempelai` (Mbak Ayu) and `pengantin` (Mas Bagus). New in World 4: `satpam` (Pak Satpam), `dino` (Dik Dino), `lari` (Kak Lari), `koper` (Om Koper) and `pantai` (Tante Pantai). New in World 5: `kupon` (Bu Kupon), `kembar` (Si Kembar), `gamer` (Mas Gamer), `kuat` (Bang Kuat) and `piyama` (Om Piyama). New in World 6: `syal` (Teh Syal), `dalang` (Pak Dalang), `selancar` (Bli Selancar), `konten` (Kak Konten) and `cilik` (Bos Cilik). The wedding couple comes only in 3-4. In EndingScreen they are back in everyday clothes, as `ayu` and `bagus`.
- Si Kembar are two children in one `look`, so they order and pay together. Each has two hands. Move the patience bar up by 13 to 15px for them, or it covers their arms.
- Bang Kuat has his own thick arms and large fists for every pose. Never give him the normal arms.
- Bos Cilik is a child, so he is drawn at 84% and stands on the same line. Pak Dalang, Bli Selancar, Kak Konten and Bos Cilik hold or stand beside something at the left, which reaches up to 48px outside the box.
- Om Piyama yawns when he is `calm`.
- Never make a new customer by changing the colors of an old one. Give each one their own shape, such as a hat or hair.
- `mood` is `calm`, `sad` after a wrong answer, or `happy` once the total is right.
- `hands` follows the sale: `rest` while asking and while getting the bag, `pay` while holding out money, `wave` after the money is taken, `none` while waiting in the queue and while the drawer is open, `take` when they pick up the change.
- From World 2, set `note` to 10, 20, 50 or 100 to show the number on the note they hold. Above 100, the customer holds notes of 100 and then one 50, in a fan: 150 is two notes and 450 is five.
- Money appears only with `pay`. Never draw it in any other pose.
- Draw `layer` `body` behind the counter and `layer` `arms` in front of it, at the same place and size.
- No outline. Shade goes on the right, and the eyes are always the same size.
