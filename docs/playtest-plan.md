# Laris Manis: playtest plan

Draft 1, 24 December 2026. This says how we answer the test questions in section 9 of [the game proposal](game-proposal.md).

## The World 1 test

| | |
|---|---|
| Who | 6 to 8 children: at least two aged 7, two aged 8, and two aged 9 or 10 |
| Where | At home or at school, with a parent or teacher nearby |
| Device | A cheap Android phone, an older iPhone and one tablet |
| How long | 25 minutes for each child, once. Invite three of them again after a week. |
| Permission | A parent says yes first, and knows what we write down. The child can stop at any time. |

### One session

1. Say: "Kami mau lihat gamenya bagus atau tidak. Kamu tidak sedang dites."
2. Give the phone in portrait, with the title screen open. Do not explain anything.
3. Watch quietly for 15 minutes. Help only if the child is stuck for a whole minute, and write that down.
4. Put the phone down between you and say nothing for 10 seconds. Does the child pick it up again?
5. Ask three questions: "Yang paling seru apa?", "Yang bikin bingung apa?" and "Mau main lagi besok?"

### What to measure

| Question | How we know | Good enough |
|---|---|---|
| Can a child start alone? | Finishes 1-1 without help | 5 of 6 children |
| Do they want another shift? | Starts one without being asked | 4 of 6 |
| Do they try again after failing? | Taps "Coba lagi" or chooses another stage | 4 of 6 |
| Do they get better? | More totals right on the first try in the last two shifts than in the first two | 4 of 6 |
| Is the patience meter exciting or stressful? | What they say and do: laughs, hurries, sighs, looks for the no-timer switch | Nobody wants to stop because of it |
| Are the numbers right? | Share of children who reach the target | 40% to 80% in each stage |

If a stage is outside that last range, change the patience or the target in the stage table and test again.

These limits are our own starting point. With so few children they show large problems, not exact numbers.

### The playtest log

The game stores no answers or mistakes, and that must stay true for players. For a test session we need them, so there is a separate mode.

- It works only when the address has `?playtest=1`. A label "Uji coba" stays on screen.
- It keeps a list in memory: stage, seed, each sum, each answer, the time, and how each shift ended. No name, no profile, nothing about the device.
- The map gets a button that saves the list as a file on that device. Nothing is sent anywhere.
- Closing the page deletes the list.
- The file is a table (CSV) with one row for each event. To count first tries that were right, take the rows with `event` = `answer` and `try` = 1, and add up `right` for each `shift`. When `guided` is 1, leave out customer 1, because the game helps them. In World 3 one customer can have three sums, each with its own `sum` and `answer` rows. A `pack` row is a tray that did not fit in the box.
- Name the file with a number, such as `anak-3`. Keep names of children only on paper, and delete the files after the test.

## The co-op test

Four pairs who know each other, in two different rooms, then in the same room.

| Question | How we know |
|---|---|
| Are both busy? | Count how long each child waits without anything to do. More than 15 seconds in a row is too long. |
| Can they work without talking? | The pair passes 1-2 in two different rooms |
| Is joining easy enough? | The time from opening the link to the first shift, with a parent who has never signed in |
| Do they invite each other again? | Ask the parents after a week |

## Before Worlds 2 to 6

Build World 2 only if the first four rows of the World 1 table are good enough. If not, change World 1 and test with new children, because the first ones already know the game.
