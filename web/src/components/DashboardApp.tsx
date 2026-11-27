"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
} from "recharts";
import {
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  Filter,
  Layers,
  LogOut,
  RotateCcw,
  Search,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import rawBundle from "@/data/dashboard_data.json";
import { ChartWrapper } from "./ChartWrapper";
import { InsightFooter } from "./InsightFooter";

interface CubeRow {
  m: string;
  ch: string;
  cat: string;
  reg: string;
  pay: string;
  txns: number;
  units: number;
  rev: number;
}

interface TransactionSampleRow {
  Transaction_ID: string;
  Customer_ID: string;
  Transaction_Date: string;
  Year_Month: string;
  Category: string;
  Channel: string;
  Units_Sold: number | null;
  Price_Per_Unit: number;
  Total_Amount: number | null;
  Payment_Method: string;
  Region: string;
  Membership_Tier: string;
  Gender: string;
  Age: number;
  z_score_units: number | null;
  clean_status: string;
  in_clean_core: boolean;
}

interface DashboardAppProps {
  onLogout: () => void;
}

type TabKey = "overview" | "segments" | "quality" | "explorer";

const data = rawBundle as unknown as {
  meta: {
    project: string;
    competition: string;
    fk_match_rate_pct: number;
    raw_rows: number;
    clean_core_rows: number;
    missing_rows: number;
    outlier_rows: number;
    customers_count: number;
  };
  quality_audit: {
    outliers_units_sold: {
      q1: number;
      q3: number;
      iqr: number;
      upper_fence: number;
      iqr_flagged_count: number;
      z_score_gt_3_count: number;
      outlier_value_distribution: Record<string, number>;
    };
    outliers_total_amount_naive: {
      upper_fence: number;
      iqr_flagged_count: number;
      note: string;
    };
  };
  audit_log: {
    raw_non_null_revenue_thb: number;
    clean_core_revenue_thb: number;
    outlier_distortion_revenue_thb: number;
    outlier_distortion_pct_of_raw: number;
  };
  eda: {
    dual_reporting: {
      raw_non_null: Record<string, Record<string, number>>;
      clean_core: Record<string, Record<string, number>>;
      missing_imputation_sensitivity: {
        missing_rows_count: number;
        imputed_added_revenue_thb: number;
        total_revenue_if_imputed_thb: number;
        revenue_diff_pct: number;
      };
    };
    breakdowns_clean_core: {
      Membership_Tier: Array<{
        Membership_Tier: string;
        transactions: number;
        total_revenue: number;
        revenue_share_pct: number;
        avg_order_value: number;
      }>;
      Age_Group: Array<{
        Age_Group: string;
        transactions: number;
        total_revenue: number;
        revenue_share_pct: number;
        avg_order_value: number;
      }>;
      Gender: Array<{
        Gender: string;
        transactions: number;
        total_revenue: number;
        revenue_share_pct: number;
        avg_order_value: number;
      }>;
    };
    customer_tier_clv: Array<{
      Membership_Tier: string;
      customer_count: number;
      avg_orders_per_customer: number;
      avg_clv_thb: number;
      total_revenue: number;
    }>;
    units_distribution_clean_core: Array<{ units: number; orders: number }>;
    correlations_clean_core: Record<string, Record<string, number>>;
  };
  cube_clean: CubeRow[];
  cube_outlier_delta: CubeRow[];
  anomaly_outliers: TransactionSampleRow[];
  anomaly_missing_sample: TransactionSampleRow[];
  clean_transactions_sample: TransactionSampleRow[];
};

const COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899"];

const formatTHB = (val: number) =>
  `฿${val.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const formatMillions = (val: number) => `${(val / 1_000_000).toFixed(2)}M`;

const getHeatmapCellClass = (val: number, isDiagonal: boolean) => {
  if (isDiagonal) return "bg-slate-800 text-white font-bold";
  if (val >= 0.7) return "bg-indigo-600 text-white font-bold";
  if (val >= 0.3) return "bg-indigo-200 text-indigo-950 font-bold";
  if (val > 0.05) return "bg-indigo-50 text-indigo-900";
  if (val <= -0.05) return "bg-rose-50 text-rose-900";
  return "bg-white text-slate-700";
};

const DATA_DICTIONARY_ROWS = [
  { field: "Transaction_ID", type: "String (PK)", constraint: "TXN-XXXX / XXXXX (Unique)" },
  { field: "Customer_ID", type: "String (FK)", constraint: "CUST-XXX (100% Match)" },
  { field: "Transaction_Date", type: "Date", constraint: "YYYY-MM-DD (2025-01..12)" },
  { field: "Category", type: "String", constraint: "5 หมวด (Household..Snacks)" },
  { field: "Channel", type: "String", constraint: "Online, In-Store" },
  { field: "Units_Sold", type: "Integer", constraint: "1–24 ปกติ (750 NaN, 50 Outliers)" },
  { field: "Price_Per_Unit", type: "Float (THB)", constraint: "35, 45, 120, 250, 890" },
  { field: "Total_Amount", type: "Float (THB)", constraint: "Units_Sold × Price_Per_Unit" },
  { field: "Payment_Method", type: "String", constraint: "Credit Card, PromptPay, Cash" },
  { field: "Region", type: "String", constraint: "Central, North, Northeast, South, West" },
  { field: "Gender / Age", type: "String / Int", constraint: "Male/Female, 18–65 ปี" },
  { field: "Membership_Tier / Signup_Date", type: "String / Date", constraint: "Basic..Platinum, 2023–2024" },
];

export function DashboardApp({ onLogout }: DashboardAppProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [datasetMode, setDatasetMode] = useState<"clean" | "raw">("clean");
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [channelFilter, setChannelFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [regionFilter, setRegionFilter] = useState<string>("All");
  const [paymentFilter, setPaymentFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const activeCube = useMemo(() => {
    const base =
      datasetMode === "clean"
        ? data.cube_clean
        : [...data.cube_clean, ...data.cube_outlier_delta];
    return base.filter(
      (r) =>
        (channelFilter === "All" || r.ch === channelFilter) &&
        (categoryFilter === "All" || r.cat === categoryFilter) &&
        (regionFilter === "All" || r.reg === regionFilter) &&
        (paymentFilter === "All" || r.pay === paymentFilter)
    );
  }, [datasetMode, channelFilter, categoryFilter, regionFilter, paymentFilter]);

  const kpis = useMemo(() => {
    let rev = 0;
    let txns = 0;
    let units = 0;
    for (const r of activeCube) {
      rev += r.rev;
      txns += r.txns;
      units += r.units;
    }
    const aov = txns > 0 ? rev / txns : 0;
    return { rev, txns, units, aov };
  }, [activeCube]);

  const monthlySeries = useMemo(() => {
    const map = new Map<string, { month: string; Online: number; InStore: number; Total: number }>();
    for (const r of activeCube) {
      const cur = map.get(r.m) ?? { month: r.m, Online: 0, InStore: 0, Total: 0 };
      if (r.ch === "Online") cur.Online += r.rev;
      else cur.InStore += r.rev;
      cur.Total += r.rev;
      map.set(r.m, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [activeCube]);

  const aggregateBy = (key: "cat" | "reg" | "ch" | "pay") => {
    const map = new Map<string, { name: string; revenue: number; txns: number; units: number }>();
    for (const r of activeCube) {
      const k = r[key];
      const cur = map.get(k) ?? { name: k, revenue: 0, txns: 0, units: 0 };
      cur.revenue += r.rev;
      cur.txns += r.txns;
      cur.units += r.units;
      map.set(k, cur);
    }
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        aov: item.txns > 0 ? item.revenue / item.txns : 0,
        share: kpis.rev > 0 ? (item.revenue / kpis.rev) * 100 : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  };

  const categoryBreakdown = useMemo(() => aggregateBy("cat"), [activeCube, kpis.rev]);
  const regionBreakdown = useMemo(() => aggregateBy("reg"), [activeCube, kpis.rev]);
  const channelBreakdown = useMemo(() => aggregateBy("ch"), [activeCube, kpis.rev]);
  const paymentBreakdown = useMemo(() => aggregateBy("pay"), [activeCube, kpis.rev]);

  const filteredExplorerRows = useMemo(() => {
    const pool =
      datasetMode === "clean"
        ? data.clean_transactions_sample
        : [...data.anomaly_outliers, ...data.clean_transactions_sample];
    const q = searchQuery.trim().toLowerCase();
    return pool.filter((r) => {
      if (channelFilter !== "All" && r.Channel !== channelFilter) return false;
      if (categoryFilter !== "All" && r.Category !== categoryFilter) return false;
      if (regionFilter !== "All" && r.Region !== regionFilter) return false;
      if (paymentFilter !== "All" && r.Payment_Method !== paymentFilter) return false;
      if (
        q &&
        !r.Transaction_ID.toLowerCase().includes(q) &&
        !r.Customer_ID.toLowerCase().includes(q) &&
        !r.Membership_Tier.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [datasetMode, channelFilter, categoryFilter, regionFilter, paymentFilter, searchQuery]);

  const triggerModeSwitch = (mode: "clean" | "raw") => {
    setIsTransitioning(true);
    setDatasetMode(mode);
    setTimeout(() => setIsTransitioning(false), 180);
  };

  const resetAllFilters = () => {
    setIsTransitioning(true);
    setChannelFilter("All");
    setCategoryFilter("All");
    setRegionFilter("All");
    setPaymentFilter("All");
    setSearchQuery("");
    setTimeout(() => setIsTransitioning(false), 150);
  };

  const exportFilteredSummaryCSV = () => {
    const headers = ["Month", "Channel", "Category", "Region", "Payment_Method", "Transactions", "Units_Sold", "Revenue_THB"];
    const lines = [
      headers.join(","),
      ...activeCube.map((r) =>
        [r.m, r.ch, r.cat, r.reg, r.pay, r.txns, r.units, r.rev].join(",")
      ),
    ];
    const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `smartretail_${datasetMode}_filtered_summary.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const corrVars = ["Units_Sold", "Price_Per_Unit", "Total_Amount", "Age", "Tenure_Days"];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-sm">
              SR
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900">
                SmartRetail Thailand — Sales & Customer Analytics
              </h1>
              <p className="text-xs text-slate-600">
                50,000 Raw Transactions • 1,000 Customers • FK Match 100.0% • Dual-Reporting Ready
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Dual Reporting Switch */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => triggerModeSwitch("clean")}
                className={`rounded-md px-3 py-1.5 transition ${
                  datasetMode === "clean"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                Cleaned Core (49,200)
              </button>
              <button
                type="button"
                onClick={() => triggerModeSwitch("raw")}
                className={`rounded-md px-3 py-1.5 transition ${
                  datasetMode === "raw"
                    ? "bg-amber-600 text-white shadow-sm"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                Raw Inclusive (49,250)
              </button>
            </div>

            <button
              type="button"
              onClick={exportFilteredSummaryCSV}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              <Download className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              Export View CSV
            </button>

            <a
              href="/downloads/sales_joined_clean.csv"
              download
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Full Cleaned CSV (49.2k)
            </a>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              aria-label="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              ออก
            </button>
          </div>
        </div>

        {/* Navigation Tabs (Overview -> Detail in <= 3 clicks) */}
        <nav
          aria-label="Dashboard sections"
          className="mx-auto max-w-7xl px-4 flex gap-1 overflow-x-auto border-t border-slate-100"
        >
          {[
            { id: "overview", label: "1. Executive Overview", icon: TrendingUp },
            { id: "segments", label: "2. Category, Region & Loyalty", icon: Users },
            { id: "quality", label: "3. Data Quality & Audit", icon: ShieldAlert },
            { id: "explorer", label: "4. Transaction Explorer", icon: Database },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as TabKey)}
                className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "border-indigo-600 text-indigo-700"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 space-y-6">
        {/* Global Interactive Filter Bar */}
        <section
          aria-label="Global filters"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Filter className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              ตัวกรองข้อมูลแบบ Real-Time (คำนวณตรงจากฐาน {datasetMode === "clean" ? "49,200" : "49,250"} แถว)
            </div>
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                label: "ช่องทาง (Channel)",
                value: channelFilter,
                setter: setChannelFilter,
                opts: ["All", "Online", "In-Store"],
              },
              {
                label: "หมวดหมู่สินค้า (Category)",
                value: categoryFilter,
                setter: setCategoryFilter,
                opts: ["All", "Household", "Personal Care", "Dry Food", "Beverages", "Snacks"],
              },
              {
                label: "ภูมิภาค (Region)",
                value: regionFilter,
                setter: setRegionFilter,
                opts: ["All", "Central", "North", "Northeast", "South", "West"],
              },
              {
                label: "การชำระเงิน (Payment)",
                value: paymentFilter,
                setter: setPaymentFilter,
                opts: ["All", "Credit Card", "PromptPay", "Cash"],
              },
            ].map((f) => (
              <div key={f.label}>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {f.label}
                </label>
                <select
                  value={f.value}
                  onChange={(e) => f.setter(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                >
                  {f.opts.map((o) => (
                    <option key={o} value={o}>
                      {o === "All" ? "ทั้งหมด (All)" : o}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </section>

        {/* Loading Banner */}
        {isTransitioning && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-medium text-indigo-800 animate-pulse">
            กำลังอัปเดตตัวเลขและกราฟตามชุดข้อมูลที่เลือก...
          </div>
        )}

        {/* Raw Mode Warning Banner */}
        {datasetMode === "raw" && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-start gap-2.5">
            <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong>โหมด Raw Inclusive (รวม Outlier 50 แถว):</strong> พบยอดขายบิดเบือนสูงเกินจริง{" "}
              <strong>+{formatTHB(data.audit_log.outlier_distortion_revenue_thb)}</strong> (
              {data.audit_log.outlier_distortion_pct_of_raw}% ของ Raw) แนะนำให้สลับกลับเป็น{" "}
              <strong>Cleaned Core (49,200)</strong> เพื่อการตัดสินใจทางธุรกิจที่แม่นยำ
            </div>
          </div>
        )}

        {/* Empty State if Cube has 0 matches */}
        {activeCube.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Layers className="h-10 w-10 text-slate-400 mx-auto mb-3" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900 mb-1">ไม่พบข้อมูลตามเงื่อนไขตัวกรองที่เลือก</h2>
            <p className="text-sm text-slate-600 mb-4">
              กรุณาลองเปลี่ยนเงื่อนไขหรือกดปุ่มด้านล่างเพื่อรีเซ็ตตัวกรอง
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              รีเซ็ตตัวกรองทั้งหมด
            </button>
          </div>
        ) : (
          <>
            {/* KPI Summary Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  ยอดขายรวม (Total Revenue)
                </p>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">
                  {formatTHB(kpis.rev)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {datasetMode === "clean"
                    ? "ไม่รวม Outlier 50 แถว (+14.54M Distortion)"
                    : "รวม Outlier 50 แถว (Z > 3.0)"}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  จำนวนธุรกรรม (Transactions)
                </p>
                <p className="mt-2 text-2xl font-extrabold text-indigo-700">
                  {kpis.txns.toLocaleString("en-US")}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  FK Match: {data.meta.fk_match_rate_pct}% ({data.meta.customers_count.toLocaleString()} ลูกค้า)
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  ยอดเฉลี่ยต่อบิล (Mean AOV)
                </p>
                <p className="mt-2 text-2xl font-extrabold text-emerald-700">
                  {formatTHB(kpis.aov)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Median AOV ทั้งชุด: ฿1,035 | Std:{" "}
                  {datasetMode === "clean" ? "฿4,399" : "฿15,698"}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  จำนวนชิ้นขายรวม (Units Sold)
                </p>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">
                  {kpis.units.toLocaleString("en-US")}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  เฉลี่ย {(kpis.txns > 0 ? kpis.units / kpis.txns : 0).toFixed(2)} ชิ้น/บิล
                </p>
              </div>
            </section>

            {/* TAB 1: EXECUTIVE OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900 mb-1">
                      แนวโน้มยอดขายรายเดือน ปี 2025 แยกตามช่องทาง (บาท)
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      Time Series รายเดือน (ม.ค.–ธ.ค. 2025) — แกน Y เริ่มที่ 0 เพื่อแสดงสัดส่วนจริง
                    </p>
                    <ChartWrapper height={300}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={monthlySeries}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                          <YAxis
                            domain={[0, "auto"]}
                            tickFormatter={formatMillions}
                            tick={{ fontSize: 12 }}
                          />
                          <Tooltip
                            formatter={(value: number) => formatTHB(value)}
                          />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="Total"
                            name="รวมทั้งหมด (THB)"
                            stroke="#0f172a"
                            strokeWidth={2.5}
                            dot={{ r: 3 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="Online"
                            name="Online (THB)"
                            stroke="#4f46e5"
                            strokeWidth={2}
                          />
                          <Line
                            type="monotone"
                            dataKey="InStore"
                            name="In-Store (THB)"
                            stroke="#10b981"
                            strokeWidth={2}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </ChartWrapper>
                    <InsightFooter
                      what="ยอดขายรวมรายเดือนตลอดปี 2025 แกว่งตัวคงที่ในช่วง 10.97M (ก.พ.) ถึง 12.53M บาท (ส.ค.) เฉลี่ย 11.85M บาท/เดือน โดย Online นำ In-Store ทุกเดือน"
                      soWhat="ยืนยันอาการ 'ยอดขายเติบโตชะงัก (Stagnant)' — ธุรกิจไม่มีแรงส่งขาขึ้นตามฤดูกาลและพึ่งพาฐานซื้อเดิม"
                      nowWhat="จัดแคมเปญกระตุ้น Basket Size ช่วง Low Season (ก.พ., พ.ค., พ.ย.) เพื่อดันรายได้ต่อเดือนทะลุ 13M+ บาท"
                    />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900 mb-1">
                      เปรียบเทียบช่องทางการขาย (Channel)
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      ยอดขายรวม (บาท) ระหว่าง Online และ In-Store
                    </p>
                    <ChartWrapper height={300}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={channelBreakdown}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                          <YAxis domain={[0, "auto"]} tickFormatter={formatMillions} tick={{ fontSize: 12 }} />
                          <Tooltip formatter={(v: number) => formatTHB(v)} />
                          <Bar dataKey="revenue" name="ยอดขาย (THB)" radius={[8, 8, 0, 0]}>
                            {channelBreakdown.map((_, idx) => (
                              <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartWrapper>
                    <InsightFooter
                      what="Online ทำรายได้ 55.53% (78.95M บาท, 27,166 บิล) ส่วน In-Store ทำ 44.47% (63.21M บาท, 22,034 บิล)"
                      soWhat="ลูกค้ายุคใหม่ซื้อผ่านออนไลน์มากกว่าหน้าร้านชัดเจน แต่ AOV ทั้ง 2 ช่องทางใกล้เคียงกันมาก (฿2,906 vs ฿2,869)"
                      nowWhat="ใช้หน้าร้านเป็นจุดรับสินค้า/ทดลองสินค้า (O2O) และเน้น Cross-sell บนช่องทาง Online ที่มีทราฟฟิกสูงกว่า"
                    />
                  </div>
                </div>

                {/* Category & Payment Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900 mb-1">
                      สัดส่วนรายได้ตามหมวดหมู่สินค้า (Category Revenue)
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      Household สร้างรายได้ 58.03% ทั้งที่มีจำนวนบิลเพียง 15.2%
                    </p>
                    <ChartWrapper height={280}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis type="number" domain={[0, "auto"]} tickFormatter={formatMillions} tick={{ fontSize: 12 }} />
                          <YAxis type="category" dataKey="name" width={105} tick={{ fontSize: 12 }} />
                          <Tooltip formatter={(v: number) => formatTHB(v)} />
                          <Bar dataKey="revenue" name="ยอดขาย (THB)" fill="#4f46e5" radius={[0, 8, 8, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartWrapper>
                    <InsightFooter
                      what="Household (฿82.49M, 58.03%) และ Personal Care (฿30.92M, 21.75%) รวมกันคิดเป็น 79.78% ของรายได้ทั้งบริษัท"
                      soWhat="หมวด Dry Food + Beverages + Snacks มีจำนวนบิลถึง 64.6% แต่ทำเงินได้แค่ 20.22% เพราะราคาต่อหน่วยต่ำ (฿35–฿120)"
                      nowWhat="จัดโปร Bundle จับคู่สินค้าขายบ่อย (Dry Food/Beverages) กับ Personal Care/Household เพื่อยก AOV ทันที"
                    />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900 mb-1">
                      ยอดขายรายภูมิภาค (Region) & การชำระเงิน
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      Central ครอง 35.30% ขณะที่ West มี AOV สูงสุดในประเทศ (฿2,947.38/บิล)
                    </p>
                    <ChartWrapper height={280}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={regionBreakdown}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                          <YAxis domain={[0, "auto"]} tickFormatter={formatMillions} tick={{ fontSize: 12 }} />
                          <Tooltip formatter={(v: number) => formatTHB(v)} />
                          <Bar dataKey="revenue" name="ยอดขาย (THB)" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartWrapper>
                    <InsightFooter
                      what="Central ทำยอดสูงสุด ฿50.18M (17,058 บิล) ส่วน West ทำยอด ฿14.94M (5,069 บิล) แต่ AOV สูงอันดับ 1 (฿2,947.38)"
                      soWhat="ภาคตะวันตกและใต้มีกำลังซื้อต่อบิลสูงทัดเทียมภาคกลาง ปัญหาคือการเข้าถึงลูกค้าและปริมาณคำสั่งซื้อยังน้อยกว่า 3.36 เท่า"
                      nowWhat="ยิงโฆษณาดิจิทัลเจาะพื้นที่ West & South พร้อมโปรส่งฟรี + Cashback ผ่าน Credit Card/PromptPay (70.5% ของยอดรวม)"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: SEGMENTS, LOYALTY & CORRELATION */}
            {activeTab === "segments" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900 mb-1">
                      Loyalty Tier Paradox: ยอดซื้อเฉลี่ยต่อลูกค้า 1 ปี (CLV)
                    </h2>
                    <p className="text-xs text-slate-500 mb-4">
                      เปรียบเทียบ Annual CLV (บาท/คน) และจำนวนบิลเฉลี่ยต่อปีของสมาชิกระดับต่างๆ
                    </p>
                    <ChartWrapper height={290}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.eda.customer_tier_clv}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="Membership_Tier" tick={{ fontSize: 12 }} />
                          <YAxis domain={[0, "auto"]} tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} />
                          <Tooltip formatter={(v: number) => formatTHB(v)} />
                          <Bar dataKey="avg_clv_thb" name="CLV เฉลี่ย/ปี (THB)" fill="#10b981" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartWrapper>
                    <InsightFooter
                      what="Platinum ซื้อเฉลี่ย 49.96 ครั้ง/ปี (฿144,240) แทบไม่ต่างจาก Basic ที่ซื้อ 48.96 ครั้ง/ปี (฿140,548 — ต่างกันแค่ +2.6%)"
                      soWhat="ระบบสมาชิกปัจจุบันไม่สร้างความแตกต่างเชิงพฤติกรรม (Loyalty Lift ≈ 0) และลูกค้า Basic 499 รายคือฐานรายได้ 49.34%"
                      nowWhat="ปรับโปรแกรม Loyalty 2.0 มอบส่วนลดหมวด Household ให้ Gold/Platinum และสร้างแคมเปญอัปเกรดลูกค้า Basic"
                    />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <h2 className="text-base font-bold text-slate-900">
                        Pearson Correlation Heatmap (Cleaned Core: 49,200 แถว)
                      </h2>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                        <span className="inline-block h-3 w-3 rounded bg-rose-100 border border-rose-200" /> ลบ
                        <span className="inline-block h-3 w-3 rounded bg-white border border-slate-200" /> 0
                        <span className="inline-block h-3 w-3 rounded bg-indigo-200" /> ≥0.3
                        <span className="inline-block h-3 w-3 rounded bg-indigo-600" /> ≥0.7
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 mb-4">
                      ความสัมพันธ์เชิงเส้นระหว่างตัวแปรธุรกรรมและข้อมูลประชากรศาสตร์ลูกค้า
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700">
                            <th className="border border-slate-200 p-2 text-left">Variable</th>
                            {corrVars.map((v) => (
                              <th key={v} className="border border-slate-200 p-2 text-right">
                                {v}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {corrVars.map((rowVar) => (
                            <tr key={rowVar}>
                              <td className="border border-slate-200 p-2 font-semibold bg-slate-50">
                                {rowVar}
                              </td>
                              {corrVars.map((colVar) => {
                                const val =
                                  data.eda.correlations_clean_core[rowVar]?.[colVar] ?? 0;
                                const cellClass = getHeatmapCellClass(val, rowVar === colVar);
                                return (
                                  <td
                                    key={colVar}
                                    className={`border border-slate-200 p-2 text-right font-mono ${cellClass}`}
                                  >
                                    {val.toFixed(3)}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <InsightFooter
                      what="Price_Per_Unit มีสหสัมพันธ์กับ Total_Amount สูงถึง r = +0.812 เทียบกับ Units_Sold ที่ r = +0.360 ขณะที่ Age และ Tenure_Days ≈ 0"
                      soWhat="การเพิ่มรายได้รวมพึ่งพา 'การขยับสัดส่วนสินค้ามูลค่าสูง (Product Mix)' ได้ผลมากกว่าการเร่งขายจำนวนชิ้นสินค้าถูกถึง 2.25 เท่า"
                      nowWhat="ตั้งเป้า KPI ฝ่ายขายใหม่จาก 'ยอดชิ้นขาย' เป็น 'สัดส่วนบิลที่มีสินค้า High-Margin (Household/Personal Care)'"
                    />
                  </div>
                </div>

                {/* Units_Sold Distribution Chart */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-base font-bold text-slate-900 mb-1">
                    การกระจายตัวของจำนวนชิ้นต่อบิล (Units_Sold Distribution: 1–24 ชิ้น)
                  </h2>
                  <p className="text-xs text-slate-500 mb-4">
                    Cleaned Core 49,200 แถว (Mean = 12.50, Median = 13.0, IQR = 13.0 [Q1=6, Q3=19], Max = 24 ชิ้น)
                  </p>
                  <ChartWrapper height={240}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.eda.units_distribution_clean_core}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="units" tick={{ fontSize: 11 }} />
                        <YAxis domain={[0, "auto"]} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v: number) => `${v.toLocaleString()} บิล`} />
                        <Bar dataKey="orders" name="จำนวนบิล (Orders)" fill="#6366f1" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartWrapper>
                  <InsightFooter
                    what="จำนวนชิ้นปกติใน Cleaned Core กระจายตัวสม่ำเสมอ (Uniform) ที่ ~1,993–2,115 บิลต่อค่า ตั้งแต่ 1 ถึง 24 ชิ้น ไม่มีหางยาวเกิน 24"
                    soWhat="พิสูจน์ชัดเจนว่ากลุ่มค่า 999, 1,200 และ 1,500 ชิ้น (50 แถว) แยกขาดจากการกระจายตัวปกติอย่างสิ้นเชิง ไม่ใช่ลูกค้าทั่วไป"
                    nowWhat="ใช้เกณฑ์ Upper Fence = 38.5 ชิ้น เป็นเพดานแจ้งเตือนความผิดปกติอัตโนมัติในระบบ POS/E-Commerce"
                  />
                </div>

                {/* Payment & Age Group table */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900 mb-3">
                      สรุปวิธีการชำระเงิน (Payment Method)
                    </h2>
                    <table className="w-full text-sm">
                      <thead className="bg-slate-100 text-slate-700 text-xs">
                        <tr>
                          <th className="p-2.5 text-left">Payment</th>
                          <th className="p-2.5 text-right">Orders</th>
                          <th className="p-2.5 text-right">Revenue</th>
                          <th className="p-2.5 text-right">Share</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paymentBreakdown.map((p) => (
                          <tr key={p.name} className="border-t border-slate-100">
                            <td className="p-2.5 font-semibold">{p.name}</td>
                            <td className="p-2.5 text-right">{p.txns.toLocaleString()}</td>
                            <td className="p-2.5 text-right font-mono">{formatTHB(p.revenue)}</td>
                            <td className="p-2.5 text-right">{p.share.toFixed(2)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900 mb-3">
                      กลุ่มอายุลูกค้า (Age Cohort Breakdown)
                    </h2>
                    <table className="w-full text-sm">
                      <thead className="bg-slate-100 text-slate-700 text-xs">
                        <tr>
                          <th className="p-2.5 text-left">Age Group</th>
                          <th className="p-2.5 text-right">Orders</th>
                          <th className="p-2.5 text-right">Revenue</th>
                          <th className="p-2.5 text-right">Share</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.eda.breakdowns_clean_core.Age_Group.map((a) => (
                          <tr key={a.Age_Group} className="border-t border-slate-100">
                            <td className="p-2.5 font-semibold">{a.Age_Group}</td>
                            <td className="p-2.5 text-right">{a.transactions.toLocaleString()}</td>
                            <td className="p-2.5 text-right font-mono">{formatTHB(a.total_revenue)}</td>
                            <td className="p-2.5 text-right">{a.revenue_share_pct.toFixed(2)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: DATA QUALITY & AUDIT */}
            {activeTab === "quality" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      FK Match Rate: 100.0%
                    </div>
                    <p className="mt-2 text-xs text-emerald-800">
                      เชื่อมโยง 50,000 / 50,000 ธุรกรรมกับ 1,000 ลูกค้าได้ครบถ้วน (เกณฑ์ขั้นต่ำ 99%)
                    </p>
                  </div>
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                    <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                      <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                      Missing Values: 750 แถว (1.50%)
                    </div>
                    <p className="mt-2 text-xs text-amber-800">
                      ขาดทั้ง <code>Units_Sold</code> และ <code>Total_Amount</code> พร้อมกัน Sensitivity Test ด้วย Category Median ต่างเพียง +1.49%
                    </p>
                  </div>
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
                    <div className="flex items-center gap-2 text-rose-900 font-bold text-sm">
                      <BarChart3 className="h-5 w-5" aria-hidden="true" />
                      Extreme Outliers: 50 แถว (0.10%)
                    </div>
                    <p className="mt-2 text-xs text-rose-800">
                      พบ 999 (16), 1,200 (15), 1,500 (19) ชิ้น — ทั้ง IQR (&gt;38.5) และ |Z|&gt;3 จับได้ตรงกัน 100%
                    </p>
                  </div>
                </div>

                {/* Outlier Distortion Proof Table */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-base font-bold text-slate-900 mb-2">
                    Dual-Reporting: ตารางเปรียบเทียบสถิติ Before vs After Cleaning
                  </h2>
                  <p className="text-xs text-slate-600 mb-4">
                    หมายเหตุสำคัญ: การใช้ IQR บน <code>Total_Amount</code> โดยตรงจะตัดสินค้าหมวด Household (฿890/ชิ้น) ออกผิดพลาดถึง 5,300 แถว
                    จึงต้องตรวจ Outlier ที่ <code>Units_Sold</code> (IQR Upper Fence = {data.quality_audit.outliers_units_sold.upper_fence} ชิ้น)
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-100 text-slate-700 text-xs">
                        <tr>
                          <th className="p-2.5 text-left">Metric</th>
                          <th className="p-2.5 text-right">Raw Non-Null (49,250)</th>
                          <th className="p-2.5 text-right">Cleaned Core (49,200)</th>
                          <th className="p-2.5 text-right">Impact</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="p-2.5 font-semibold">Total Revenue</td>
                          <td className="p-2.5 text-right font-mono">฿156,698,000</td>
                          <td className="p-2.5 text-right font-mono text-emerald-700 font-bold">฿142,156,505</td>
                          <td className="p-2.5 text-right text-rose-700">-฿14,541,495 (-9.28%)</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold">Mean Order Value (AOV)</td>
                          <td className="p-2.5 text-right font-mono">฿3,181.69</td>
                          <td className="p-2.5 text-right font-mono font-bold">฿2,889.36</td>
                          <td className="p-2.5 text-right text-rose-700">-฿292.33 (-9.19%)</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold">Median Order Value</td>
                          <td className="p-2.5 text-right font-mono">฿1,035.00</td>
                          <td className="p-2.5 text-right font-mono font-bold">฿1,035.00</td>
                          <td className="p-2.5 text-right text-slate-600">0.00% (Robust)</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold">Std Dev (Total_Amount)</td>
                          <td className="p-2.5 text-right font-mono">฿15,697.61</td>
                          <td className="p-2.5 text-right font-mono font-bold">฿4,399.19</td>
                          <td className="p-2.5 text-right text-emerald-700">-71.97% Noise</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold">Units_Sold (Mean / Max)</td>
                          <td className="p-2.5 text-right font-mono">13.75 / 1,500</td>
                          <td className="p-2.5 text-right font-mono font-bold">12.50 / 24</td>
                          <td className="p-2.5 text-right text-emerald-700">Uniform 1–24 Clean</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Top Outliers Table */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="text-base font-bold text-slate-900 mb-3">
                    ตัวอย่างรายการ Extreme Outliers ที่ถูกแยก Flag (Top 10 จากทั้งหมด 50 แถว)
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm">
                      <thead className="bg-slate-100 text-slate-700">
                        <tr>
                          <th className="p-2 text-left">Transaction_ID</th>
                          <th className="p-2 text-left">Customer</th>
                          <th className="p-2 text-left">Date</th>
                          <th className="p-2 text-left">Category</th>
                          <th className="p-2 text-right">Units</th>
                          <th className="p-2 text-right">Z-Score</th>
                          <th className="p-2 text-right">Total_Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.anomaly_outliers.slice(0, 10).map((row) => (
                          <tr key={row.Transaction_ID}>
                            <td className="p-2 font-mono font-semibold text-rose-700">
                              {row.Transaction_ID}
                            </td>
                            <td className="p-2 font-mono">{row.Customer_ID}</td>
                            <td className="p-2">{row.Transaction_Date}</td>
                            <td className="p-2">{row.Category}</td>
                            <td className="p-2 text-right font-bold">{row.Units_Sold}</td>
                            <td className="p-2 text-right font-mono text-rose-700">
                              +{row.z_score_units?.toFixed(2)}
                            </td>
                            <td className="p-2 text-right font-mono font-bold">
                              {row.Total_Amount ? formatTHB(row.Total_Amount) : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Missing Values Sample & Architecture / Data Dictionary */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-base font-bold text-slate-900 mb-1">
                      ตัวอย่างรายการ Missing Values (10 จาก 750 แถว)
                    </h2>
                    <p className="text-xs text-slate-600 mb-3">
                      ขาด Units_Sold &amp; Total_Amount พร้อมกัน (Sensitivity Test ด้วย Category Median ต่าง +1.49%)
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-100 text-slate-700">
                          <tr>
                            <th className="p-2 text-left">TXN ID</th>
                            <th className="p-2 text-left">Date</th>
                            <th className="p-2 text-left">Category</th>
                            <th className="p-2 text-right">Price/Unit</th>
                            <th className="p-2 text-left">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.anomaly_missing_sample.slice(0, 10).map((row) => (
                            <tr key={row.Transaction_ID}>
                              <td className="p-2 font-mono font-semibold text-amber-800">{row.Transaction_ID}</td>
                              <td className="p-2">{row.Transaction_Date}</td>
                              <td className="p-2">{row.Category}</td>
                              <td className="p-2 text-right font-mono">{formatTHB(row.Price_Per_Unit)}</td>
                              <td className="p-2 font-mono text-amber-700">{row.clean_status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 mb-1">
                        System Performance &amp; Data Dictionary
                      </h2>
                      <p className="text-xs text-slate-600">
                        บีบอัดข้อมูล Raw 3.87 MB (50,000 แถว) → 5D OLAP Cube 345.1 KB (ลดขนาด 11.2×) • First Load JS 234 kB • Filter Latency &lt; 5 ms
                      </p>
                    </div>
                    <div className="overflow-x-auto max-h-64">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-100 text-slate-700 sticky top-0">
                          <tr>
                            <th className="p-2 text-left">Field</th>
                            <th className="p-2 text-left">Type</th>
                            <th className="p-2 text-left">Constraint / Domain</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {DATA_DICTIONARY_ROWS.map((d) => (
                            <tr key={d.field}>
                              <td className="p-2 font-mono font-semibold text-slate-900">{d.field}</td>
                              <td className="p-2 text-slate-700">{d.type}</td>
                              <td className="p-2 text-slate-600">{d.constraint}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: TRANSACTION EXPLORER */}
            {activeTab === "explorer" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Transaction Sample Explorer
                    </h2>
                    <p className="text-xs text-slate-600">
                      แสดงตัวอย่างรายการล่าสุด (รวม Outlier ในโหมด Raw) — ต้องการข้อมูลครบทั้ง 49,200 แถวกดปุ่ม Full Cleaned CSV ด้านบน
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ค้นหา TXN-..., CUST-..., Tier..."
                      className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                    />
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
                  </div>
                </div>

                {filteredExplorerRows.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-600">
                    ไม่พบรายการที่ตรงกับคำค้นหา &ldquo;{searchQuery}&rdquo;
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm">
                      <thead className="bg-slate-100 text-slate-700">
                        <tr>
                          <th className="p-2 text-left">TXN ID</th>
                          <th className="p-2 text-left">Customer</th>
                          <th className="p-2 text-left">Date</th>
                          <th className="p-2 text-left">Category</th>
                          <th className="p-2 text-left">Channel</th>
                          <th className="p-2 text-left">Region</th>
                          <th className="p-2 text-right">Units</th>
                          <th className="p-2 text-right">Total</th>
                          <th className="p-2 text-left">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredExplorerRows.slice(0, 40).map((r) => (
                          <tr key={r.Transaction_ID} className="hover:bg-slate-50">
                            <td className="p-2 font-mono font-semibold">{r.Transaction_ID}</td>
                            <td className="p-2 font-mono">{r.Customer_ID}</td>
                            <td className="p-2">{r.Transaction_Date}</td>
                            <td className="p-2">{r.Category}</td>
                            <td className="p-2">{r.Channel}</td>
                            <td className="p-2">{r.Region}</td>
                            <td className="p-2 text-right font-mono">{r.Units_Sold ?? "NaN"}</td>
                            <td className="p-2 text-right font-mono font-semibold">
                              {r.Total_Amount !== null ? formatTHB(r.Total_Amount) : "NaN"}
                            </td>
                            <td className="p-2">
                              <span
                                className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                                  r.in_clean_core
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {r.clean_status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
