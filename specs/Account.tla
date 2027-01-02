---- MODULE Account ----
\* A child's stars between the save on one phone, two open tabs, and the accounts in D1: joining,
\* sending, signing out, another parent, and "Hapus akun" (system design, section 5).
\* One action is one stretch of code without an await, or one D1 statement. Each operator names the
\* function it stands for: account.ts, join.ts and save.ts in apps/web/src, and apps/worker/src.
\* Each rule constant is a guard in the code. TRUE is the code. FALSE is the mistake it prevents.
EXTENDS Naturals, TLC

CONSTANTS
  \* Rules
  AskTheParent,        \* joinOf: another account's save, or better stars of a guest, is asked about
  JoinBeforeSending,   \* pass: a guest's save is joined before its stars are sent
  ClearOnlyIfStored,   \* clearChild: a sign-out clears only what the account has
  OnlyAYesClears,      \* askGone: being signed out never clears a save, only the server's yes does
  MarkOvertakes,       \* ask: an /api/me that a sign-out overtook brings nothing back
  ReadBeforeWrite,     \* save.sync: a write goes on top of what another tab saved
  OneMorePass,         \* run: a change during a request makes one more pass afterwards
  PathNamesProfile,    \* profiles.save: the stars go to the profile in the path, and only if it is the parent's
  ClearOvertakes,      \* ask, pass: what was asked for before any tab cleared the save counts for nothing
  SaveIsOneBatch,      \* profiles.save: the write and the SELECT for its answer are one batch
  PutsAreCounted,      \* drop: a join is taken back only while no PUT of the save may have been written
  \* Bounds
  Tabs, PhoneStars, OtherStars, MaxSignIns, MaxFails, MaxReloads, Deletion

VARIABLES
  dev,      \* localStorage "larismanis.save": its profileId and stars
  mark,     \* localStorage "larismanis.account"
  written,  \* the save: a PUT since the last clear was saved or lost, or nobody will hear of it
  cookie,   \* the token of the browser's session cookie, 0 for none
  tab,      \* the memory of each tab
  acct,     \* D1: whether each profile is there, and its stars
  sess,     \* D1: the profile of each session's parent, or "none"
  late,     \* requests that the tab gave up on, which the Worker may still handle
  used,     \* budgets: sign-ins, failed requests, reloads
  earned,   \* every star so far
  had,      \* the stars that each account ever had
  given,    \* stars that the parent gave up: "Pakai akun", "Hapus akun"
  moved,    \* stars that the parent moved to another account: "Gabungkan"
  cleared   \* accounts whose stars a sign-out or a deletion cleared from this phone

vars == <<dev, mark, written, cookie, tab, acct, sess, late, used, earned, had, given, moved, cleared>>

\* Parent A signs up again as a2 after a1 is deleted. Parent B has b1.
Profiles == {"a1", "a2", "b1"}
Parent(p) == IF p = "b1" THEN "B" ELSE "A"
Tokens == 1..MaxSignIns
None == [prof |-> "none", stars |-> {}]
Guest == [prof |-> "guest", stars |-> {}]
NoAsk == [data |-> None, account |-> None]
NoReq == [k |-> "none", st |-> "-", tok |-> 0, p |-> "-", stars |-> {}, r |-> "-", ans |-> None,
          chg |-> FALSE, sto |-> FALSE, marked |-> FALSE, over |-> FALSE]

NewTab(d) == [
  mem |-> d,            \* save.ts: current.data
  cloud |-> None, news |-> FALSE, checked |-> FALSE, refused |-> "-",
  known |-> "-",        \* "-", "out", "ended", or the profile that is signed in
  joined |-> None, shown |-> NoAsk,
  pc |-> "idle",        \* the pass: idle, me, other, put, gone, goneMe, leave
  again |-> FALSE, sent |-> None, ret |-> "-",
  lv |-> "no",          \* "Keluar": no, answer, wait, pass, out
  after |-> 0,          \* the calls of sync() that wait for it. Two act as any more would.
  an |-> "no",          \* the answer on the card: combine, account, wait, remove, since, anew
  why |-> "-",          \* for since and anew: what the DELETE was refused for
  ask |-> NoAsk,
  doomed |-> "-", sure |-> FALSE,
  away |-> FALSE, intent |-> "-",
  ok |-> TRUE,          \* the return from Google said "ok", not "akun-lain"
  req |-> NoReq,        \* the request of the pass or the sign-out
  look |-> NoReq,       \* the shared /api/me of lookUp()
  card |-> NoReq]       \* the request of an answer on the card

Init ==
  /\ dev = Guest /\ mark = FALSE /\ written = FALSE /\ cookie = 0
  /\ tab = [t \in Tabs |-> NewTab(Guest)]
  /\ acct = [p \in Profiles |-> [st |-> IF p = "a2" THEN "none" ELSE "live", stars |-> {}]]
  /\ sess = [k \in Tokens |-> "none"]
  /\ late = {} /\ used = [signIns |-> 0, fails |-> 0, reloads |-> 0]
  /\ earned = {} /\ had = [p \in Profiles |-> {}] /\ given = {} /\ moved = {} /\ cleared = {}

-----------------------------------------------------------------------------
\* What one stretch of a tab's code changes: d the save, m the mark, c the cookie, t the tab.

Latest(w) ==  \* save.ts: latest() and sync()
  LET same == w.d.prof # "guest" /\ w.d.prof = w.t.mem.prof
  IN [w EXCEPT !.t.mem = [w.d EXCEPT !.stars = @ \cup IF same THEN w.t.mem.stars ELSE {}]]

Write(w, F(_)) ==  \* save.ts: write(), one synchronous call
  LET cur == F(w.t.mem)
      ours == F(w.d)
      same == w.d.prof # "guest" /\ w.d.prof = cur.prof /\ ours.prof = cur.prof
      new == IF ReadBeforeWrite
               THEN [ours EXCEPT !.stars = @ \cup IF same THEN cur.stars ELSE {}]
               ELSE cur
  IN [w EXCEPT !.d = new, !.t.mem = new]

SaveJoin(w, asked, cl) ==  \* save.ts: join()
  LET F(x) == IF ~(asked.stars \subseteq x.stars) \/ x.prof \notin {asked.prof, cl.prof}
                THEN x ELSE [prof |-> cl.prof, stars |-> x.stars \cup cl.stars]
  IN Write(w, F)
\* save.ts counts each clear in the save. The model marks what is on its way, or waits, instead.
Overtaken(x) ==
  [x EXCEPT !.news = FALSE, !.look.over = TRUE, !.card.over = TRUE, !.req.over = TRUE]
\* A tab after a clear: drop() takes back no join from before it.
AfterClear(x) == LET y == [x EXCEPT !.joined = None] IN IF ClearOvertakes THEN Overtaken(y) ELSE y
Clearing(w, F(_), does) ==
  LET v == Write(w, F) IN
  IF does THEN [v EXCEPT !.clear = TRUE, !.wr = FALSE, !.t = AfterClear(@)] ELSE v
ClearChild(w, cl) ==
  LET May(x) == x.prof = cl.prof /\ (x.stars \subseteq cl.stars \/ ~ClearOnlyIfStored)
      F(x) == IF May(x) THEN Guest ELSE x
  IN Clearing(w, F, May(w.d))
ClearDeleted(w, p) ==
  LET F(x) == IF x.prof = p THEN Guest ELSE x IN Clearing(w, F, w.d.prof = p)
Unjoin(w, p) == LET F(x) == IF x.prof = p THEN [x EXCEPT !.prof = "guest"] ELSE x IN Write(w, F)
Replace(w, shown, cl) == LET F(x) == IF x = shown THEN cl ELSE x IN Write(w, F)

JoinOf(data, cl) ==  \* join.ts: joinOf()
  LET better == data.stars \ cl.stars IN
  IF AskTheParent /\ (data.prof \notin {"guest", cl.prof}
                      \/ (data.prof = "guest" /\ cl.stars # {} /\ better # {})) THEN "ask"
  ELSE IF better # {} THEN "send"
  ELSE IF data.prof = cl.prof /\ cl.stars \subseteq data.stars THEN "nothing"
  ELSE "take"

Changed(w) == [w EXCEPT !.t.look.chg = TRUE, !.t.card.chg = TRUE, !.t.req.chg = TRUE]  \* changes++
Stored(w) == [w EXCEPT !.t.look.sto = TRUE, !.t.card.sto = TRUE]                       \* stored++
Ask(w, k, p, stars) ==
  [NoReq EXCEPT !.k = k, !.st = "sent", !.tok = w.c, !.p = p, !.stars = stars, !.marked = w.m]

Know(w, k) ==  \* know()
  IF k \in {"out", "ended"} THEN [w EXCEPT !.t.known = k, !.t.cloud = None, !.t.shown = NoAsk]
                            ELSE [w EXCEPT !.t.known = k]
KnowOut(w) == LET a == Latest(w) IN Know(a, IF a.d.prof = "guest" THEN "out" ELSE "ended")
Lost(w) == KnowOut(IF w.d.prof = "guest" THEN [w EXCEPT !.m = FALSE] ELSE w)  \* lost()
SignedOutHere(w) == Know(Changed([w EXCEPT !.m = FALSE]), "out")

\* save.ts counts a PUT until it hears that it was refused. The count is over 0 while one is on its
\* way, and ever after one that was not refused (written).
OnItsWay(x) == x.req.k = "put" /\ ~x.req.over
Drop(w, p) ==  \* drop()
  LET a == Latest(w)
      counted == a.wr \/ a.busy \/ OnItsWay(a.t)
      back == a.t.joined.prof = p /\ a.t.mem = a.t.joined /\ (~PutsAreCounted \/ ~counted)
      b == IF back THEN Unjoin(a, p) ELSE ClearDeleted(a, p)
  IN [b EXCEPT !.t.joined = None, !.t.cloud = IF @.prof = p THEN None ELSE @]

\* An async function runs at once up to its first await, and so does a pass, also the next one.
RECURSIVE PassBegin(_)

Sync(w) ==  \* sync()
  IF w.t.doomed # "-" \/ w.t.away THEN w
  ELSE IF w.t.lv # "no" THEN [w EXCEPT !.t.after = IF @ = 2 THEN 2 ELSE @ + 1]
  ELSE IF w.t.pc = "idle" THEN PassBegin([w EXCEPT !.t.again = FALSE])
  ELSE [w EXCEPT !.t.again = OneMorePass]

End(w, ret) ==  \* the end of a pass, in passes()
  LET e == [w EXCEPT !.t.ret = ret, !.t.sent = None] IN
  IF e.t.again THEN PassBegin([e EXCEPT !.t.again = FALSE]) ELSE [e EXCEPT !.t.pc = "idle"]

AskGone(w, ret) ==  \* askGone(profileId())
  LET a == Latest(w) IN
  IF a.d.prof = "guest" THEN End(a, ret)
  ELSE IF ~OnlyAYesClears THEN End(ClearDeleted(a, a.d.prof), ret)
  ELSE [a EXCEPT !.t.pc = "gone", !.t.ret = ret, !.t.req = Ask(a, "gone", a.d.prof, {})]

Weigh(w, data, join) ==
  [w EXCEPT !.t.shown = IF join = "ask" THEN [data |-> data, account |-> w.t.cloud] ELSE NoAsk]

PassOn(w) ==  \* pass(), once it is known who the account is
  LET a == Latest(w)
      data == a.t.mem
      cl == a.t.cloud
      join == JoinOf(data, cl)
      b == Weigh([a EXCEPT !.t.news = FALSE], data, join)
      c == IF join = "take" /\ a.t.news THEN SaveJoin(b, data, cl) ELSE b
      first == data.prof = "guest"
      j == IF first /\ JoinBeforeSending THEN SaveJoin(b, data, [cl EXCEPT !.stars = {}]) ELSE b
      now == j.t.mem
  IN
  IF cl = None THEN End([a EXCEPT !.t.shown = NoAsk], "done")
  ELSE IF AskTheParent /\ ~a.t.checked /\ data.prof \notin {"guest", cl.prof}
    THEN [a EXCEPT !.t.checked = TRUE, !.t.pc = "other", !.t.req = Ask(a, "gone", data.prof, {})]
  ELSE IF join # "send" THEN End(c, "done")
  ELSE IF cl.prof = a.t.refused THEN End(b, "notYours")
  ELSE IF JoinBeforeSending /\ AskTheParent /\ now.prof # cl.prof THEN End(j, "done")
  ELSE [j EXCEPT !.t.pc = "put", !.t.sent = now, !.t.joined = IF first THEN now ELSE @,
                 !.t.req = Ask(j, "put", cl.prof, now.stars \ cl.stars)]

PassBegin(w) ==
  LET a == Latest(w) IN
  IF a.d.prof = "guest" /\ ~a.m THEN End([a EXCEPT !.t.shown = NoAsk], "done")
  ELSE IF a.t.cloud = None \/ (a.d.prof # a.t.cloud.prof /\ ~a.t.news)
    THEN [a EXCEPT !.t.pc = "me", !.t.look = IF @.k = "none" THEN Ask(a, "me", "-", {}) ELSE @]
  ELSE PassOn(a)

\* ask(), once /api/me answered. `known` and `cloud` say what came of it.
Marked(w, q) == MarkOvertakes /\ q.marked /\ ~w.m  \* the mark went meanwhile
Heard(w, q) ==
  IF Marked(w, q) THEN KnowOut(w)
  ELSE IF q.chg THEN w
  ELSE IF q.r = "in"
    THEN LET a == [w EXCEPT !.m = TRUE] IN
         Know(IF ~q.sto \/ q.ans.prof # a.t.cloud.prof
                THEN [a EXCEPT !.t.cloud = q.ans, !.t.news = TRUE, !.t.checked = FALSE] ELSE a,
              q.ans.prof)
  ELSE IF q.r = "out" THEN Lost(w) ELSE w
Trouble(w, q) == q.r = "fail" /\ ~q.chg /\ ~(q.marked /\ ~w.m)
\* ask(): an answer that only a clear overtook is too old, and the same slot asks again.
TooOld(w, q) == q.k = "me" /\ q.over /\ ~q.chg /\ ~Marked(w, q) /\ q.r # "fail"
SignedIn(w) == w.t.known \in Profiles

\* leave() and erase() wait for a pass and an answer on their way, and go on as soon as those end.
Answering(w) == w.t.an # "no" /\ ~(w.t.an \in {"since", "anew"} /\ w.t.why = "-")
RECURSIVE Waiting(_)
Waiting(v) ==
  LET w == IF v.t.lv = "answer" /\ ~Answering(v) THEN [v EXCEPT !.t.lv = "wait"] ELSE v
      a == Latest(w)
      send == Waiting(PassBegin([a EXCEPT !.t.again = FALSE, !.t.lv = "pass"]))
      out == [a EXCEPT !.t.pc = "leave", !.t.lv = "out", !.t.req = Ask(a, "signOut", "-", {})]
  IN
  IF w.t.pc # "idle" THEN w
  ELSE IF w.t.an = "wait" THEN [w EXCEPT !.t.an = "remove", !.t.card = Ask(w, "remove", w.t.doomed, {})]
  ELSE IF w.t.lv \notin {"wait", "pass"} THEN w
  ELSE IF a.d.prof = "guest" THEN out
  ELSE IF w.t.lv = "wait" THEN send
  ELSE IF w.t.ret \in {"fail", "signedOut"} THEN [a EXCEPT !.t.lv = "no"]
  ELSE IF w.t.ret = "notYours" \/ a.d.prof # a.t.cloud.prof \/ JoinOf(a.t.mem, a.t.cloud) # "send" THEN out
  ELSE send

RECURSIVE AfterLeave(_)
AfterLeave(w) ==
  IF w.t.lv # "no" \/ w.t.after = 0 THEN w ELSE AfterLeave(Sync([w EXCEPT !.t.after = @ - 1]))
Follow(w) == IF w.t.cloud = None THEN w ELSE Sync(w)  \* follow()

-----------------------------------------------------------------------------
\* The end of every action of a tab: the code's changes, and what the promises keep count of.

\* Forgets what nothing reads any more, so that there are fewer states to check.
Tidy(x) ==
  LET Slot(q) == IF q.k = "none" THEN NoReq ELSE q IN
  [x EXCEPT !.req = Slot(@), !.look = Slot(@), !.card = Slot(@),
            !.ret = IF x.lv # "no" \/ x.pc \in {"gone", "goneMe"} THEN @ ELSE "-"]
Do(t, v, gives, moves) ==
  LET w == AfterLeave(Waiting(v)) IN
  /\ dev' = w.d /\ mark' = w.m /\ cookie' = w.c /\ written' = w.wr
  /\ tab' = [x \in Tabs |-> Tidy(IF x = t THEN w.t ELSE IF w.clear THEN AfterClear(tab[x]) ELSE tab[x])]
  /\ moved' = moved \cup moves
  /\ given' = given \cup gives
       \* A deletion takes the joined save whole, with what it had not sent yet.
       \cup IF dev.prof \in Profiles /\ acct[dev.prof].st = "deleted" THEN dev.stars \ w.d.stars ELSE {}
  /\ cleared' = cleared \cup IF dev.prof \in Profiles /\ w.d = Guest THEN {dev.prof} ELSE {}
W(t) == [d |-> dev, m |-> mark, c |-> cookie, t |-> tab[t], clear |-> FALSE, wr |-> written,
         busy |-> \E x \in Tabs \ {t} : OnItsWay(tab[x])]
Server == UNCHANGED <<acct, sess, had>>
Here(t) == ~tab[t].away

\* A passed shift: finishShift(), and accountChanged() in open.ts.
Shift(t, s) ==
  /\ Here(t) /\ s \notin earned /\ earned' = earned \cup {s}
  /\ LET F(x) == [x EXCEPT !.stars = @ \cup {s}]
         w == Write(W(t), F)
     IN Do(t, IF w.d.prof # "guest" \/ w.m THEN Sync(w) ELSE w, {}, {})
  /\ Server /\ UNCHANGED <<late, used>>

\* The game starts, or the internet returns.
Trigger(t) ==
  /\ Here(t) /\ (dev.prof # "guest" \/ mark)
  /\ Do(t, Sync(W(t)), {}, {})
  /\ Server /\ UNCHANGED <<late, used, earned>>

\* "Untuk orang tua" opens: look().
OpenCard(t) ==
  /\ Here(t) /\ tab[t].look.k = "none" /\ tab[t].lv = "no" /\ tab[t].an = "no"
  /\ tab[t].doomed = "-" /\ (mark \/ dev.prof # "guest")
  /\ Do(t, [W(t) EXCEPT !.t.look = Ask(W(t), "me", "card", {})], {}, {})
  /\ Server /\ UNCHANGED <<late, used, earned>>

\* "Gabungkan" or "Pakai akun": choose().
Choose(t, which) ==
  /\ Here(t) /\ tab[t].shown # NoAsk /\ tab[t].an = "no"
  /\ LET w == Changed(W(t)) IN
     Do(t, [w EXCEPT !.t.an = which, !.t.ask = w.t.shown, !.t.card = Ask(w, "me", "-", {})], {}, {})
  /\ Server /\ UNCHANGED <<late, used, earned>>

\* "Keluar": leave().
TapSignOut(t) ==
  /\ Here(t) /\ SignedIn(W(t)) /\ tab[t].lv = "no" /\ tab[t].doomed = "-"
  /\ Do(t, [W(t) EXCEPT !.t.lv = IF Answering(W(t)) THEN "answer" ELSE "wait"], {}, {}) /\ Server /\ UNCHANGED <<late, used, earned>>

\* A tap on sign in, or "Lanjut": the page leaves for Google. A request on its way may still be handled.
Lives(q) == q.k \in {"put", "signOut", "remove"} /\ q.st \in {"sent", "read"}
Given(t) == {[k |-> q.k, tok |-> q.tok, p |-> q.p, stars |-> q.stars] :
              q \in {r \in {tab[t].req, tab[t].card} : Lives(r)}}
ToGoogle(t, intent) ==
  /\ Here(t) /\ used.signIns < MaxSignIns
  \* The card has "Masuk" for a guest and for a session that ended, and "Hapus akun" for who is signed in.
  /\ IF intent = "-" THEN tab[t].known \in {"out", "ended"} \/ (~mark /\ dev.prof = "guest")
                     ELSE Deletion /\ intent = tab[t].known
  /\ late' = late \cup Given(t)
  /\ Do(t, [W(t) EXCEPT !.m = TRUE, !.wr = @ \/ OnItsWay(tab[t]), !.t = [NewTab(dev) EXCEPT !.away = TRUE, !.intent = intent]], {}, {})
  /\ Server /\ UNCHANGED <<used, earned>>

\* Back from Google as parent q: sign-in.ts finish(), and the new page. Another parent than the one
\* signed in changes nothing.
Back(t, q) ==
  /\ tab[t].away /\ used.signIns < MaxSignIns
  /\ LET now == IF cookie = 0 THEN "none" ELSE sess[cookie]
         other == now # "none" /\ Parent(now) # q
         p == IF q = "B" THEN "b1" ELSE IF acct["a1"].st = "deleted" THEN "a2" ELSE "a1"
         new == used.signIns + 1
         w == [W(t) EXCEPT !.c = IF other THEN @ ELSE new]
     IN /\ acct[p].st # "deleted"
        /\ used' = [used EXCEPT !.signIns = new]
        /\ sess' = IF other THEN sess
                   ELSE [k \in Tokens |-> IF k = new THEN p ELSE IF k = cookie THEN "none" ELSE sess[k]]
        /\ acct' = IF other THEN acct ELSE [acct EXCEPT ![p].st = "live"]
        /\ dev' = dev /\ mark' = mark /\ cookie' = w.c /\ UNCHANGED <<written, given, moved>>
        /\ tab' = [tab EXCEPT ![t] = [NewTab(dev) EXCEPT
                     !.doomed = tab[t].intent, !.ok = ~other, !.look = Ask(w, "me", "card", {})]]
        \* Only its own parent brings an account back to this phone.
        /\ cleared' = IF other THEN cleared ELSE cleared \ {p}
  /\ UNCHANGED <<late, earned, had>>

\* The page is loaded again, or the parent came back from Google without signing in.
Reload(t) ==
  /\ used.reloads < MaxReloads /\ used' = [used EXCEPT !.reloads = @ + 1]
  /\ late' = late \cup Given(t)
  /\ LET w == [W(t) EXCEPT !.wr = @ \/ OnItsWay(tab[t]), !.t = NewTab(dev)] IN
     Do(t, IF w.d.prof # "guest" \/ w.m THEN Sync(w) ELSE w, {}, {})
  /\ Server /\ UNCHANGED earned

\* "Hapus akun" on the last question, and "Jangan hapus" or a closed card: erase() and keep().
TapDelete(t) ==
  /\ tab[t].sure /\ tab[t].an = "no" /\ Do(t, [W(t) EXCEPT !.t.an = "wait"], {}, {})
  /\ Server /\ UNCHANGED <<late, used, earned>>
Disarm(w) == [w EXCEPT !.t.doomed = "-", !.t.sure = FALSE]
Keep(t) ==
  /\ tab[t].doomed # "-" /\ tab[t].an = "no" /\ Do(t, IF tab[t].sure THEN Sync(Disarm(W(t))) ELSE Follow(Disarm(W(t))), {}, {})
  /\ Server /\ UNCHANGED <<late, used, earned>>

-----------------------------------------------------------------------------
\* Answers.

Answered(q) == q.st = "done"
AfterGone(w, q, p) ==  \* askGone(), after the answer
  LET d == Drop(w, p) IN Changed(IF d.t.known = "ended" THEN Know(d, "out") ELSE d)

LookAnswer(t) ==
  /\ Answered(tab[t].look)
  /\ IF TooOld(W(t), tab[t].look)
     THEN Do(t, [W(t) EXCEPT !.t.look = Ask(W(t), "me", @.p, {})], {}, {})
     ELSE
     LET q == tab[t].look
         a == Heard([W(t) EXCEPT !.t.look = NoReq], q)
         p == a.t.doomed
         \* toConfirm(): the last question, only for the account that it was asked about.
         b == IF p = "-" \/ a.t.sure THEN a
              ELSE IF a.t.known = p THEN IF a.t.ok THEN [a EXCEPT !.t.sure = TRUE] ELSE Disarm(a)
              ELSE [Disarm(a) EXCEPT !.t.an = "since", !.t.card = Ask(a, "gone", p, {})]
         \* look() goes on first, also where a pass waits for the same answer.
         c == IF q.p = "card" /\ b.t.an # "since" THEN Follow(b) ELSE b
     IN Do(t, IF tab[t].pc # "me" THEN c
              ELSE IF Trouble(W(t), q) THEN End(c, "fail")
              ELSE IF SignedIn(c) THEN PassOn(c) ELSE AskGone(c, "signedOut"), {}, {})
  /\ Server /\ UNCHANGED <<late, used, earned>>

PassAnswer(t) ==
  /\ Answered(tab[t].req)
  /\ LET q == tab[t].req
         pc == tab[t].pc
         w == [W(t) EXCEPT !.t.req = NoReq]
         saved == [Stored(w) EXCEPT !.t.cloud = q.ans, !.t.checked = FALSE, !.wr = TRUE]
         left == SignedOutHere([w EXCEPT !.c = 0, !.t.lv = "no", !.t.pc = "idle"])
         gone == IF w.t.cloud = None THEN left ELSE ClearChild(left, w.t.cloud)
         \* What a PUT said after a clear is of a save that is gone: pass() only ends.
         said == IF q.over THEN "late" ELSE q.r
     IN Do(t,
          CASE pc = "put" /\ said = "late" -> End(w, "done")
            [] pc = "put" /\ said = "saved" -> End(SaveJoin(saved, w.t.sent, q.ans), "done")
            [] pc = "put" /\ said = "out" -> AskGone(Lost(w), "signedOut")
            [] pc = "put" /\ said = "notYours" -> AskGone([w EXCEPT !.t.refused = q.p], "notYours")
            [] pc = "put" /\ said = "fail" -> End([w EXCEPT !.wr = TRUE], "fail")
            \* The pass's own clear is of another account than the one that answered: its answer stays news.
            [] pc = "other" ->
                 LET d == IF q.r = "yes" THEN [Drop(w, q.p) EXCEPT !.t.news = w.t.news] ELSE w
                 IN End([d EXCEPT !.t.again = TRUE], "done")
            [] pc = "gone" /\ q.r = "yes" ->
                 LET g == AfterGone(w, q, q.p) IN
                 [g EXCEPT !.t.pc = "goneMe", !.t.req = Ask(g, "me", "-", {})]
            [] pc = "gone" /\ q.r # "yes" -> End(w, w.t.ret)
            [] pc = "goneMe" /\ TooOld(w, q) -> [w EXCEPT !.t.req = Ask(w, "me", "-", {})]
            [] pc = "goneMe" /\ ~TooOld(w, q) -> End(Heard(w, q), w.t.ret)
            [] pc = "leave" /\ q.r = "fail" -> [w EXCEPT !.t.lv = "no", !.t.pc = "idle"]
            [] pc = "leave" /\ q.r # "fail" -> IF gone.d.prof = "guest" THEN gone ELSE Know(gone, "ended"),
          {}, {})
  /\ Server /\ UNCHANGED <<late, used, earned>>

CardAnswer(t) ==
  /\ Answered(tab[t].card)
  /\ IF TooOld(W(t), tab[t].card)
     THEN Do(t, [W(t) EXCEPT !.t.card = Ask(W(t), "me", @.p, {})], {}, {})
     ELSE
     LET q == tab[t].card
         an == tab[t].an
         w == [W(t) EXCEPT !.t.card = NoReq, !.t.an = "no", !.t.ask = NoAsk, !.t.why = "-"]
         asked == tab[t].ask
         h == Latest(Heard(w, q))
         counts == /\ an \in {"combine", "account"} /\ ~Trouble(W(t), q) /\ ~q.chg /\ h.t.lv = "no"
                   /\ h.t.cloud # None /\ asked = [data |-> h.t.mem, account |-> h.t.cloud]
         applied == IF an = "combine" THEN SaveJoin(h, asked.data, asked.account)
                                      ELSE Replace(h, asked.data, asked.account)
         p == q.p
         why == tab[t].why
         Since(x, y) == [x EXCEPT !.t.an = "since", !.t.why = y, !.t.card = Ask(x, "gone", p, {})]
         Anew(x) == [x EXCEPT !.t.an = "anew", !.t.why = why, !.t.card = Ask(x, "me", "-", {})]
     IN Do(t,
          CASE counts -> Sync([applied EXCEPT !.t.shown = NoAsk])
            [] ~counts /\ an \in {"combine", "account"} -> IF Trouble(W(t), q) THEN h ELSE Sync(h)
            [] an = "remove" /\ q.r = "fail" -> [w EXCEPT !.t.cloud = None]
            [] an = "remove" /\ q.r = "deleted" ->
                 SignedOutHere(ClearDeleted(Disarm([w EXCEPT !.c = 0]), p))
            [] an = "remove" /\ q.r = "tooOld" -> Disarm(w)
            [] an = "remove" /\ q.r \in {"out", "notYours"} -> Since(Disarm(w), q.r)
            [] an = "since" /\ q.r = "yes" -> Anew(AfterGone(w, q, p))
            [] an = "since" /\ q.r # "yes" ->
                 CASE why = "out" -> Lost(w) [] why = "notYours" -> Anew(Changed(w)) [] OTHER -> Follow(w)
            [] an = "anew" -> IF why = "-" THEN Follow(Heard(w, q)) ELSE Heard(w, q),
          \* What the parent gave up or moved with a yes.
          IF counts /\ an = "account" THEN asked.data.stars ELSE {},
          IF counts /\ an = "combine" THEN asked.data.stars ELSE {})
  /\ Server /\ UNCHANGED <<late, used, earned>>

-----------------------------------------------------------------------------
\* The Worker. Each step is one D1 statement or one batch.

Slots == {"req", "look", "card"}
Puts(q) == q.k = "put"
Phone == UNCHANGED <<dev, mark, written, cookie, late, used, earned>>
Reply(t, slot, r, ans) ==
  tab' = [tab EXCEPT ![t][slot] = [@ EXCEPT !.st = "done", !.r = r, !.ans = ans, !.tok = 0, !.stars = {}]]

\* A deletion takes the sessions, the profile and the stars with the parent.
Wiped(p) ==
  /\ acct' = [acct EXCEPT ![p] = [st |-> "deleted", stars |-> {}]]
  /\ sess' = [k \in Tokens |-> IF sess[k] = p THEN "none" ELSE sess[k]]
  /\ given' = given \cup acct[p].stars /\ UNCHANGED moved
Stores(p, stars) ==
  /\ acct' = [acct EXCEPT ![p].stars = @ \cup stars] /\ had' = [had EXCEPT ![p] = @ \cup stars]

ServeMe(t, slot) ==  \* account.ts load()
  LET q == tab[t][slot] IN
  /\ q.k = "me" /\ q.st = "sent"
  /\ LET p == IF q.tok = 0 THEN "none" ELSE sess[q.tok] IN
     IF p = "none" THEN Reply(t, slot, "out", None)
     ELSE Reply(t, slot, "in", [prof |-> p, stars |-> acct[p].stars])
  /\ Phone /\ UNCHANGED <<acct, sess, had, given, moved, cleared>>
ServeGone(t, slot) ==  \* profiles.ts isGone()
  LET q == tab[t][slot] IN
  /\ q.k = "gone" /\ q.st = "sent"
  /\ Reply(t, slot, IF acct[q.p].st = "deleted" THEN "yes" ELSE "no", None)
  /\ Phone /\ UNCHANGED <<acct, sess, had, given, moved, cleared>>
ServeSignOut(t) ==  \* sessions.ts end()
  LET q == tab[t].req IN
  /\ q.k = "signOut" /\ q.st = "sent"
  /\ sess' = [k \in Tokens |-> IF k = q.tok THEN "none" ELSE sess[k]]
  /\ Reply(t, "req", "ok", None) /\ Phone /\ UNCHANGED <<acct, had, given, moved, cleared>>
ServeRemove(t) ==  \* account.ts remove()
  LET q == tab[t].card
      p == IF q.tok = 0 THEN "none" ELSE sess[q.tok] IN
  /\ q.k = "remove" /\ q.st = "sent" /\ Phone /\ UNCHANGED <<had, cleared>>
  /\ \/ /\ p = q.p /\ Wiped(p) /\ Reply(t, "card", "deleted", None)
     \/ /\ UNCHANGED <<acct, sess, given, moved>>
        /\ Reply(t, "card", IF p = "none" THEN "out" ELSE IF p = q.p THEN "tooOld" ELSE "notYours", None)

\* profiles.ts save(): the session is read, then one batch writes and reads the answer.
PutReads(t) ==
  LET q == tab[t].req
      p == IF q.tok = 0 THEN "none" ELSE sess[q.tok] IN
  /\ q.k = "put" /\ q.st = "sent"
  /\ IF p = "none" THEN Reply(t, "req", "out", None)
     ELSE tab' = [tab EXCEPT ![t].req.st = "read", ![t].req.r = p]
  /\ Phone /\ UNCHANGED <<acct, sess, had, given, moved, cleared>>
\* FALSE for PathNamesProfile: the stars go to whoever is signed in.
Theirs(who, p) == acct[p].st = "live" /\ (who = p \/ ~PathNamesProfile)
Target(who, p) == IF PathNamesProfile THEN p ELSE who
PutWrites(t) ==
  LET q == tab[t].req IN
  /\ q.k = "put" /\ q.st = "read"
  /\ IF Theirs(q.r, q.p) THEN Stores(Target(q.r, q.p), q.stars) ELSE UNCHANGED <<acct, had>>
  /\ IF ~SaveIsOneBatch THEN tab' = [tab EXCEPT ![t].req.st = "wrote"]
     ELSE IF Theirs(q.r, q.p)
       THEN Reply(t, "req", "saved", [prof |-> q.p, stars |-> acct[q.p].stars \cup q.stars])
     ELSE Reply(t, "req", "notYours", None)
  /\ Phone /\ UNCHANGED <<sess, given, moved, cleared>>
PutAnswers(t) ==
  LET q == tab[t].req IN
  /\ q.k = "put" /\ q.st = "wrote"
  /\ IF Theirs(q.r, q.p) THEN Reply(t, "req", "saved", [prof |-> q.p, stars |-> acct[q.p].stars])
     ELSE Reply(t, "req", "notYours", None)
  /\ Phone /\ UNCHANGED <<acct, sess, had, given, moved, cleared>>

\* No answer arrives in time, or a 503: the tab goes on, and the Worker may still do it, or has.
Fail(t, slot) ==
  LET q == tab[t][slot] IN
  /\ q.k # "none" /\ used.fails < MaxFails /\ q.r # "fail"
  /\ used' = [used EXCEPT !.fails = @ + 1]
  /\ late' = late \cup IF Lives(q) THEN {[k |-> q.k, tok |-> q.tok, p |-> q.p, stars |-> q.stars]} ELSE {}
  /\ Reply(t, slot, "fail", None)
  /\ Server /\ UNCHANGED <<dev, mark, written, cookie, earned, given, moved, cleared>>
ServeLate == \E q \in late :
  /\ late' = late \ {q}
  /\ LET p == IF q.tok = 0 THEN "none" ELSE sess[q.tok] IN
     CASE q.k = "put" /\ p # "none" /\ Theirs(p, q.p) -> Stores(Target(p, q.p), q.stars) /\ UNCHANGED <<sess, given, moved>>
       [] q.k = "remove" /\ p = q.p -> Wiped(p) /\ UNCHANGED had
       [] q.k = "signOut" -> /\ sess' = [k \in Tokens |-> IF k = q.tok THEN "none" ELSE sess[k]]
                             /\ UNCHANGED <<acct, had, given, moved>>
       [] OTHER -> UNCHANGED <<acct, sess, had, given, moved>>
  /\ UNCHANGED <<dev, mark, written, cookie, tab, used, earned, cleared>>

\* Another phone: a star for A, the account of A deleted, or this session ended.
OtherPhone(s) ==
  /\ s \notin earned /\ acct["a1"].st = "live" /\ earned' = earned \cup {s} /\ Stores("a1", {s})
  /\ UNCHANGED <<dev, mark, written, cookie, tab, sess, late, used, given, moved, cleared>>
OtherPhoneDeletes ==
  /\ Deletion /\ acct["a1"].st = "live" /\ Wiped("a1")
  /\ UNCHANGED <<dev, mark, written, cookie, tab, late, used, earned, had, cleared>>
SessionEnds ==
  /\ cookie # 0 /\ sess[cookie] # "none" /\ sess' = [sess EXCEPT ![cookie] = "none"]
  /\ UNCHANGED <<dev, mark, written, cookie, tab, acct, late, used, earned, had, given, moved, cleared>>

Serve(t, slot) ==
  \/ ServeMe(t, slot) \/ ServeGone(t, slot)
  \/ slot = "req" /\ (ServeSignOut(t) \/ PutReads(t) \/ PutWrites(t) \/ PutAnswers(t))
  \/ slot = "card" /\ ServeRemove(t)
\* With an \E, as everystate then gives the three one name, which a run of the code can log.
Hear(t) == \E slot \in Slots :
  CASE slot = "look" -> LookAnswer(t) [] slot = "req" -> PassAnswer(t) [] slot = "card" -> CardAnswer(t)

Next ==
  \/ \E t \in Tabs :
       \/ \E s \in PhoneStars : Shift(t, s)
       \/ Trigger(t) \/ OpenCard(t) \/ TapSignOut(t) \/ Reload(t)
       \/ Choose(t, "combine") \/ Choose(t, "account")
       \/ \E p \in Profiles \cup {"-"} : ToGoogle(t, p)
       \/ \E q \in {"A", "B"} : Back(t, q)
       \/ TapDelete(t) \/ Keep(t)
       \/ Hear(t)
       \/ ServeSignOut(t) \/ ServeRemove(t) \/ PutReads(t) \/ PutWrites(t) \/ PutAnswers(t)
       \/ \E slot \in Slots : ServeMe(t, slot) \/ ServeGone(t, slot) \/ Fail(t, slot)
  \/ ServeLate
  \/ \E s \in OtherStars : OtherPhone(s)
  \/ OtherPhoneDeletes \/ SessionEnds

Spec == Init /\ [][Next]_vars
SameTabs == Permutations(Tabs)  \* The tabs are alike. For the safety checks only.
\* Leaves out a trigger that only waits for a pass or for "Keluar": the same trigger right after it does the
\* same. Fewer states, and no order is lost.
TriggersThatCount == tab' # tab => \A t \in Tabs :
  tab' # [tab EXCEPT ![t].again = TRUE] /\ tab' # [tab EXCEPT ![t].after = @ + 1]
\* Every request is answered in the end. Nobody has to tap anything.
Fair == Spec /\ \A t \in Tabs :
  /\ \A slot \in Slots : WF_vars(Serve(t, slot))
  /\ WF_vars(LookAnswer(t)) /\ WF_vars(PassAnswer(t)) /\ WF_vars(CardAnswer(t))

-----------------------------------------------------------------------------
\* The promises.

\* A star that a child earned is on the phone or in an account, unless the parent gave it up.
NoStarIsLost ==
  earned \subseteq dev.stars \cup given \cup UNION {acct[p].stars : p \in Profiles}

\* The stars of one account never get into another one or into a guest's save, unless the parent said so.
StarsStayInTheirAccount ==
  \A p \in Profiles :
    /\ \A q \in Profiles \ {p} : (had[p] \cap had[q]) \subseteq moved
    /\ dev.prof # p => (dev.stars \cap had[p]) \subseteq moved

\* What a sign-out or a deletion cleared never comes back to this phone by itself.
ClearedStaysCleared == dev.prof \notin cleared

\* A star on the phone of a signed-in parent reaches the account by itself, without another tap.
Settled == ~(\E t \in Tabs : tab[t].away)
Mine(s) == dev.prof \in Profiles /\ cookie # 0 /\ sess[cookie] = dev.prof /\ s \in dev.stars
StarsArrive ==
  \A s \in PhoneStars : <>[](Mine(s) /\ Settled => s \in acct[dev.prof].stars)

\* Each of these has to break, or the promise above it was checked on states that never come up.
ReachClearedAfterKeluar == ~(\E p \in Profiles : p \in cleared /\ acct[p].st = "live" /\ acct[p].stars # {})
ReachStarsOfTwoParents == ~(had["a1"] # {} /\ had["b1"] # {})
ReachDeletedByThisPhone == ~(\E t \in Tabs : tab[t].an = "remove" /\ tab[t].card.r = "deleted")
\* A deletion does not always clear: a join whose stars never left the phone is taken back.
ReachTakenBack == [][~(dev.prof \in Profiles /\ dev'.prof = "guest" /\ dev'.stars # {})]_vars
====
