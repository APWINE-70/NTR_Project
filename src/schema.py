"""Shared schemas, paths, domain constraints, and raw CSV loaders for SmartRetail Thailand."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Tuple

import numpy as np
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = PROJECT_ROOT / "data" / "raw"
CLEAN_DIR = PROJECT_ROOT / "data" / "clean"
DOCS_DIR = PROJECT_ROOT / "docs"
WEB_DATA_PATH = PROJECT_ROOT / "web" / "src" / "data" / "dashboard_data.json"

ALLOWED_DOMAINS = {
    "Category": {"Dry Food", "Beverages", "Personal Care", "Household", "Snacks"},
    "Channel": {"In-Store", "Online"},
    "Payment_Method": {"Cash", "Credit Card", "PromptPay"},
    "Region": {"Central", "North", "South", "Northeast", "West"},
    "Gender": {"Male", "Female"},
    "Membership_Tier": {"Basic", "Silver", "Gold", "Platinum"},
}

TXN_ID_PATTERN = re.compile(r"^TXN-\d{4,5}$")
CUST_ID_PATTERN = re.compile(r"^CUST-\d{3,4}$")
NUMERIC_PREFIX_PATTERN = re.compile(r"^\s*([+-]?\d+(?:\.\d+)?)")


def load_raw_tables(raw_dir: Path = RAW_DIR) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """Load untouched raw transactions and customers CSVs preserving raw strings."""
    tx = pd.read_csv(
        raw_dir / "transactions_data.csv",
        dtype={"Transaction_ID": "string", "Customer_ID": "string", "Units_Sold": "string"},
        keep_default_na=True,
    )
    customers = pd.read_csv(
        raw_dir / "customers_data.csv",
        dtype={"Customer_ID": "string"},
        keep_default_na=True,
    )
    return tx, customers


def parse_numeric_with_annotation(value: object) -> Tuple[float, bool]:
    """Extract leading number from potentially annotated string like '999 (Outlier)'.

    Returns (parsed_float_or_nan, has_annotation_text).
    """
    if pd.isna(value):
        return float("nan"), False
    text = str(value).strip()
    if text == "" or text.lower() in {"nan", "null", "none"}:
        return float("nan"), False
    try:
        return float(text), False
    except ValueError:
        match = NUMERIC_PREFIX_PATTERN.match(text)
        if match:
            return float(match.group(1)), True
        return float("nan"), True


def compute_iqr_and_zscore(series: pd.Series) -> dict:
    """Compute Q1, Q3, IQR, Tukey fences, mean, std, and per-row Z-scores on non-null values."""
    valid = series.dropna().astype(float)
    q1 = float(valid.quantile(0.25))
    q3 = float(valid.quantile(0.75))
    iqr = q3 - q1
    lower_fence = q1 - 1.5 * iqr
    upper_fence = q3 + 1.5 * iqr
    mean = float(valid.mean())
    std = float(valid.std(ddof=1))
    z_scores = (series.astype(float) - mean) / std if std > 0 else pd.Series(0.0, index=series.index)
    return {
        "count_non_null": int(len(valid)),
        "q1": round(q1, 4),
        "q3": round(q3, 4),
        "iqr": round(iqr, 4),
        "lower_fence": round(lower_fence, 4),
        "upper_fence": round(upper_fence, 4),
        "mean": round(mean, 4),
        "std": round(std, 4),
        "z_scores": z_scores,
    }
