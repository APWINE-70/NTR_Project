# Project Knowledge & Agent Guidelines (`NTR_Project` — SmartRetail Thailand)

## Repository & Workspace Overview
- **Local Workspace**: `C:\Users\Surface\Documents\GGEZBRO`
- **Remote Repository**: `https://github.com/APWINE-70/NTR_Project.git` (`APWINE-70/NTR_Project`)
- **Default Branch**: `main` (`init.defaultbranch=main`)
- **Project Domain**: Data Analytics Competition ("SmartRetail Thailand" — customer behavior & omnichannel retail sales analysis across `In-Store` and `Online` channels). See [docs/smartretail_competition_spec.md](docs/smartretail_competition_spec.md).

## Current Directory Structure
- `AGENTS.md`, `README.md`, `.gitignore`, `requirements.txt`
- `data/raw/` — Untouched competition CSVs (`transactions_data.csv`, `customers_data.csv`)
- `data/clean/` — Flagged/cleaned Parquet & CSV outputs, `quality_audit_summary.json`, `audit_log.json`, `eda_summary.json`
- `src/` — Reproducible Python pipeline (`schema.py`, `audit_quality.py`, `clean_pipeline.py`, `eda_analysis.py`, `export_web_data.py`)
- `notebooks/` — Jupyter analysis notebook (`smartretail_analysis.ipynb`)
- `tests/` — `unittest` suite (`python -m unittest discover -s tests -v`)
- `docs/` — Competition spec, 100-pt playbook, Data Dictionary, Quality & Cleaning reports, Executive Insights
- `web/` — Next.js 14 Static Export (`output: "export"`, Tailwind, Recharts) consuming `web/src/data/dashboard_data.json`
  - Build on Windows PowerShell: `cd C:\Users\Surface\Documents\GGEZBRO\web; cmd /c npm run build`
  - Demo Judge Account: `judge@smartretail.co.th` / `SmartRetail2025!`
- `deliverables/` — 12-slide presentation (`presentation_slides.md`, `slides.html`) and 1-page infographic (`infographic_user_manual.html`)
- `scripts/`, `Dockerfile` — Local fallback runners (`run_local.ps1`, `run_local.bat`)

## Data & Analytical Invariants
- **Dual-Reporting Rule**: Never silently delete anomalies. Preserve `transactions_flagged` (all 15 rows) alongside `transactions_clean_core` (13 valid rows: excludes `TXN-1013` `999 (Outlier)` with `Z=+3.470` and `TXN-1007` `NaN`).
- **FK Integrity**: `Customer_ID` links `transactions_data.csv` to `customers_data.csv` (`100%` match >= `99%` target).

## Working Conventions for Agents
- Standalone `AGENTS.md` files do not use YAML frontmatter and are capped at 24 KB.
- On Windows PowerShell, invoke `npm` via `cmd /c npm ...` (since `npm.ps1` may be blocked by execution policy).
- Do not push to `origin` unless explicitly requested by the user.
