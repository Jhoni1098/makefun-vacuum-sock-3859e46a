# Wordless Standoff: Robot Vacuum vs. One Stubborn Sock

[![make.fun · u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a.svg)](https://make.fun/c/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)
[![rank](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/Jhoni1098/makefun-vacuum-sock-3859e46a/rank.svg)](https://make.fun/c/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)
[![reward](https://make.fun/badge/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a/Jhoni1098/makefun-vacuum-sock-3859e46a/reward.svg)](https://make.fun/c/u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a?utm_source=github&utm_medium=readme&utm_campaign=u-luna-dev-wordless-standoff-robot-vacuum-vs-one-3859e46a)

A wordless western standoff drawn entirely in code: a round robot vacuum
in a cowboy hat glares across a living room rug at one stubborn striped
sock standing its ground, arm akimbo, tiny hat and all. Dust puffs, sweat
drops, noon sun through the window, and a dust bunny tumbleweed rolling
through the foreground. No text in the picture.

The program is pure Node with no dependencies and no network. It renders
a supersampled pixel buffer and encodes the PNG itself (zlib deflate plus
manual PNG chunks and CRC), writing `entry.png` (1024x1024) to the output
directory (`MAKEFUN_OUTPUT_DIR`, default `/output`).

Run:

```sh
node main.ts
```
