---- MODULE Sync ----
\* One player's taps on their way to the Room, with lost connections and page reloads.
\* Each constant is a rule. TRUE is the rule we want. FALSE is the mistake it prevents.
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS
  RoomRemembersLastId,  \* The Room skips an action number it has already accepted
  ReloadContinuesIds,   \* After a reload, numbering continues from the Room's last number
  MaxTaps, MaxDrops

VARIABLES
  taps,       \* how many times the child has tapped
  nextId,     \* the number for the next action
  pending,    \* actions the client still waits for, oldest first
  up, down,   \* messages on the wire
  synced,     \* the client has the snapshot of this connection
  online,
  drops,
  lastId,     \* the Room: last accepted number
  applied,    \* the Room: taps in the order they counted
  gone        \* taps lost because the page was reloaded

vars == <<taps, nextId, pending, up, down, synced, online, drops, lastId, applied, gone>>
Snapshot == [kind |-> "snapshot", id |-> lastId, tap |-> 0]
Range(s) == {s[i] : i \in 1..Len(s)}
Max2(a, b) == IF a > b THEN a ELSE b

Init ==
  /\ taps = 0 /\ nextId = 1 /\ pending = <<>> /\ up = <<>> /\ down = <<>>
  /\ synced = TRUE /\ online = TRUE /\ drops = 0 /\ lastId = 0 /\ applied = <<>> /\ gone = {}

Tap ==
  /\ taps < MaxTaps /\ synced
  /\ LET act == [id |-> nextId, tap |-> taps + 1]
     IN /\ pending' = Append(pending, act)
        /\ up' = IF online THEN Append(up, act) ELSE up
  /\ taps' = taps + 1 /\ nextId' = nextId + 1
  /\ UNCHANGED <<down, synced, online, drops, lastId, applied, gone>>

RoomHandles ==
  /\ online /\ up # <<>>
  /\ up' = Tail(up)
  /\ LET act == Head(up)
     IN IF RoomRemembersLastId /\ act.id <= lastId
          THEN UNCHANGED <<applied, lastId, down>>
          ELSE /\ applied' = Append(applied, act.tap)
               /\ lastId' = Max2(lastId, act.id)
               /\ down' = Append(down, [kind |-> "stepped", id |-> act.id, tap |-> act.tap])
  /\ UNCHANGED <<taps, nextId, pending, synced, online, drops, gone>>

ClientReads ==
  /\ online /\ down # <<>>
  /\ down' = Tail(down)
  /\ LET msg == Head(down)
         Waiting(a) == IF RoomRemembersLastId THEN a.id > msg.id ELSE TRUE
         left == SelectSeq(pending, Waiting)
         NotThis(a) == a.id # msg.id
     IN IF msg.kind = "snapshot"
          THEN /\ pending' = left /\ up' = up \o left /\ synced' = TRUE
               /\ nextId' = IF ReloadContinuesIds THEN Max2(nextId, msg.id + 1) ELSE nextId
          ELSE /\ pending' = SelectSeq(pending, NotThis)
               /\ UNCHANGED <<up, synced, nextId>>
  /\ UNCHANGED <<taps, online, drops, lastId, applied, gone>>

Drop ==
  /\ online /\ drops < MaxDrops
  /\ online' = FALSE /\ synced' = FALSE /\ drops' = drops + 1 /\ up' = <<>> /\ down' = <<>>
  /\ UNCHANGED <<taps, nextId, pending, lastId, applied, gone>>

Reload ==
  /\ ~online /\ (nextId # 1 \/ pending # <<>>)
  /\ gone' = gone \cup {pending[i].tap : i \in 1..Len(pending)}
  /\ pending' = <<>> /\ nextId' = 1
  /\ UNCHANGED <<taps, up, down, synced, online, drops, lastId, applied>>

Reconnect ==
  /\ ~online /\ online' = TRUE /\ down' = <<Snapshot>>
  /\ UNCHANGED <<taps, nextId, pending, up, synced, drops, lastId, applied, gone>>

Next == Tap \/ RoomHandles \/ ClientReads \/ Drop \/ Reload \/ Reconnect
Spec == Init /\ [][Next]_vars /\ WF_vars(RoomHandles) /\ WF_vars(ClientReads) /\ WF_vars(Reconnect)

TypeOK == taps \in 0..MaxTaps /\ drops \in 0..MaxDrops /\ lastId \in 0..MaxTaps
EachTapCountsOnce == Cardinality(Range(applied)) = Len(applied)
TapsStayInOrder   == \A i, j \in 1..Len(applied) : i < j => applied[i] <= applied[j]
NoTapIsForgotten  == \A t \in 1..MaxTaps : (taps >= t) ~> (t \in Range(applied) \cup gone)
====
