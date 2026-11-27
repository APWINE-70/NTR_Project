"""Statistical EDA, Dual-Reporting comparison, correlation, cross-tabs, and insight calculator."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List

import numpy as np
import pandas as pd

from src.schema import CLEAN_DIR


def _describe_series(series: pd.Series) -> Dict[str, float]:
    """Return full descriptive statistics (Mean, Median, Std, Q1, Q3, IQR, Min, Max)."""
    s = series.dropna().astype(float)
    q1 = float(s.quantile(0.25))
    q3 = float(s.quantile(0.75))
    return {
        "count": int(len(s)),
        "sum": round(float(s.sum()), 2),
        "mean": round(float(s.mean()), 2),
        "median": round(float(s.median()), 2),
        "std": round(float(s.std(ddof=1)), 2) if len(s) > 1 else 0.0,
        "q1": round(q1, 2),
        "q3": round(q3, 2),
        "iqr": round(q3 - q1, 2),
        "min": round(float(s.min()), 2),
        "max": round(float(s.max()), 2),
    }


def _aggregate_dimension(df: pd.DataFrame, dim: str) -> List[Dict[str, Any]]:
    """Aggregate transactions, units, revenue share, and AOV by a dimension."""
    total_rev = float(df["Total_Amount"].sum())
    grouped = (
        df.groupby(dim, dropna=False)
        .agg(
            transactions=("Transaction_ID", "count"),
            units_sold=("Units_Sold", "sum"),
            total_revenue=("Total_Amount", "sum"),
            avg_order_value=("Total_Amount", "mean"),
            median_order_value=("Total_Amount", "median"),
        )
        .reset_index()
        .sort_values("total_revenue", ascending=False)
    )
    rows: List[Dict[str, Any]] = []
    for _, r in grouped.iterrows():
        rev = float(r["total_revenue"])
        rows.append(
            {
                dim: str(r[dim]),
                "transactions": int(r["transactions"]),
                "units_sold": int(r["units_sold"]),
                "total_revenue": round(rev, 2),
                "revenue_share_pct": round((rev / total_rev * 100.0) if total_rev > 0 else 0.0, 2),
                "avg_order_value": round(float(r["avg_order_value"]), 2),
                "median_order_value": round(float(r["median_order_value"]), 2),
            }
        )
    return rows


def _aggregate_crosstab(df: pd.DataFrame, dim1: str, dim2: str) -> List[Dict[str, Any]]:
    """Aggregate two-dimensional cross-tabulation (e.g., Channel x Payment_Method)."""
    total_rev = float(df["Total_Amount"].sum())
    grouped = (
        df.groupby([dim1, dim2], dropna=False)
        .agg(
            transactions=("Transaction_ID", "count"),
            units_sold=("Units_Sold", "sum"),
            total_revenue=("Total_Amount", "sum"),
            avg_order_value=("Total_Amount", "mean"),
        )
        .reset_index()
        .sort_values("total_revenue", ascending=False)
    )
    return [
        {
            dim1: str(r[dim1]),
            dim2: str(r[dim2]),
            "transactions": int(r["transactions"]),
            "units_sold": int(r["units_sold"]),
            "total_revenue": round(float(r["total_revenue"]), 2),
            "revenue_share_pct": round(float(r["total_revenue"]) / total_rev * 100.0, 2) if total_rev > 0 else 0.0,
            "avg_order_value": round(float(r["avg_order_value"]), 2),
        }
        for _, r in grouped.iterrows()
    ]


def run_eda(clean_dir: Path = CLEAN_DIR) -> Dict[str, Any]:
    """Generate complete EDA metrics, cross-tabs, customer RFM summary, and sensitivity checks."""
    flagged = pd.read_parquet(clean_dir / "sales_joined_flagged.parquet")
    clean = pd.read_parquet(clean_dir / "sales_joined_clean.parquet")
    customers = pd.read_parquet(clean_dir / "customers_clean.parquet")

    raw_non_null = flagged.dropna(subset=["units_sold_clean"]).copy()
    raw_non_null["Units_Sold"] = raw_non_null["units_sold_clean"]
    raw_non_null["Total_Amount"] = raw_non_null["total_amount_clean"]

    # Sensitivity check: impute 750 missing rows using Category median Units_Sold
    cat_medians = clean.groupby("Category")["Units_Sold"].median().to_dict()
    missing_rows = flagged.loc[flagged["is_missing_units"]].copy()
    missing_rows["imputed_units"] = missing_rows["Category"].map(cat_medians)
    missing_rows["imputed_total"] = missing_rows["imputed_units"] * missing_rows["Price_Per_Unit"]
    imputed_added_rev = float(missing_rows["imputed_total"].sum())
    clean_rev = float(clean["Total_Amount"].sum())

    # Correlations on Cleaned Core
    corr_cols = ["Units_Sold", "Price_Per_Unit", "Total_Amount", "Age", "Tenure_Days"]
    corr_df = clean[corr_cols].corr(method="pearson").round(3)
    correlations = {
        row: {col: float(corr_df.loc[row, col]) for col in corr_cols} for row in corr_cols
    }

    # Monthly time series (overall and by channel)
    monthly = sorted(_aggregate_dimension(clean, "Year_Month"), key=lambda x: x["Year_Month"])
    monthly_channel = sorted(
        _aggregate_crosstab(clean, "Year_Month", "Channel"),
        key=lambda x: (x["Year_Month"], x["Channel"]),
    )

    # Customer-level aggregation across all 1,000 customers
    cust_agg = (
        clean.groupby("Customer_ID")
        .agg(
            orders=("Transaction_ID", "count"),
            units_bought=("Units_Sold", "sum"),
            total_spent=("Total_Amount", "sum"),
            avg_order_value=("Total_Amount", "mean"),
        )
        .reset_index()
    )
    cust_full = customers.merge(cust_agg, on="Customer_ID", how="left").fillna(
        {"orders": 0, "units_bought": 0, "total_spent": 0.0, "avg_order_value": 0.0}
    )
    tier_customer_stats = (
        cust_full.groupby("Membership_Tier")
        .agg(
            customer_count=("Customer_ID", "count"),
            avg_orders_per_customer=("orders", "mean"),
            avg_clv_thb=("total_spent", "mean"),
            total_revenue=("total_spent", "sum"),
        )
        .reset_index()
        .sort_values("avg_clv_thb", ascending=False)
    )

    eda_summary: Dict[str, Any] = {
        "dual_reporting": {
            "raw_non_null": {
                "Total_Amount": _describe_series(raw_non_null["Total_Amount"]),
                "Units_Sold": _describe_series(raw_non_null["Units_Sold"]),
                "Price_Per_Unit": _describe_series(raw_non_null["Price_Per_Unit"]),
            },
            "clean_core": {
                "Total_Amount": _describe_series(clean["Total_Amount"]),
                "Units_Sold": _describe_series(clean["Units_Sold"]),
                "Price_Per_Unit": _describe_series(clean["Price_Per_Unit"]),
                "Age": _describe_series(clean["Age"]),
            },
            "missing_imputation_sensitivity": {
                "missing_rows_count": int(len(missing_rows)),
                "method": "Category median Units_Sold * Price_Per_Unit",
                "imputed_added_revenue_thb": round(imputed_added_rev, 2),
                "total_revenue_if_imputed_thb": round(clean_rev + imputed_added_rev, 2),
                "revenue_diff_pct": round(imputed_added_rev / clean_rev * 100.0, 2) if clean_rev > 0 else 0.0,
            },
        },
        "breakdowns_clean_core": {
            "Channel": _aggregate_dimension(clean, "Channel"),
            "Category": _aggregate_dimension(clean, "Category"),
            "Region": _aggregate_dimension(clean, "Region"),
            "Payment_Method": _aggregate_dimension(clean, "Payment_Method"),
            "Membership_Tier": _aggregate_dimension(clean, "Membership_Tier"),
            "Gender": _aggregate_dimension(clean, "Gender"),
            "Age_Group": _aggregate_dimension(clean, "Age_Group"),
        },
        "breakdowns_raw_inclusive": {
            "Channel": _aggregate_dimension(raw_non_null, "Channel"),
            "Category": _aggregate_dimension(raw_non_null, "Category"),
            "Region": _aggregate_dimension(raw_non_null, "Region"),
        },
        "crosstabs_clean_core": {
            "Channel_x_Payment": _aggregate_crosstab(clean, "Channel", "Payment_Method"),
            "Membership_x_Channel": _aggregate_crosstab(clean, "Membership_Tier", "Channel"),
            "Category_x_Channel": _aggregate_crosstab(clean, "Category", "Channel"),
            "Region_x_Channel": _aggregate_crosstab(clean, "Region", "Channel"),
        },
        "customer_tier_clv": [
            {
                "Membership_Tier": str(r["Membership_Tier"]),
                "customer_count": int(r["customer_count"]),
                "avg_orders_per_customer": round(float(r["avg_orders_per_customer"]), 2),
                "avg_clv_thb": round(float(r["avg_clv_thb"]), 2),
                "total_revenue": round(float(r["total_revenue"]), 2),
            }
            for _, r in tier_customer_stats.iterrows()
        ],
        "time_series_clean": {
            "monthly": monthly,
            "monthly_by_channel": monthly_channel,
        },
        "units_distribution_clean_core": [
            {"units": int(u), "orders": int(cnt)}
            for u, cnt in clean["Units_Sold"].value_counts().sort_index().items()
        ],
        "correlations_clean_core": correlations,
    }

    (clean_dir / "eda_summary.json").write_text(
        json.dumps(eda_summary, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    return eda_summary


if __name__ == "__main__":
    summary = run_eda()
    print(json.dumps(summary["dual_reporting"], indent=2, ensure_ascii=False))
