"""4-dimension data quality audit for SmartRetail Thailand raw datasets."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict

import pandas as pd

from src.schema import (
    ALLOWED_DOMAINS,
    CLEAN_DIR,
    CUST_ID_PATTERN,
    RAW_DIR,
    TXN_ID_PATTERN,
    compute_iqr_and_zscore,
    load_raw_tables,
    parse_numeric_with_annotation,
)


def run_quality_audit(raw_dir: Path = RAW_DIR, clean_dir: Path = CLEAN_DIR) -> Dict[str, Any]:
    """Audit Completeness, Validity/Formatting, Referential Integrity, and Statistical Outliers."""
    tx, customers = load_raw_tables(raw_dir)

    parsed_units = tx["Units_Sold"].apply(parse_numeric_with_annotation)
    units_num = pd.Series([p[0] for p in parsed_units], index=tx.index, dtype="float64")
    has_text_annotation = pd.Series([p[1] for p in parsed_units], index=tx.index, dtype="bool")
    price_num = pd.to_numeric(tx["Price_Per_Unit"], errors="coerce")
    total_num = pd.to_numeric(tx["Total_Amount"], errors="coerce")
    age_num = pd.to_numeric(customers["Age"], errors="coerce")

    # 1. Completeness
    tx_missing = {col: int(tx[col].isna().sum()) for col in tx.columns}
    cust_missing = {col: int(customers[col].isna().sum()) for col in customers.columns}

    # 2. Validity & Domain checks
    txn_id_valid = bool(tx["Transaction_ID"].astype(str).str.match(TXN_ID_PATTERN).all())
    cust_id_valid = bool(customers["Customer_ID"].astype(str).str.match(CUST_ID_PATTERN).all())
    txn_pk_unique = int(tx["Transaction_ID"].nunique()) == len(tx)
    cust_pk_unique = int(customers["Customer_ID"].nunique()) == len(customers)

    domain_violations: Dict[str, list] = {}
    for col, allowed in ALLOWED_DOMAINS.items():
        source = tx if col in tx.columns else customers
        bad = sorted(set(source[col].dropna().astype(str)) - allowed)
        if bad:
            domain_violations[col] = bad

    age_valid = bool(((age_num >= 18) & (age_num <= 90)).all())
    price_valid = bool((price_num >= 0).all())
    dirty_format_rows = tx.loc[has_text_annotation, ["Transaction_ID", "Units_Sold"]].head(20).to_dict(
        orient="records"
    )

    # 3. Referential Integrity (FK Match Rate)
    fk_matched = tx["Customer_ID"].isin(customers["Customer_ID"])
    fk_match_rate = float(fk_matched.mean() * 100.0)

    # 4. Statistical Outliers (IQR & Z-Score on non-null Units_Sold)
    stats = compute_iqr_and_zscore(units_num)
    z_scores = stats.pop("z_scores")
    iqr_flagged_mask = units_num > stats["upper_fence"]
    z_flagged_mask = z_scores.abs() > 3.0

    outlier_value_dist = {
        str(int(k)): int(v)
        for k, v in units_num.loc[z_flagged_mask].value_counts().sort_index().items()
    }

    # Total_Amount IQR comparison (to demonstrate why quantity-based detection is superior)
    total_stats = compute_iqr_and_zscore(total_num)
    total_stats.pop("z_scores")
    total_iqr_flagged_count = int((total_num > total_stats["upper_fence"]).sum())

    # Check Total_Amount == Units_Sold * Price_Per_Unit on non-null rows
    expected_total = units_num * price_num
    formula_mismatch_ids = tx.loc[
        units_num.notna() & total_num.notna() & ((total_num - expected_total).abs() > 1e-6),
        "Transaction_ID",
    ].tolist()

    missing_ids = tx.loc[units_num.isna(), "Transaction_ID"].tolist()
    iqr_flagged_ids = tx.loc[iqr_flagged_mask, "Transaction_ID"].tolist()
    z_flagged_ids = tx.loc[z_flagged_mask, "Transaction_ID"].tolist()

    summary: Dict[str, Any] = {
        "row_counts": {
            "transactions_raw": int(len(tx)),
            "customers_raw": int(len(customers)),
        },
        "completeness": {
            "transactions_missing_by_col": tx_missing,
            "customers_missing_by_col": cust_missing,
            "missing_units_count": len(missing_ids),
            "missing_units_pct": round(len(missing_ids) / len(tx) * 100.0, 2),
            "missing_transaction_ids_sample": missing_ids[:20],
        },
        "validity": {
            "transaction_id_format_valid": txn_id_valid,
            "customer_id_format_valid": cust_id_valid,
            "transaction_pk_unique": txn_pk_unique,
            "customer_pk_unique": cust_pk_unique,
            "age_range_18_90_valid": age_valid,
            "price_non_negative_valid": price_valid,
            "domain_violations": domain_violations,
            "dirty_formatting_count": int(has_text_annotation.sum()),
            "dirty_formatting_sample": dirty_format_rows,
            "total_formula_mismatches": len(formula_mismatch_ids),
        },
        "referential_integrity": {
            "fk_column": "Customer_ID",
            "matched_rows": int(fk_matched.sum()),
            "total_rows": int(len(tx)),
            "fk_match_rate_pct": round(fk_match_rate, 2),
            "meets_99pct_threshold": fk_match_rate >= 99.0,
        },
        "outliers_units_sold": {
            **stats,
            "iqr_flagged_count": len(iqr_flagged_ids),
            "z_score_gt_3_count": len(z_flagged_ids),
            "iqr_and_z_match_exact": iqr_flagged_ids == z_flagged_ids,
            "outlier_value_distribution": outlier_value_dist,
            "outlier_transaction_ids_sample": z_flagged_ids[:20],
        },
        "outliers_total_amount_naive": {
            **total_stats,
            "iqr_flagged_count": total_iqr_flagged_count,
            "note": "Naive Total_Amount IQR flags high-price Household orders (890 THB/unit) even at normal quantities (8-24 units).",
        },
    }

    clean_dir.mkdir(parents=True, exist_ok=True)
    out_path = clean_dir / "quality_audit_summary.json"
    out_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    return summary


if __name__ == "__main__":
    result = run_quality_audit()
    print(json.dumps(result, indent=2, ensure_ascii=False))
