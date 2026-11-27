"""End-to-end unit tests verifying SmartRetail Thailand 50k pipeline, invariants, and web bundle."""

from __future__ import annotations

import json
import unittest
from pathlib import Path

import pandas as pd

from src.audit_quality import run_quality_audit
from src.clean_pipeline import run_cleaning_pipeline
from src.eda_analysis import run_eda
from src.export_web_data import export_web_bundle
from src.schema import CLEAN_DIR, RAW_DIR, WEB_DATA_PATH


class TestSmartRetailPipeline(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.audit = run_quality_audit(RAW_DIR, CLEAN_DIR)
        cls.clean_log = run_cleaning_pipeline(RAW_DIR, CLEAN_DIR)
        cls.eda = run_eda(CLEAN_DIR)
        cls.bundle = export_web_bundle(CLEAN_DIR, WEB_DATA_PATH)

    def test_referential_integrity_100_percent(self) -> None:
        ri = self.audit["referential_integrity"]
        self.assertEqual(ri["matched_rows"], 50000)
        self.assertEqual(ri["total_rows"], 50000)
        self.assertEqual(ri["fk_match_rate_pct"], 100.0)
        self.assertTrue(ri["meets_99pct_threshold"])

    def test_anomaly_counts_and_iqr_zscore_agreement(self) -> None:
        self.assertEqual(self.clean_log["raw_transaction_rows"], 50000)
        self.assertEqual(self.clean_log["clean_core_rows"], 49200)
        self.assertEqual(self.clean_log["excluded_missing_count"], 750)
        self.assertEqual(self.clean_log["excluded_extreme_outlier_count"], 50)
        self.assertTrue(self.audit["outliers_units_sold"]["iqr_and_z_match_exact"])

    def test_clean_core_arithmetic_invariant(self) -> None:
        df = pd.read_parquet(CLEAN_DIR / "sales_joined_clean.parquet")
        self.assertEqual(len(df), 49200)
        self.assertTrue((df["Total_Amount"] == df["Units_Sold"] * df["Price_Per_Unit"]).all())
        self.assertTrue((df["Units_Sold"] > 0).all())
        self.assertFalse(df["Total_Amount"].isna().any())

    def test_cube_matches_clean_core_totals(self) -> None:
        cube_rev = sum(r["rev"] for r in self.bundle["cube_clean"])
        cube_txns = sum(r["txns"] for r in self.bundle["cube_clean"])
        self.assertEqual(cube_txns, 49200)
        self.assertAlmostEqual(cube_rev, self.clean_log["clean_core_revenue_thb"], places=2)

    def test_web_bundle_lightweight_and_valid(self) -> None:
        self.assertTrue(Path(WEB_DATA_PATH).exists())
        size_kb = Path(WEB_DATA_PATH).stat().st_size / 1024.0
        self.assertLess(size_kb, 1024.0)
        data = json.loads(Path(WEB_DATA_PATH).read_text(encoding="utf-8"))
        self.assertEqual(data["meta"]["raw_rows"], 50000)
        self.assertEqual(data["meta"]["clean_core_rows"], 49200)
        self.assertEqual(len(data["anomaly_outliers"]), 50)


if __name__ == "__main__":
    unittest.main()
