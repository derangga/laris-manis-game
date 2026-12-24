---- MODULE Save ----
\* What the Room keeps when it loses its memory, and how stars reach D1.
\* Each constant is a rule. TRUE is the rule we want. FALSE is the mistake it prevents.
EXTENDS Naturals

CONSTANTS
  SaveBeforeSending,   \* Save every action before the players see it
  OneTransaction,      \* Write the result and the outbox together
  KeepBest,            \* D1 keeps the best result, not the newest
  MaxActions, MaxShifts

VARIABLES
  memory, disk,   \* actions in the Room's memory and in its storage
  seen,           \* actions the players have seen
  shift, status,  \* status is saved: playing, result
  todo,           \* outbox rows that memory still has to write
  outbox,         \* saved rows: shift, player, stars
  d1, best        \* stars in D1, and the best stars each player earned

vars == <<memory, disk, seen, shift, status, todo, outbox, d1, best>>
Players == {"host", "friend"}
Max2(a, b) == IF a > b THEN a ELSE b
Rows(s) == {[shift |-> shift, player |-> p, stars |-> s] : p \in Players}

Init ==
  /\ memory = 0 /\ disk = 0 /\ seen = 0 /\ shift = 1 /\ status = "playing"
  /\ todo = {} /\ outbox = {} /\ d1 = [p \in Players |-> 0] /\ best = [p \in Players |-> 0]

Act ==
  /\ status = "playing" /\ memory < MaxActions
  /\ memory' = memory + 1 /\ disk' = IF SaveBeforeSending THEN memory + 1 ELSE disk
  /\ UNCHANGED <<seen, shift, status, todo, outbox, d1, best>>

SendToPlayers ==
  /\ seen < memory /\ seen' = memory
  /\ UNCHANGED <<memory, disk, shift, status, todo, outbox, d1, best>>

SaveAfterCustomer ==
  /\ ~SaveBeforeSending /\ disk < memory /\ disk' = memory
  /\ UNCHANGED <<memory, seen, shift, status, todo, outbox, d1, best>>

\* Cloudflare clears an idle Room, or restarts it. Only storage is left.
LoseMemory ==
  /\ memory # disk \/ todo # {}
  /\ memory' = disk /\ todo' = {}
  /\ UNCHANGED <<disk, seen, shift, status, outbox, d1, best>>

FinishShift(s) ==
  /\ status = "playing" /\ status' = "result" /\ disk' = memory
  /\ best' = [p \in Players |-> Max2(best[p], s)]
  /\ IF OneTransaction THEN outbox' = outbox \cup Rows(s) /\ todo' = todo
                       ELSE todo' = Rows(s) /\ outbox' = outbox
  /\ UNCHANGED <<memory, seen, shift, d1>>

WriteOutbox ==
  /\ todo # {} /\ outbox' = outbox \cup todo /\ todo' = {}
  /\ UNCHANGED <<memory, disk, seen, shift, status, d1, best>>

PlayAgain ==
  /\ status = "result" /\ todo = {} /\ shift < MaxShifts
  /\ shift' = shift + 1 /\ status' = "playing" /\ memory' = 0 /\ disk' = 0 /\ seen' = 0
  /\ UNCHANGED <<todo, outbox, d1, best>>

\* Writing to D1 and deleting the row are two steps. The Room can stop in between.
WriteD1(r) ==
  /\ r \in outbox
  /\ d1' = [d1 EXCEPT ![r.player] = IF KeepBest THEN Max2(@, r.stars) ELSE r.stars]
  /\ UNCHANGED <<memory, disk, seen, shift, status, todo, outbox, best>>

DeleteRow(r) ==
  /\ r \in outbox /\ (IF KeepBest THEN d1[r.player] >= r.stars ELSE d1[r.player] = r.stars)
  /\ outbox' = outbox \ {r}
  /\ UNCHANGED <<memory, disk, seen, shift, status, todo, d1, best>>

AllRows == [shift : 1..MaxShifts, player : Players, stars : 1..3]
Next ==
  \/ Act \/ SendToPlayers \/ SaveAfterCustomer \/ LoseMemory \/ WriteOutbox \/ PlayAgain
  \/ \E s \in 1..3 : FinishShift(s)
  \/ \E r \in AllRows : WriteD1(r) \/ DeleteRow(r)

Spec == Init /\ [][Next]_vars /\ WF_vars(WriteOutbox)
  /\ \A r \in AllRows : WF_vars(WriteD1(r)) /\ WF_vars(DeleteRow(r))

TypeOK == memory \in 0..MaxActions /\ disk \in 0..MaxActions /\ seen \in 0..MaxActions
SeenIsSaved    == seen <= disk
StarsNeverDrop == [][\A p \in Players : d1'[p] >= d1[p]]_vars
StarsArrive    == \A p \in Players : <>[](d1[p] = best[p])
====
