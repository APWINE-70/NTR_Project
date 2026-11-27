"""Pre-aggregate 50k analytics cube & audit samples into web/src/data/dashboard_data.json."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict

import pandas as pd

from src.schema import CLEAN_DIR, PROJECT_ROOT, WEB_DATA_PATH


def _build_cube(df: pd.DataFrame) -> list[dict]:
    """Build compact 5-dimension OLAP cube for instant (<5ms) client-side filtering."""
    cols = ["Year_Month", "Channel", "Category", "Region", "Payment_Method"]
    grouped = (
        df.groupby(cols, dropna=False)
        .agg(
            txns=("Transaction_ID", "count"),
            units=("Units_Sold", "sum"),
            rev=("Total_Amount", "sum"),
        )
        .reset_index()
    )
    return [
        {
            "m": str(r["Year_Month"]),
            "ch": str(r["Channel"]),
            "cat": str(r["Category"]),
            "reg": str(r["Region"]),
            "pay": str(r["Payment_Method"]),
            "txns": int(r["txns"]),
            "units": int(r["units"]),
            "rev": round(float(r["rev"]), 2),
        }
        for _, r in grouped.iterrows()
    ]


def _serialize_rows(df: pd.DataFrame) -> list[dict]:
    """Serialize transaction sample rows for the audit/explorer UI."""
    rows = []
    for _, r in df.iterrows():
        rows.append(
            {
                "Transaction_ID": str(r["Transaction_ID"]),
                "Customer_ID": str(r["Customer_ID"]),
                "Transaction_Date": r["Transaction_Date"].strftime("%Y-%m-%d"),
                "Year_Month": str(r["Year_Month"]),
                "Category": str(r["Category"]),
                "Channel": str(r["Channel"]),
                "Units_Sold": None if pd.isna(r["units_sold_clean"]) else int(r["units_sold_clean"]),
                "Price_Per_Unit": float(r["Price_Per_Unit"]),
                "Total_Amount": None if pd.isna(r["total_amount_clean"]) else float(r["total_amount_clean"]),
                "Payment_Method": str(r["Payment_Method"]),
                "Region": str(r["Region"]),
                "Membership_Tier": str(r["Membership_Tier"]),
                "Gender": str(r["Gender"]),
                "Age": int(r["Age"]),
                "z_score_units": None if pd.isna(r["z_score_units"]) else float(r["z_score_units"]),
                "clean_status": str(r["clean_status"]),
                "in_clean_core": bool(r["in_clean_core"]),
            }
        )
    return rows


def export_web_bundle(clean_dir: Path = CLEAN_DIR, out_path: Path = WEB_DATA_PATH) -> Dict[str, Any]:
    """Build lightweight (<450 KB) dashboard JSON + publish full cleaned CSVs in web/public/downloads/."""
    quality_audit = json.loads((clean_dir / "quality_audit_summary.json").read_text(encoding="utf-8"))
    audit_log = json.loads((clean_dir / "audit_log.json").read_text(encoding="utf-8"))
    eda_summary = json.loads((clean_dir / "eda_summary.json").read_text(encoding="utf-8"))

    flagged = pd.read_parquet(clean_dir / "sales_joined_flagged.parquet")
    clean = pd.read_parquet(clean_dir / "sales_joined_clean.parquet")
    outliers_only = flagged.loc[flagged["is_outlier_units"]].copy()
    outliers_only["Units_Sold"] = outliers_only["units_sold_clean"].astype(int)
    outliers_only["Total_Amount"] = outliers_only["total_amount_clean"].astype(float)

    outliers_df = outliers_only.sort_values("total_amount_clean", ascending=False)
    missing_sample_df = flagged.loc[flagged["is_missing_units"]].head(25)
    clean_sample_df = clean.sort_values("Transaction_Date", ascending=False).head(100)

    top_customers_df = (
        clean.groupby(["Customer_ID", "Gender", "Age", "Membership_Tier", "Age_Group"])
        .agg(
            orders=("Transaction_ID", "count"),
            units_bought=("Units_Sold", "sum"),
            total_spent=("Total_Amount", "sum"),
        )
        .reset_index()
        .sort_values("total_spent", ascending=False)
        .head(30)
    )

    bundle: Dict[str, Any] = {
        "meta": {
            "project": "SmartRetail Thailand (NTR_Project)",
            "competition": "ชุดโจทย์จำลองการแข่งขันทักษะการวิเคราะห์ข้อมูล (ปวช.) ระดับจังหวัด 2568-2572",
            "fk_match_rate_pct": quality_audit["referential_integrity"]["fk_match_rate_pct"],
            "raw_rows": int(len(flagged)),
            "clean_core_rows": int(len(clean)),
            "missing_rows": audit_log["excluded_missing_count"],
            "outlier_rows": audit_log["excluded_extreme_outlier_count"],
            "customers_count": int(flagged["Customer_ID"].nunique()),
        },
        "quality_audit": quality_audit,
        "audit_log": audit_log,
        "eda": eda_summary,
        "cube_clean": _build_cube(clean),
        "cube_outlier_delta": _build_cube(outliers_only),
        "anomaly_outliers": _serialize_rows(outliers_df),
        "anomaly_missing_sample": _serialize_rows(missing_sample_df),
        "clean_transactions_sample": _serialize_rows(clean_sample_df),
        "top_customers": [
            {
                "Customer_ID": str(r["Customer_ID"]),
                "Gender": str(r["Gender"]),
                "Age": int(r["Age"]),
                "Age_Group": str(r["Age_Group"]),
                "Membership_Tier": str(r["Membership_Tier"]),
                "orders": int(r["orders"]),
                "units_bought": int(r["units_bought"]),
                "total_spent": round(float(r["total_spent"]), 2),
            }
            for _, r in top_customers_df.iterrows()
        ],
    }

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(bundle, ensure_ascii=False), encoding="utf-8")

    downloads_dir = PROJECT_ROOT / "web" / "public" / "downloads"
    downloads_dir.mkdir(parents=True, exist_ok=True)
    clean.to_csv(downloads_dir / "sales_joined_clean.csv", index=False, encoding="utf-8-sig")
    (downloads_dir / "audit_log.json").write_text(
        json.dumps(audit_log, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    return bundle


if __name__ == "__main__":
    exported = export_web_bundle()
    size_kb = WEB_DATA_PATH.stat().st_size / 1024.0
    print(
        f"Exported dashboard_data.json ({size_kb:.1f} KB, cube_clean={len(exported['cube_clean'])}, "
        f"cube_outlier_delta={len(exported['cube_outlier_delta'])})"
    )
