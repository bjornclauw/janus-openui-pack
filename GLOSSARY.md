---
title: Glossary
summary: Agreed project terms for the Janus OpenUI pack.
---

# Glossary

## Pack

A folder with `pack.json`, `render.js` and `style.css` that Janus loads to draw OpenUI components. This repository builds the official one, id `openui-official`.

## Renderer

A function registered with `janus.openui.register(name, ...)` that turns a component's props into markup, with an optional `mount` for local behaviour.

## Group

One source pair, `src/renderers/<group>.js` and `src/styles/<group>.css`. `PORTING.md` lists which group owns which component.

## Manifest

`pack.json`. Generated: component names, props and signatures from `@openuidev/react-ui`, plus the list of registered renderers.

## Host

Janus. It parses programs, validates them, runs state, actions, queries and forms, and provides them to renderers as `ctx.openui`.

## Contract

The frozen `ctx.openui` API (`contract/openui-runtime-v1.md`). `contract/mock.mjs` implements it for tests.

## Inert

A component that needs `ctx.openui` but did not get it. Its root carries `data-openui-runtime="missing"` and its controls do nothing.

## Preview and screenshot

`npm run preview` prints markup from a mock runtime: variables and queries stay unresolved. `npm run screenshot` renders through the real Janus runtime into a PNG. The Janus catalogue uses the same renderer for its OpenUI widget screenshots.
