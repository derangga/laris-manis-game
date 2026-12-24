---- MODULE Room ----
\* One co-op room: joining, playing, pausing, leaving, Oyen, and closing.
\* Each constant is a rule. TRUE is the rule we want. FALSE is the mistake it prevents.
EXTENDS FiniteSets

CONSTANTS
  OyenNeedsPlayer,    \* Oyen takes a seat only while a real player is still there
  ResumeNeedsAll,     \* A shift continues only when every seat has a player or Oyen
  DropIsNotLeave,     \* The room stays open when the host only loses the connection
  HostLeftCloses      \* A room whose host left during the shift closes after that shift

VARIABLES
  status,     \* waiting, knocking, ready, playing, paused, result, closed
  online,     \* players with an open connection
  turned,     \* players who paused: the phone is in portrait, or they tapped the pause button
  joined,     \* the host accepted the friend
  marks,      \* players who tapped Ready
  oyen,       \* seats that Oyen holds
  left,       \* players who tapped Leave during this shift
  closedBy    \* why the room closed

vars == <<status, online, turned, joined, marks, oyen, left, closedBy>>
Players == {"host", "friend"}
Lobby == {"waiting", "knocking", "ready", "result"}
Present == online \ turned
Filled(there, cat) == there \cup cat = Players

Init ==
  /\ status = "waiting" /\ online = {"host"} /\ turned = {}
  /\ joined = FALSE /\ marks = {} /\ oyen = {} /\ left = {} /\ closedBy = "none"

Close(reason) == status' = "closed" /\ closedBy' = reason

Knock ==
  /\ status = "waiting" /\ ~joined
  /\ status' = "knocking" /\ online' = online \cup {"friend"}
  /\ UNCHANGED <<turned, joined, marks, oyen, left, closedBy>>

Admit ==
  /\ status = "knocking" /\ "host" \in Present
  /\ status' = "ready" /\ joined' = TRUE /\ marks' = {}
  /\ UNCHANGED <<online, turned, oyen, left, closedBy>>

Decline ==
  /\ status = "knocking" /\ "host" \in Present
  /\ status' = "waiting" /\ online' = online \ {"friend"} /\ turned' = turned \ {"friend"}
  /\ UNCHANGED <<joined, marks, oyen, left, closedBy>>

TapReady(p) ==
  /\ status = "ready" /\ p \in Present /\ p \notin marks
  /\ marks' = marks \cup {p}
  /\ status' = IF marks' = Players THEN "playing" ELSE status
  /\ UNCHANGED <<online, turned, joined, oyen, left, closedBy>>

FinishShift ==
  /\ status = "playing"
  /\ oyen' = {} /\ marks' = {} /\ left' = left \ {"friend"}
  /\ joined' = (joined /\ "friend" \notin left)
  /\ IF "host" \in left /\ HostLeftCloses
       THEN Close("host left")
       ELSE status' = "result" /\ closedBy' = closedBy
  /\ UNCHANGED <<online, turned>>

\* With the friend still there, both go back to choosing jobs. Without, the host waits for a new friend.
PlayAgain ==
  /\ status = "result" /\ "host" \in Present
  /\ status' = IF joined THEN "ready" ELSE "waiting"
  /\ UNCHANGED <<online, turned, joined, marks, oyen, left, closedBy>>

Disconnect(p) ==
  /\ status # "closed" /\ p \in online
  /\ online' = online \ {p} /\ turned' = turned \ {p} /\ marks' = marks \ {p}
  /\ IF p = "host" /\ status \in Lobby /\ ~DropIsNotLeave
       THEN Close("host dropped")
       ELSE /\ closedBy' = closedBy
            /\ status' = CASE status = "playing" -> "paused"
                           [] status = "knocking" /\ p = "friend" -> "waiting"
                           [] OTHER -> status
  /\ UNCHANGED <<joined, oyen, left>>

\* The phone turns to portrait, or the player taps the pause button. The rules are the same.
Pause(p) ==
  /\ status \notin {"closed"} /\ p \in Present
  /\ turned' = turned \cup {p} /\ marks' = marks \ {p}
  /\ status' = IF status = "playing" THEN "paused" ELSE status
  /\ UNCHANGED <<online, joined, oyen, left, closedBy>>

\* A player is back, by reconnecting, turning the phone, or tapping Continue. They take their seat from Oyen.
Back(p) ==
  /\ status # "closed" /\ p \notin Present /\ p \notin left /\ (p = "host" \/ joined)
  /\ online' = online \cup {p} /\ turned' = turned \ {p} /\ oyen' = oyen \ {p}
  /\ status' = IF status = "paused" /\ (~ResumeNeedsAll \/ Filled(online' \ turned', oyen'))
                 THEN "playing" ELSE status
  /\ UNCHANGED <<joined, marks, left, closedBy>>

\* The 30 seconds of a pause are over.
SeatTimeout ==
  /\ status = "paused" /\ (OyenNeedsPlayer => Present # {})
  /\ oyen' = Players \ Present /\ status' = "playing"
  /\ UNCHANGED <<online, turned, joined, marks, left, closedBy>>

\* Nobody has been there for 2 minutes.
BothAwayTimeout ==
  /\ status = "paused" /\ Present = {}
  /\ Close("both away")
  /\ UNCHANGED <<online, turned, joined, marks, oyen, left>>

\* A player taps Leave during a shift. Oyen takes the seat at once, and they cannot come back.
LeaveShift(p) ==
  /\ status \in {"playing", "paused"} /\ p \in online
  /\ online' = online \ {p} /\ turned' = turned \ {p}
  /\ left' = left \cup {p} /\ oyen' = oyen \cup {p}
  /\ LET there == online' \ turned'
     IN IF left' = Players
          THEN Close("both left")
          ELSE /\ closedBy' = closedBy
               /\ status' = IF there # {} /\ Filled(there, oyen') THEN "playing" ELSE "paused"
  /\ UNCHANGED <<joined, marks>>

\* Outside a shift, someone has been away for 2 minutes.
LobbyTimeout ==
  /\ status \in Lobby
  /\ \/ "host" \notin Present /\ Close("host away") /\ UNCHANGED <<online, turned, joined, marks>>
     \/ /\ "host" \in Present /\ joined /\ "friend" \notin Present
        /\ status' = "waiting" /\ joined' = FALSE /\ marks' = {} /\ closedBy' = closedBy
        /\ online' = online \ {"friend"} /\ turned' = turned \ {"friend"}
  /\ UNCHANGED <<oyen, left>>

LeaveRoom(p) ==
  /\ status \in Lobby /\ p \in Present /\ (p = "host" \/ joined)
  /\ IF p = "host"
       THEN Close("host left") /\ UNCHANGED <<online, turned, joined, marks>>
       ELSE /\ status' = "waiting" /\ joined' = FALSE /\ marks' = {} /\ closedBy' = closedBy
            /\ online' = online \ {p} /\ turned' = turned
  /\ UNCHANGED <<oyen, left>>

Next ==
  \/ Knock \/ Admit \/ Decline \/ FinishShift \/ PlayAgain
  \/ SeatTimeout \/ BothAwayTimeout \/ LobbyTimeout
  \/ \E p \in Players :
       TapReady(p) \/ Disconnect(p) \/ Pause(p) \/ Back(p) \/ LeaveShift(p) \/ LeaveRoom(p)

\* A pause timer that is due always fires in the end. The model does not measure seconds.
Spec == Init /\ [][Next]_vars /\ WF_vars(SeatTimeout \/ BothAwayTimeout)

TypeOK ==
  /\ status \in Lobby \cup {"playing", "paused", "closed"}
  /\ online \subseteq Players /\ turned \subseteq online /\ marks \subseteq Players
  /\ oyen \subseteq Players /\ left \subseteq Players /\ joined \in BOOLEAN

OyenNeverPlaysAlone == status = "playing" => Present # {}
EverySeatIsFilled   == status = "playing" => Filled(Present, oyen)
OneOwnerPerSeat     == status = "playing" => Present \cap oyen = {}
OnlyAdmittedFriends == status \in {"ready", "playing", "paused"} => joined
DropNeverClosesRoom == closedBy # "host dropped"
NoRoomWithoutHost   == status \in Lobby => "host" \notin left
EveryPauseEnds      == status = "paused" ~> status # "paused"
====
