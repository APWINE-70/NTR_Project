"""Deterministic cleaning, flagging, and Dual-Reporting mart builder for SmartRetail Thailand."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict

import numpy as np
import pandas as pd

from src.schema import (
    CLEAN_DIR,
    RAW_DIR,
    compute_iqr_and_zscore,
    load_raw_tables,
    parse_numeric_with_annotation,
)


def _assign_age_group(age: int) -> str:
    """Bucket customer age into demographic cohorts."""
    if age < 30:
        return "18-29 (Young Adult)"
    if age < 40:
        return "30-39 (Early Career)"
    if age < 50:
        return "40-49 (Mid Career)"
    return "50+ (Senior)"


def _classify_row(is_missing: bool, is_extreme_outlier: bool, is_iqr_flagged: bool) -> str:
    """Assign deterministic audit status label for Dual-Reporting."""
    if is_missing:
        return "EXCLUDED_MISSING"
    if is_extreme_outlier:
        return "EXCLUDED_EXTREME_OUTLIER"
    if is_iqr_flagged:
        return "VALID_BULK"
    return "VALID_STANDARD"


def run_cleaning_pipeline(raw_dir: Path = RAW_DIR, clean_dir: Path = CLEAN_DIR) -> Dict[str, Any]:
    """Clean transactions & customers, export CSV/Parquet tables, and emit audit_log.json."""
    tx_raw, cust_raw = load_raw_tables(raw_dir)

    # 1. Clean customers table
    customers = cust_raw.copy()
    customers["Gender"] = customers["Gender"].astype("string").str.strip()
    customers["Membership_Tier"] = customers["Membership_Tier"].astype("string").str.strip()
    customers["Age"] = pd.to_numeric(customers["Age"], errors="raise").astype(int)
    customers["Age_Group"] = customers["Age"].apply(_assign_age_group)
    customers["Signup_Date"] = pd.to_datetime(customers["Signup_Date"], format="%Y-%m-%d")

    # 2. Parse & flag transactions table (preserve raw values for Dual-Reporting)
    tx = tx_raw.copy()
    parsed = tx["Units_Sold"].apply(parse_numeric_with_annotation)
    tx["units_raw"] = tx["Units_Sold"].astype("string")
    tx["units_sold_clean"] = pd.Series([p[0] for p in parsed], index=tx.index, dtype="float64")
    tx["is_formatting_dirty"] = pd.Series([p[1] for p in parsed], index=tx.index, dtype="bool")
    tx["is_missing_units"] = tx["units_sold_clean"].isna()

    tx["Transaction_Date"] = pd.to_datetime(tx["Transaction_Date"], format="%Y-%m-%d")
    tx["Year_Month"] = tx["Transaction_Date"].dt.strftime("%Y-%m")
    tx["Price_Per_Unit"] = pd.to_numeric(tx["Price_Per_Unit"], errors="raise").astype(float)
    tx["total_amount_raw"] = pd.to_numeric(tx["Total_Amount"], errors="coerce").astype(float)
    tx["total_amount_clean"] = np.where(
        tx["is_missing_units"],
        np.nan,
        tx["units_sold_clean"] * tx["Price_Per_Unit"],
    )

    stats = compute_iqr_and_zscore(tx["units_sold_clean"])
    z_scores = stats["z_scores"]
    tx["z_score_units"] = z_scores.round(3)
    tx["is_iqr_flagged"] = tx["units_sold_clean"] > stats["upper_fence"]
    tx["is_outlier_units"] = tx["z_score_units"].abs() > 3.0
    tx["clean_status"] = [
        _classify_row(bool(m), bool(o), bool(iqr))
        for m, o, iqr in zip(tx["is_missing_units"], tx["is_outlier_units"], tx["is_iqr_flagged"])
    ]
    tx["in_clean_core"] = ~tx["is_missing_units"] & ~tx["is_outlier_units"]

    # 3. Create Cleaned Core with strict integer Units_Sold
    tx_core = tx.loc[tx["in_clean_core"]].copy()
    tx_core["Units_Sold"] = tx_core["units_sold_clean"].astype(int)
    tx_core["Total_Amount"] = tx_core["total_amount_clean"].astype(float)

    # 4. Join with customers (100% FK match)
    joined_flagged = tx.merge(customers, on="Customer_ID", how="left")
    joined_flagged["Tenure_Days"] = (
        joined_flagged["Transaction_Date"] - joined_flagged["Signup_Date"]
    ).dt.days

    joined_clean = joined_flagged.loc[joined_flagged["in_clean_core"]].copy()
    joined_clean["Units_Sold"] = joined_clean["units_sold_clean"].astype(int)
    joined_clean["Total_Amount"] = joined_clean["total_amount_clean"].astype(float)

    # 5. Export Parquet & CSV artifacts
    clean_dir.mkdir(parents=True, exist_ok=True)
    outputs = {
        "transactions_flagged": tx,
        "transactions_clean_core": tx_core,
        "customers_clean": customers,
        "sales_joined_flagged": joined_flagged,
        "sales_joined_clean": joined_clean,
    }
    for name, frame in outputs.items():
        frame.to_csv(clean_dir / f"{name}.csv", index=False, encoding="utf-8-sig")
        frame.to_parquet(clean_dir / f"{name}.parquet", index=False)

    raw_rev = float(tx["total_amount_clean"].dropna().sum())
    clean_rev = float(tx_core["Total_Amount"].sum())
    outlier_rev = raw_rev - clean_rev

    audit_log = {
        "raw_transaction_rows": int(len(tx)),
        "clean_core_rows": int(len(tx_core)),
        "excluded_missing_count": int(tx["is_missing_units"].sum()),
        "excluded_missing_sample": tx.loc[tx["is_missing_units"], "Transaction_ID"].head(20).tolist(),
        "excluded_extreme_outlier_count": int(tx["is_outlier_units"].sum()),
        "excluded_extreme_outlier_sample": tx.loc[tx["is_outlier_units"], "Transaction_ID"].head(20).tolist(),
        "retained_bulk_iqr_count": int((tx["clean_status"] == "VALID_BULK").sum()),
        "iqr_stats_raw_non_null": {k: v for k, v in stats.items() if k != "z_scores"},
        "fk_unmatched_rows": int(joined_flagged["Gender"].isna().sum()),
        "raw_non_null_revenue_thb": round(raw_rev, 2),
        "clean_core_revenue_thb": round(clean_rev, 2),
        "outlier_distortion_revenue_thb": round(outlier_rev, 2),
        "outlier_distortion_pct_of_raw": round(outlier_rev / raw_rev * 100.0, 2) if raw_rev > 0 else 0.0,
    }
    (clean_dir / "audit_log.json").write_text(
        json.dumps(audit_log, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    return audit_log


if __name__ == "__main__":
    summary = run_cleaning_pipeline()
    print(json.dumps(summary, indent=2, ensure_ascii=False))
