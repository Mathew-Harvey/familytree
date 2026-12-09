# Lives

One JSON file per deceased person, named by GEDCOM id without the `@` signs (`I14.json` for `@I14@`).

Each file separates three kinds of statement, and the site renders them differently:

- `known`: facts with a record behind them. Keep `source` and `confidence` (`confirmed`, `probable`, `guess`, matching the GEDCOM notes).
- `inferred`: what can reasonably be assumed from the time, the place and the trade. Each needs a `basis`. `confidence` is `likely`, `possible` or `family story`. The site labels every one of these as an inference, never as a fact.
- `vignette`: a short imagined scene, built only from items in `known` and `inferred`. The site calls it "a day, imagined from the record".

`world` lists dated events in the person's lifetime, `quotes` are short passages from contemporary sources, `images` and `films` are media references (images must be in `assets/credits.json`; films must be `youtube` or `archive` ids), `trades` are ids from `data/trades.json`, `eras` are ids from `data/eras.json`.

Grok: when you add or change a fact in the GEDCOM, update `known` here too. Do not move anything from `inferred` to `known` without a source. Run `node scripts/validate.mjs` before you push.
