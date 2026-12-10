---
title: Screenshots render through the Janus runtime
summary: Pack previews that need variables, queries or config use the real Janus runtime, not the testbench or the mock
status: accepted
review_status: unreviewed
created: 2026-12-10
last_reviewed: 2026-12-10
---

# Screenshots render through the Janus runtime

## Choice

To see what a program looks like in a note, render it with `scripts/openui-preview.mjs` from `obsidian-janus`, which loads this pack into the real runtime. `npm run screenshot` wraps it. The testbench and `npm run preview` stay as component-level tools.

## Reason

The testbench and `preview` render a parsed tree through `contract/mock.mjs`. Variables and query results are not resolved there: a program that shows `$count` prints `[object Object]`. The Janus runtime resolves variables, config, queries and actions, so its output matches a note.

## Consequences

- The catalogue uses the same script for OpenUI widget screenshots, with this repository's root as the pack.
- An optional CI job (`janus-compat`, on when the `JANUS_REF` variable is set) renders `examples/preview.openui` with a given Janus ref, so a pack change cannot break real rendering unnoticed.
- This repository still does not import the plugin; the screenshot is a separate checkout.
