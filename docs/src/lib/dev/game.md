---
title: Game Bundle
---

# Introduction

The `game` module lets you program the room of the Source Academy game. A room script defines the functions `preload`, `create` and, if it needs it, `update`, and uses the functions of the module to load assets and to create, place and listen to game objects. It can be written in any language that the language directory gives a `roomScript` (JavaScript and Python today).

## Documentation

The [documentation](https://source-academy.github.io/modules/documentation/modules/game.html) of the module has each function, and a room script in Python.

## How it works

Your program runs in a Conductor worker, not next to the game. Every function of the module records a command, and the commands go to the game in batches over a channel (`protocol.ts`); a game object that you hold is only a handle.

The program registers `preload`, `create` and `update` with `register_room_script`, and the game calls them back, `update` once per frame.

You do not write the registration. The `roomScript` of a language in the [language directory](https://github.com/source-academy/language-directory) is not a room script: it describes how to find the `preload`, `create` and `update` that your room script defines in that language, and the default room script. The frontend uses it to add the registration code to your program.
