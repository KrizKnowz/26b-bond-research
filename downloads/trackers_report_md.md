# ETF Tracker integration and prediction diagnostics

Data through **2026-11-30**. Comparison: **361,047 trades**, **1,565 bonds**, **147 dates**, 2026-05-01–2026-11-30, 10:00 inclusive to 15:30 exclusive ET.

## Verified integration

Pinle Jiang's [December 1 commit](https://github.com/KrizKnowz/26B/commit/2874c5acbc2d26a2535432cf369eebbe1d8150c7) supplies the same eight files as the local package. It contains result tables and bond lists, not the underlying analysis code. The older `pinle/eligibility-etf-robustness-phase15` branch contains TRACE/staleness audits and is not the missing daily Tracker implementation.

The supplied team list contains **449** bonds, the supplied daily list **472**, and **307** appear in both (614 in their union). The current maintained co-movement classification is a separate reconstruction and must not be substituted for the external team list.

The package's daily formation rule is at least 20 paired returns, beta t ≥ 3, and correlation ≥ 0.539047, fitted over January–April. These labels are evaluated only from May. The full 1,415-bond formation table is absent, so an omitted CUSIP is **outside the supplied Tracker list**, not a verified Non-tracker.

## Current-sample price-prediction comparison

The supplied daily Tracker list has 94,348 matching trades. Its P0 → P1 reduction is **1.638 bp**, with a recomputed paired whole-date 95% interval **[1.362, 1.929]**. Positive gain means lower P1 absolute error. Historical aggregate reproduction is not applicable to this explicit full-common sample. The original supplied figures remain contextual and are not expected to equal extended-period results.

| model | n | bonds | mae_bps | rmse_bps |
| --- | --- | --- | --- | --- |
| Smoothed price (P0) | 94348 | 458 | 16.408 | 38.598 |
| Previous-price regression | 94348 | 458 | 15.960 | 37.686 |
| ETF-adjusted fair value | 94348 | 458 | 14.770 | 37.134 |
| ETF-adjusted fair value + regression | 94348 | 458 | 14.954 | 37.332 |

![Matched errors for supplied daily Trackers](figures/supplied_tracker_errors.png)

Every model is scored on the same trades. P0 is the internal smoothing anchor, included to isolate the incremental ETF contribution; it is not a fourth headline model. This run uses every saved core-session common-model target from `dashboard_fc2e868c9d8092b143f6`, then restricts evaluation to dates after formation; no regression-lab cohort is substituted.

## Supplied evidence and reproduction limits

| Group | Trades | P0 MAE | P1 MAE | Gain | Status |
| --- | --- | --- | --- | --- | --- |
| High / Tracker | 59994 | 14.176 | 12.646 | 1.529 | Supplied aggregate |
| Middle | 72605 | 15.803 | 14.731 | 1.072 | Supplied aggregate |
| Low | 63695 | 28.682 | 28.014 | 0.668 | Supplied aggregate |
| Non-tracker | 136300 | 21.822 | 20.938 | 0.883 | Supplied aggregate |
| No eligible label | 32719 | 16.269 | 15.519 | 0.749 | Supplied aggregate |
| All | 229013 | 19.025 | 17.992 | 1.033 | Supplied aggregate |

The middle/low/Non-tracker aggregates remain attributed to the supplied workbook/JSON. They cannot be independently regrouped exactly without the missing complete formation table. The supplied June retention counts are 275 retained, 89 failing correlation only, 1 failing t only, 86 failing both and 21 with insufficient data. Liquidity-controlled effects and October context are imported evidence, not fresh local estimates. The supplied quote-rule test remains a later-TRACE-price diagnostic; it is not part of the price-prediction model or a verified trading result.

## Repeatable local classification and monthly refresh

Local reconstruction: completed co-movement daily side-adjusted last-batch returns and their matched-gap owner-ETF returns; HC1 beta t; 1–5-session gaps retained. This is not Pinle's missing daily implementation.

Local formation has 1373 eligible bonds and 456 Trackers; its correlation cuts are 0.454557 and 0.605425. These locally estimated cuts remain fixed for every later monthly refresh. May uses the initial formation list; subsequent months use the preceding 60 completed market dates, with at least 20 valid matched returns. A label's last input date is strictly before its effective date.

Local frozen-group MAE (bp):

| group | b3 | integrated | p0 | p1 |
| --- | --- | --- | --- | --- |
| Insufficient | 22.564 | 20.009 | 20.243 | 19.266 |
| Non-tracker | 27.016 | 25.873 | 26.527 | 25.483 |
| Tracker | 14.506 | 13.338 | 14.596 | 13.160 |

| evaluation_month | frozen_trackers | refreshed_trackers | retained | entered | exited | insufficient_original | latest_input_date | effective_from |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-05 | 456 | 456 | 456 | 0 | 0 | 0 | 2026-04-30 | 2026-05-01 |
| 2026-06 | 456 | 682 | 438 | 244 | 18 | 1 | 2026-05-29 | 2026-06-01 |
| 2026-07 | 456 | 585 | 318 | 267 | 138 | 1 | 2026-06-30 | 2026-07-01 |
| 2026-08 | 456 | 478 | 240 | 238 | 216 | 3 | 2026-07-31 | 2026-08-01 |
| 2026-09 | 456 | 369 | 185 | 184 | 271 | 4 | 2026-08-31 | 2026-09-01 |
| 2026-10 | 456 | 796 | 331 | 465 | 125 | 4 | 2026-09-30 | 2026-10-01 |
| 2026-11 | 456 | 684 | 294 | 390 | 162 | 2 | 2026-10-30 | 2026-11-01 |

![Local monthly Tracker persistence](figures/local_tracker_refresh.png)

This refresh changes group membership, not the three saved forecasts. Differences between refreshed and frozen subgroup MAEs can reflect composition; they do not demonstrate an improvement from refitting a model. Monthly and staleness-stratified tables are exported for further comparisons.

## Use in the fair-value workflow

Use ETF tracking strength to describe where the ETF update is informative and where uncertainty is higher. The three models remain intact. A next experiment can use strictly prior correlation and beta uncertainty to shrink the ETF response or partially pool a residual model, with candidate selection before a later assessment period. Compare against P1 on identical trades, including staleness and liquidity controls; do not hard-exclude unlisted or thinly traded bonds.

## Information timing and limitations

- The package includes positive lists and reported tables, but no complete formation population or implementation. Absence from a supplied list does not mean Non-tracker.
- The local daily reconstruction uses the audited co-movement panel and is a separate classification, not an exact reproduction of Pinle's daily rule. Shared HYG/JNK bonds retain the existing owner-ETF blend.
- January–April labels are used only from May. Monthly refresh uses earlier completed market dates and frozen local formation thresholds. No labels are applied to March–April predictions.
- Current sector, rating and ETF membership references are retrospective. Execution timestamps do not establish actual TRACE dissemination availability.
- Tracker groups are diagnostics, not added forecast inputs. The three baseline models and their predictions are unchanged.
- Intervals are paired whole-date bootstrap percentile intervals, pointwise 95%; these periods have already been inspected.
- Supplied quote-rule and October statistics remain attributed research context. Local price predictions are separately scored only through the reported sample end; no executable quotes or fills are inferred.

## Reproduce

Run `python3 scripts/corporate_bonds/run_tracker_research.py --full-common-sample`. The original handoff is preserved in `research/archive/26B_Pinle_Work_Package`; normalized, checksummed inputs and attribution are in `research/imports/pinle_20261201`. The pipeline writes immutable runs, checked artifacts, the local dashboard's ETF tracking page, and research downloads.
