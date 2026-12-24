# Laris Manis: sound design

Draft 1, 24 December 2026. This lists every sound of World 1 and co-op. How sound is made is in [the tech stack](tech-stack.md), section 7.

## Rules

- Every sound supports something that is also visible. The game makes sense without sound.
- No sound says "wrong" in a harsh way. No buzzer, no alarm, no ticking clock.
- Effects are shorter than half a second, except the results.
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

All music comes from our own sequencer, with marimba, soft plucked strings and a shaker.

| Track | Where | Tempo |
|---|---|---|
| `warung` | World 1 shift | 100 beats a minute, or 112 when three or more people wait |
| `map` | Title and map | 88 |
| `night` | Failed screen | 66, only the strings |

- A loop lasts at least 45 seconds, so it does not get tiring quickly.
- Music stops during a pause and fades in after "3, 2, 1".
- Tempo depends on the queue, never on the clock.
- Each later world gets its own track when we build it.

## Voice

"Laris manis!" from Nenek for 3 stars is one recorded file, at most 30 KB. Someone we know can record it, with their written permission. Until then, `gold` and `star` are enough.

## Settings

The switches "Suara" and "Musik" are on or off. A small line under them says "Di iPhone, matikan mode hening dulu, ya.", only on an iPhone.
