# OpeningScreen

The start of the story, in four pictures.

- It plays once, the first time the player taps Main on the title. ChoosePlayerScreen comes next, also when the child taps "Lewati".
- Bimo and Tala arrive on the first day of the school holiday, the warung is full and the calculator is dead, Nenek adds up in her head, and she hands them two aprons.
- It is the first scene of the story screen (`StoryScreen`), which plays any scene line by line. Each line has its words, its picture, who speaks (or nobody: a sign) and the place of its sign or bubble. The opening has one line for each picture.
- There is one dot for each line. "Lanjut" goes to the next line.
- The mockup part has a `picture` prop: the first one to show, from 1 to 4.
- "Lewati", and "Lanjut" on the last line, both call `onDone`. The last line has no "Lewati".
- The buttons stay in the same place for every line, so a child can tap through. A double tap goes on by one line only.
- Nenek's bubble is cream, with its tail to the right. Another speaker's bubble is white, with its tail to the left. A line can turn the tail.
- Bimo and Tala have no aprons here, because Nenek gives them the aprons in picture 4.
- The queue in picture 2 has only the three regulars. The five people far away have no faces, so they do not spoil the customers of later worlds.
- Nenek never points at her head. ThoughtBubble shows what she means.
