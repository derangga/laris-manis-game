# Laris Manis: sound design

Draft 2, 25 December 2026. This lists every sound of the six worlds and co-op. How sound is made is in [the tech stack](tech-stack.md), section 7.

## Rules

- Every sound supports something that is also visible. The game makes sense without sound.
- No sound says "wrong" in a harsh way. No buzzer, no alarm, no ticking clock.
- Effects are shorter than half a second, except the results and `bus` in the ending.
- Effects are louder than music. Music gets quieter while Nenek helps.
- The loudest moment stays gentle on a phone at full volume. The ministry's checklist for children's products names 60 dB as a safe level, so measure this on a real phone.

## Effects

"Varies" means the pitch changes a little each time.

| ID | When | How it sounds | Varies |
|---|---|---|---|
| `tap` | Any button | Soft wooden tick | Yes |
| `key` | A number key | Lighter tick | Yes |
| `price` | A price appears | Short, bright pop | Yes |
| `right` | A right answer | Two notes going up | No |
| `again` | A wrong answer | One soft, round note, like a question | No |
| `nenek` | Nenek starts to help | Three soft babble sounds | Yes |
| `bag` | Items go into the bag | Paper rustle | Yes |
| `money` | The player takes the money | Paper slide, then a small bell | No |
| `coin` | A coin or note lands | Coin clink, lower for larger values | Yes |
| `hello` | A customer steps up | Two babble sounds, pitched for each customer | Yes |
| `bye` | A customer leaves happy | Two babble sounds going up | Yes |
| `leave` | Patience ran out | One low babble sound | No |
| `meow` | Oyen packs, or takes over a job | Small meow | Yes |
| `cluck` | A hen on a map hops after a tap | A small "ptook" | Yes |
| `cheep` | A chick on a map hops after a tap | A higher, shorter "pip" | Yes |
| `count` | 3, 2, 1 | Three equal wooden knocks, then a higher one | No |
| `close` | 0:00 | A small shop bell, once | No |
| `star` | Each star | A chime, higher for each star | No |
| `gold` | The gold star | A short sparkling run | No |
| `fail` | A failed shift | A slow shutter and a soft evening chord | No |
| `badge` | A badge | A short happy tune, 2 seconds | No |

Co-op adds these:

| ID | When | How it sounds |
|---|---|---|
| `send` | A price is sent | A light whoosh |
| `slip` | A price arrives | A paper flick with a pop |
| `say` | A quick message | A small bubble pop |
| `knock` | A friend wants to come in | Two knocks on wood |
| `joined` | The friend is in | Two notes, like a doorbell |

## Music

All music comes from our own sequencer. World 1 uses marimba, soft plucked strings and a shaker. Later worlds add a light bell, a soft flute, a metallophone and a round horn.

| Track | Where | Tempo |
|---|---|---|
| `warung` | World 1 shift | 100 beats a minute, or 112 when three or more people wait |
| `map` | Title and map | 88 |
| `night` | Failed screen | 66, only the strings |

- A loop lasts at least 45 seconds, so it does not get tiring quickly.
- Music stops during a pause and fades in after "3, 2, 1".
- Tempo depends on the queue, never on the clock.
- Each later world has its own track, listed below.

## Worlds 2 to 6

All sounds of World 1 stay. Each new customer gets their own pitch for `hello` and `bye`. A coin that goes back to the drawer with Hapus uses `key`.

### New effects

| ID | World | When | How it sounds | Varies |
|---|---|---|---|---|
| `drawer` | 2 | The money drawer opens | Wooden slide with a few loose coins | No |
| `tray` | 3 | Bread lands in the box | Soft pat | Yes |
| `slide` | 3 | A tray that does not fit goes back | Short metal slide, no low note | Yes |
| `box` | 3 | A box closes at 10 | Paper fold, then one warm note | No |
| `tier` | 3 | A cake tier lands | Soft thump, then a chime that is higher for each tier | No |
| `scan` | 4 | The scanner finds a price | One short, round beep | No |
| `nofind` | 4 | The scanner shows "?" | The same beep, lower, like a question | No |
| `belt` | 4 | New items arrive on the belt | Soft low roll | No |
| `shelf` | 4 | The price shelf opens or closes | Light wooden slide | No |
| `free` | 5 | The free pieces are worked out | Paper pop with a small bell | No |
| `speaker` | 5 | "Sebentar lagi ramai!" and "Fiuh, sepi lagi." | Three soft notes, like a shop speaker | No |
| `rush` | 5 | "Serbu!" | A quick wooden roll going up | No |
| `heavy` | 5 | A big item is put on the counter | Deep, soft thump | No |
| `cloth` | 6 | A cloth starts to fall from the sign in 6-4, once for each of the first three customers who count | Light swoosh | Yes |
| `ticket` | 6 | The bus ticket appears | Paper tear, then a small bell | No |
| `bus` | 6 | The first picture of the ending | Two soft horn notes, at most 1 second | No |

### New music

Every track uses the same sequencer. "Lead" is what plays the melody. The faster tempo is for three or more people waiting, as in World 1. In 4-3 and 4-4, count the people of both queues who are not being served.

| Track | Where | Lead | Tempo |
|---|---|---|---|
| `market` | World 2 | Plucked strings, busy and short | 104, or 116 |
| `bakery` | World 3 | Marimba, in three beats | 96, or 108 |
| `minimarket` | World 4 | A light bell over plucked strings | 104, or 116 |
| `hypermarket` | World 5 | Marimba and strings together | 108, or 120 |
| `branches` | World 6 | One lead for each city: a soft flute in Bandung, a metallophone in Yogyakarta, two metallophones that take turns in Bali, a round horn in Jakarta | 100, or 112 |
| `home` | The ending, also from "Pulang" and "Lihat cerita" | The melody of `warung`, played by the strings an octave down | 80 |

- The four versions of `branches` share one melody. In the code they are the tracks `bandung`, `yogya`, `bali` and `jakarta`. Yogyakarta plays the metallophone an octave down. In Bali it plays one bar at the height of the melody, and a smaller one plays the next bar an octave up.
- No stage of World 6 has three people waiting today, so its faster tempo is never heard.
- The profit report plays no music, so the child can think.
- 4-4 and 5-4 use the track of their world. Only a failed shift plays `night`.
- Write new melodies. Do not copy a folk song or a known tune.

## Voice

"Laris manis!" from Nenek for 3 stars is one recorded file, at most 30 KB. Someone we know can record it, with their written permission. Until then, `gold` and `star` are enough.

## Settings

The switches "Suara" and "Musik" are on or off. A small line under them says "Tidak ada suara? Matikan mode hening, ya.", only on an iPhone.
