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
safe keypad. Pocket items combine: click one item, then click the thing
it belongs on. The hint button is always there, three levels deep for
each stage of the escape: a direction, the place to look, then the exact
step. Press H for the next level. Hints used are counted on the end
screen, so a clean escape can prove it.

## The three locks

1. **The drawer dial.** Three harbour symbols. The signal-flag poster by
   the desk shows the order in plain sight. Inside: a fuse and a note.
2. **The wall safe.** A keypad code read off the buoy painting, once the
   little violet lamp above it has power. Inside: the brass key, its
   teeth orange with rust.
3. **The chained door.** A harbour chain and a padlock. The rusted key
   sticks fast in it: find the lamp oil can in the crate under the safe
   and combine the oil with the key in your pockets before it will turn.

A screwdriver under the rug corner starts the chain. Wrong keypad codes
lock the safe for a spell, so read the painting instead of guessing. If
the water is winning, the brass stopcock by the door slows the flood
once, for ninety seconds. The harbourmaster's note mentions it, and the
plate on the pipe does too.

## Layout

- `game/src/puzzles.js`: the lock chain, item combining and tiered hints as pure state and rules
- `game/src/room-art.js`: the office in one frame, stopcock and all
- `game/src/zoom-panels.js`: close-ups, clue beside lock
- `game/src/inventory.js`: the pocket bar, item icons, rust and oil states
- `game/src/audio.js`: synthesized rain, clicks, brass and buzzes
- `game/src/shots.js`: screenshot staging, real reachable states
- `main.ts`: copies `game/` and `screenshots/` out and writes the dossier

## License

MIT, see `LICENSE`.
