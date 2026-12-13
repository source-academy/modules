---
title: Game Bundle
---

# Introduction

The `game` module lets students program the room of the Source Academy game. A room script defines the functions `preload`, `create` and, if it needs it, `update`, and uses the functions of the module to load assets and to create, place and listen to game objects. It can be written in any language that the language directory gives a `roomScript` (JavaScript and Python today); the module is the same in all of them, and the empty list, `null` in JavaScript, is `None` in Python.

## Documentation

The [documentation](https://source-academy.github.io/modules/documentation/modules/game.html) of the module has each function, and a room script in Python.

## How it works

The student's program runs in a Conductor worker, not next to the game. Every function of the module records a command, and the commands go to the game in batches over a channel (`protocol.ts`); a game object that the student holds is only a handle.

The program registers `preload`, `create` and `update` with `register_room_script`, and the game calls them back, `update` once per frame. The frontend adds the registration code to the student's program, as the `roomScript` of the language says (see the [language directory](https://github.com/source-academy/language-directory)), so students do not write it.
