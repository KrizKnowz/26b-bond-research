# Adaptive bond valuation and the sector × rating × Tracker grid

Run `adaptive_f489e2f0f1499322088f`. Assessment: **2026-07-01–2026-11-30**, **263,645 identical trades**, **1,562 bonds**, 10:00 inclusive to 15:30 exclusive Eastern. Price errors are basis points relative to observed transaction prices.

## What changed

1. **Tracking and categories:** monthly bond ETF slopes are shrunk toward sector × rating slopes, with pooled/membership fallbacks. January–April forms the first May labels; later labels use 60 earlier market dates. The binary Tracker label does not exclude bonds.
2. **Market-aligned smoothing:** older side-adjusted observations are moved to a common ETF time before exponential averaging. The original 30-minute time weights remain. Observations without a valid historical ETF quote remain unshifted; no observations are dropped. The post-state ETF move is applied exactly once.
3. **Regression loss:** B3 and integrated variants predict log return around their own single price anchor with identical regularized designs under squared, Huber and absolute losses. All bond offsets are shrunk; unseen bonds use the pooled/grid estimate. Tracker interactions and a combined adaptive-P1 anchor are additional declared candidates.
4. **Uncertainty:** 90% and 95% bands use previous out-of-sample residuals, refreshed monthly over 60 earlier dates. Sparse sector × rating × Tracker × staleness cells back off to broader groups. Fixed May–June pooled bands provide a development-period comparison for every model, including the new regressions. Liquidity and ETF validity are coverage diagnostics; they do not separately determine band width in this first specification.

## Development decisions

Only May–June chooses candidates. A variant must improve its family's MAE by at least 0.02 bp and increase RMSE by no more than 1%; nonconverged or capped development fits cannot win. Coefficients continue to refit monthly using earlier outcomes.

| family | selected | baseline development mae bps | selected development mae bps | development gain bps |
| --- | --- | --- | --- | --- |
| b3 | B3 · relative-return absolute loss | 19.035 | 18.511 | 0.523 |
| p1 | P1 · adaptive beta + aligned P0 | 18.023 | 17.888 | 0.135 |
| integrated | Integrated · relative-return absolute loss | 18.352 | 18.027 | 0.326 |

## Matched assessment results

| model | n | mae bps | rmse bps | bias bps | p95 absolute bps | bond equal mae bps | nonpositive predictions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Previous-price regression (B3) | 263,645 | 23.846 | 147.933 | 1.679 | 73.858 | 30.331 | 1 |
| ETF-adjusted fair value (P1) | 263,645 | 21.828 | 88.338 | 1.472 | 68.175 | 25.871 | 0 |
| ETF-adjusted fair value + regression | 263,645 | 22.227 | 87.593 | 1.635 | 69.374 | 26.520 | 0 |
| P1 · adaptive beta + aligned P0 | 263,645 | 21.671 | 88.012 | 1.377 | 67.697 | 25.701 | 0 |
| B3 · relative-return absolute loss | 263,645 | 22.612 | 89.604 | 1.643 | 70.129 | 26.779 | 0 |
| Integrated · relative-return absolute loss | 263,645 | 21.975 | 88.512 | 1.442 | 68.537 | 26.045 | 0 |

| model | baseline | mae change bps | ci low | ci high |
| --- | --- | --- | --- | --- |
| P1 · adaptive beta + aligned P0 | ETF-adjusted fair value (P1) | -0.157 | -0.216 | -0.106 |
| B3 · relative-return absolute loss | Previous-price regression (B3) | -1.234 | -2.276 | -0.531 |
| Integrated · relative-return absolute loss | ETF-adjusted fair value + regression | -0.252 | -0.419 | -0.123 |
| Integrated · relative-return absolute loss | ETF-adjusted fair value (P1) | 0.147 | 0.077 | 0.220 |
| B3 · relative-return absolute loss | ETF-adjusted fair value (P1) | 0.784 | 0.370 | 1.436 |

Negative paired MAE changes favor the candidate. Intervals resample whole dates, are pointwise 95% intervals and are not adjusted for the number of comparisons. A retained baseline needs no candidate-versus-itself interval. Finite nonpositive baseline forecasts remain in price-error metrics and are counted explicitly.

### Nonpositive saved forecasts retained

| model | cusip | clock | actual price | forecast price | error bps |
| --- | --- | --- | --- | --- | --- |
| Previous-price regression (B3) | 093536AA8 | 2026-09-30 10:02:33 | 2.625 | -11.351 | -53,240.833 |

Previous-price regression (B3): nonpositive forecasts contribute 0.202 bp to the full-cohort MAE and 49.13% of its squared-error sum. They remain in all headline metrics; this concentration matters when interpreting RMSE improvements.
| model | fallback folds | fallback rows | prediction cap rows |
| --- | --- | --- | --- |
| B3 · relative-return absolute loss | 0.000 | 0.000 | 0.000 |
| P1 · adaptive beta + aligned P0 | 0.000 | 0.000 | 0.000 |
| Integrated · relative-return absolute loss | 1.000 | 51,926.000 | 1.000 |

Numerical fallbacks and capped forecasts remain in assessment. These counts distinguish a completed selected-model fit from an explicitly triggered numerical fallback.

![Monthly error](figures/monthly_errors.png)

Monthly points pool individual target-trade errors. The first vertical line separates development and assessment; the second marks October. All candidate results, including unsuccessful variants, are retained in metrics.csv.

## Complete candidate comparison

Every row uses the same assessment trades. Candidates remain visible even when they failed the development selection rule. A numerical fallback is documented in folds.csv and cannot qualify as a successful development fit.

| model | mae bps | rmse bps | bias bps | p95 absolute bps |
| --- | --- | --- | --- | --- |
| Previous-price regression (B3) | 23.846 | 147.933 | 1.679 | 73.858 |
| B3 · relative-return absolute loss | 22.612 | 89.604 | 1.643 | 70.129 |
| B3 · relative-return Huber loss | 22.624 | 89.578 | 1.724 | 70.098 |
| B3 · relative-return squared loss | 23.513 | 89.301 | 2.152 | 73.780 |
| B3 · Tracker-aware ETF response | 23.329 | 89.151 | 1.977 | 71.957 |
| ETF-adjusted fair value + regression | 22.227 | 87.593 | 1.635 | 69.374 |
| Integrated · adaptive P1 and Tracker controls | 22.189 | 87.797 | 1.600 | 69.046 |
| Integrated · relative-return absolute loss | 21.975 | 88.512 | 1.442 | 68.537 |
| Integrated · relative-return Huber loss | 21.851 | 88.288 | 1.497 | 68.348 |
| Integrated · relative-return squared loss | 22.269 | 88.102 | 1.605 | 69.265 |
| ETF-adjusted fair value (P1) | 21.828 | 88.338 | 1.472 | 68.175 |
| P1 · adaptive beta + aligned P0 | 21.671 | 88.012 | 1.377 | 67.697 |
| P1 · Tracker and sector–rating beta | 21.743 | 88.041 | 1.454 | 67.812 |
| P1 · market-aligned P0 | 21.767 | 88.317 | 1.407 | 68.086 |

## October–November separately

| model | n | mae bps | rmse bps | bias bps | p95 absolute bps | bond equal mae bps | nonpositive predictions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Previous-price regression (B3) | 119,285 | 28.460 | 100.740 | 3.415 | 89.612 | 35.588 | 0 |
| ETF-adjusted fair value (P1) | 119,285 | 26.171 | 98.574 | 1.888 | 84.249 | 32.213 | 0 |
| ETF-adjusted fair value + regression | 119,285 | 26.704 | 99.009 | 2.166 | 86.066 | 32.953 | 0 |
| P1 · adaptive beta + aligned P0 | 119,285 | 26.000 | 98.132 | 1.884 | 83.629 | 32.029 | 0 |
| B3 · relative-return absolute loss | 119,285 | 27.078 | 100.189 | 2.484 | 86.200 | 33.396 | 0 |
| Integrated · relative-return absolute loss | 119,285 | 26.506 | 98.967 | 2.016 | 85.328 | 32.677 | 0 |

This later period does not choose the specification. It is evaluated after the same development decision; it is not described as a live deployment.

## Sector × rating × Tracker

The exported grid retains sector, rating and Tracker status separately, with a further prior-month liquidity breakdown. Sparse cells are flagged when fewer than 100 trades or five bonds are observed; they remain in aggregate evaluation. Differences between groups can reflect composition.

![Sector and rating grid](figures/sector_rating_grid.png)

## Prediction uncertainty

![Interval coverage and width](figures/interval_coverage.png)

| model | method | n | unavailable rows | coverage | mean width bps | matched methods n | matched methods coverage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Previous-price regression (B3) | adaptive | 263,644 | 1 | 0.865 | 82.801 | 263,644 | 0.865 |
| Previous-price regression (B3) | fixed | 263,644 | 1 | 0.861 | 73.240 | 263,644 | 0.861 |
| ETF-adjusted fair value (P1) | adaptive | 263,645 | 0 | 0.870 | 77.790 | 263,645 | 0.870 |
| ETF-adjusted fair value (P1) | fixed | 263,645 | 0 | 0.869 | 68.764 | 263,645 | 0.869 |
| ETF-adjusted fair value + regression | adaptive | 263,645 | 0 | 0.870 | 78.918 | 263,645 | 0.870 |
| ETF-adjusted fair value + regression | fixed | 263,645 | 0 | 0.870 | 70.077 | 263,645 | 0.870 |
| B3 · relative-return absolute loss | adaptive | 263,645 | 0 | 0.867 | 79.697 | 263,645 | 0.867 |
| B3 · relative-return absolute loss | fixed | 263,645 | 0 | 0.863 | 70.532 | 263,645 | 0.863 |
| P1 · adaptive beta + aligned P0 | adaptive | 263,645 | 0 | 0.871 | 77.254 | 263,645 | 0.871 |
| P1 · adaptive beta + aligned P0 | fixed | 263,645 | 0 | 0.869 | 68.147 | 263,645 | 0.869 |
| Integrated · relative-return absolute loss | adaptive | 263,645 | 0 | 0.869 | 77.851 | 263,645 | 0.869 |
| Integrated · relative-return absolute loss | fixed | 263,645 | 0 | 0.867 | 68.517 | 263,645 | 0.867 |

Coverage is the fraction of observed prices inside available bands, not the probability that latent fair value lies inside one. Nonpositive baseline forecasts cannot support log-price bands: those bands are unavailable and counted, while their point errors remain in evaluation. Width is the full upper-minus-lower price range divided by the forecast, in bp. Both accuracy and width matter. The post-trade anomaly fields are diagnostics, never inputs to that same forecast.

All models use the same May-onward calibration history. Fixed bands retain May–June residuals; adaptive bands move through up to 60 earlier dates. Development selection and initial calibration share earlier residuals, so assessment coverage is empirical and post-selection, without a formal conditional-coverage guarantee.

## What the results support

- **B3 · relative-return absolute loss:** July–November MAE changes from 23.846 to 22.612 bp (-1.234 bp; -5.17%), while RMSE changes from 147.933 to 89.604 bp; October–November MAE changes from 28.460 to 27.078 bp (-1.383 bp; -4.86%), while RMSE changes from 100.740 to 100.189 bp.
- **P1 · adaptive beta + aligned P0:** July–November MAE changes from 21.828 to 21.671 bp (-0.157 bp; -0.72%), while RMSE changes from 88.338 to 88.012 bp; October–November MAE changes from 26.171 to 26.000 bp (-0.171 bp; -0.65%), while RMSE changes from 98.574 to 98.132 bp.
- **Integrated · relative-return absolute loss:** July–November MAE changes from 22.227 to 21.975 bp (-0.252 bp; -1.13%), while RMSE changes from 87.593 to 88.512 bp; October–November MAE changes from 26.704 to 26.506 bp (-0.197 bp; -0.74%), while RMSE changes from 99.009 to 98.967 bp.
- **B3 · relative-return absolute loss uncertainty:** the nominal 90% adaptive band covers 86.69% of outcomes with mean width 79.70 bp; the fixed band covers 86.31% with width 70.53 bp. Coverage and width are assessed together; this does not change the point prediction.
- **P1 · adaptive beta + aligned P0 uncertainty:** the nominal 90% adaptive band covers 87.06% of outcomes with mean width 77.25 bp; the fixed band covers 86.91% with width 68.15 bp. Coverage and width are assessed together; this does not change the point prediction.
- **Integrated · relative-return absolute loss uncertainty:** the nominal 90% adaptive band covers 86.93% of outcomes with mean width 77.85 bp; the fixed band covers 86.73% with width 68.52 bp. Coverage and width are assessed together; this does not change the point prediction.

The development decision remains fixed even when another candidate looks better later. The paired intervals above indicate the uncertainty of each measured MAE difference.

## Interpretation and limitations

- Sector, rating and ETF membership references remain retrospective snapshots; classifications are an explicit research availability assumption.

- Walk-forward fits are conditional on a retrospectively selected and lifecycle-cleaned TRACE cohort. Full-period Phase12 activity/coverage gates and final correction/cancellation states are not replayed as known at each forecast time.

- Saved baseline inputs use execution-time TRACE availability; no actual dissemination timestamps were supplied.

- Daily tracking relationships are tested as intraday predictors, not assumed to transfer perfectly.

- Original B3 and its controlled return variants retain raw midpoint ETF returns; P1 uses distribution-adjusted ETF levels. Cross-ex-date intervals therefore differ in market-return construction.

- May–June selects the specification. July–September was previously examined; October–November is separately reported and did not choose candidates.

- New regressions train on earlier saved March-onward matched observations; original baselines have January–February training history. Same-design squared-loss controls isolate the loss changes.

- Regression targets are log returns in bp; the reported price-relative MAE is close to, but not exactly, absolute log error.

- Prediction bands describe future reported transaction prices, not identified latent fair value; sparse groups fall back and coverage is measured empirically.

- Whole-date bootstrap intervals are pointwise and do not correct for multiple candidates or all cross-bond dependencies.

- Within the saved common-model cohort, all candidate forecasts and large errors remain in evaluation. Numerical fallbacks and safety caps are exported; failed development fits cannot win. Source-model eligibility still determines which targets enter that cohort.


The existing three forecasts remain the benchmark. A selected variant is an experimental alternative; a lower subgroup MAE alone does not establish that Tracker filtering improves a model.

## Reproduce

```sh
python3 scripts/corporate_bonds/run_adaptive_valuation.py --end-date 2026-11-30
```

Outputs include every candidate prediction, frozen selection, monthly models and fit audits, paired date-bootstrap comparisons, calibration tables, tracking coefficients and the complete grid.
