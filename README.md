# The Tide Office

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/kiroroai/best-escape-room-game-20261221-1600/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/kiroroai/best-escape-room-game-20261221-1600/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

A one-room point-and-click escape game. The harbourmaster locked you in
with the tide ledger, the rain is up, and the water coming under the door
gives you twelve minutes.

## How to play

Open `game/index.html` in a desktop browser, or serve it locally:

```
node serve.ts
```

Then visit http://localhost:8080. No network, no build step, no library:
the room, the locks and every sound are drawn and synthesized in code.

Click the room to examine and use things. Tab moves between hotspots,
Enter activates, Esc closes a close-up, and the number keys work on the
safe keypad. A hint button appears only when you stall or keep failing.

## The three locks

1. **The drawer dial.** Three harbour symbols. The signal-flag poster by
   the desk shows the order in plain sight. Inside: a fuse and a note.
2. **The wall safe.** A keypad code read off the buoy painting, once the
   little violet lamp above it has power. Inside: the brass key.
3. **The chained door.** A harbour chain and a padlock, opened with the
   brass key before the tide fills the office.

A screwdriver under the rug corner starts the chain. Wrong keypad codes
lock the safe for a spell, so read the painting instead of guessing.

## Layout

- `game/src/puzzles.js`: the lock chain as pure state and rules
- `game/src/room-art.js`: the office in one frame
- `game/src/zoom-panels.js`: close-ups, clue beside lock
- `game/src/inventory.js`: the pocket bar and item icons
- `game/src/audio.js`: synthesized rain, clicks, brass and buzzes
- `game/src/shots.js`: screenshot staging, real reachable states
- `main.ts`: copies `game/` and `screenshots/` out and writes the dossier

## License

MIT, see `LICENSE`.
