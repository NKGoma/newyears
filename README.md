# Midnight Is Locked 🔒

A New Year's Eve trivia escape game for two teams, one projector and one phone per team. Every question and every lock has one correct answer, and the game checks it.

## Rules

1. **Answer.** Players take turns. Each player gets questions made for them. Right = 2 points.
2. **Steal.** Wrong or too slow? The other team may talk it over and take 1 point.
3. **Draw it or build it.** In some rooms one player draws a secret word on the whiteboard or makes it with play dough. The team has one guess. Right = 2 points.
4. **Open the lock.** Then both teams race to open the room's lock. First = 3 points. A wrong answer freezes your team for 10 seconds.
5. **Crack the vault.** Each of the six locks gives one digit. Put the six digits in the right order first = 6 points.

Each team also has three 50:50 helps and one **Double it** (+4 or −2). In the code locks, the kids can win hints on the phone. Every third question is about the family, if you filled in **Family questions** on the first screen (they stay on the laptop). Most points wins.

## Play

1. Open the page on the laptop that is connected to the projector and speakers. Press **F** for fullscreen.
2. Each team scans its own QR code with one phone.
3. Check names, teams and question types. Press **Test sound**, then **Start the game**.

No phone? The laptop can do everything: A–D to answer, **1** or **2** when a team wants to answer a lock (shout or hit a real buzzer), then type and press Enter.

| Key | Action |
| --- | --- |
| Space / Enter | Next |
| A–D | Answer |
| 1 / 2 | Answer a lock for the left / right team |
| P | Pause |
| U | Undo |
| M | Menu: fix the score, show the QR codes, jump to the vault |
| F | Fullscreen |

If the laptop page closes, open it again: the game continues where it stopped. At midnight the game pauses itself for the countdown.

## Put it online

GitHub → Settings → Pages → Deploy from a branch → choose the branch and `/ (root)` → Save.

## Change questions

All questions are in `js/content.js` and `js/egypt.js`. The **first** answer is the correct one; the game shuffles them. Run `npm test` after a change.

## Notes

Plain HTML, CSS and JavaScript with no build step. The phone connection, sounds and colours come from [spielchen](https://github.com/NKGoma/spielchen). Phones connect through the public PeerJS server, so laptop and phones need internet. Songs are 30-second previews from Apple (links in `js/previews.js`); without them the Music Lock becomes a puzzle.
