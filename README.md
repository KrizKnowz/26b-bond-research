# 26B Bond Research — public results

An interactive, read-only GitHub Pages snapshot of the corporate-bond price-prediction research website.

**Data through 2026-11-30.** The default comparison uses 469,049 identical out-of-sample trades from 2026-03-02 through 2026-11-30. The archive contains 564,992 saved three-model observations and 1,687 bond reference records.

## Features

- Previous-price regression (B3), ETF-adjusted fair value (P1), and ETF-adjusted fair value + regression (P1 → B3).
- Date/time and sector/rating/liquidity/ETF filters; daily errors, individual bond prices and bucket comparisons.
- The latest compatible saved walk-forward regression experiment when available; older experiments are never substituted for a new data snapshot.
- ETF Tracker research and four adaptive experiments: monthly ETF sensitivity, market-aligned smoothing, regression losses, and conditional prediction intervals. Sector × rating × Tracker grids retain sparse cells and support filters.
- Verified research reports, monthly tracking labels, model/interval predictions, fold audits and selection records. Large interval records are partitioned by assessment month.
- Complete filtered CSV exports computed in the browser. CSV.gz files contain complete saved lab predictions.

This deployment does **not** fit new models. Run the original Python application to create new experiments, then export a new snapshot.

## Data and interpretation

Real bond-level prices, model predictions and reference fields were explicitly approved for this public snapshot. This repository does not contain the private research repository's history, raw Bloomberg workbooks, raw TRACE archives, credentials or training panels. Publication does not grant a license to redistribute third-party data. No third-party-data license is conferred by this repository.

Prices are historical transaction-price estimates, not live quotes. Reference classifications are retrospective. The saved baselines assume execution-time availability of earlier TRACE observations. Gaps and errors do not represent trading returns.

The default comparison uses all saved common-model out-of-sample predictions in the core session from `dashboard_fc2e868c9d8092b143f6`. No compatible regression-lab run exists for this snapshot, so an older experiment is not substituted. January–February supply initial training; forecasts begin in March. The broader saved population is available through the data files for reproducibility. The adaptive experiments use May–June for development and July–November for assessment, with October–November reported separately. Research modules clearly state their own sample periods.

## Serve locally

```sh
python3 -m http.server 8080
```

Open http://localhost:8080. Hosting also works under a repository subpath. A modern browser with Web Workers and DecompressionStream is required. There are no external scripts, analytics or backend credentials.

## Publish and refresh

GitHub Settings → Pages → deploy from `main`, `/` (root). `.nojekyll` preserves the static files.

The maintained private project creates this checkout with:

```sh
python3 scripts/corporate_bonds/export_public_dashboard.py --destination /path/to/26b-bond-research --include-real-data
```

Review the exported files, run `npm test`, commit and push. Model metrics are computed from the published rows; `data/manifest.json` records chunk checksums and the pinned experiment. The public export intentionally includes data needed by the website, with source reports kept distinct from its filtered cohort.
