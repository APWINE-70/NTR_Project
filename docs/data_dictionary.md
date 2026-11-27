# Data Dictionary — SmartRetail Thailand (`NTR_Project`)

เอกสารฉบับนี้อธิบายโครงสร้างคอลัมน์ทั้งหมดทั้งใน **ชุดข้อมูลดิบ (`data/raw/`)** และ **ชุดข้อมูลที่ผ่านการทำความสะอาดและสร้างตัวแปรเพิ่ม (`data/clean/`)**

---

## 1. ตารางข้อมูลดิบ (Raw Tables — 14 ฟิลด์ตามข้อกำหนดโจทย์)

### 1.1 `transactions_data.csv` (`50,000` แถว: `TXN-10001` ถึง `TXN-60000`)

| Field Name | Data Type (Raw -> Clean) | Constraint / Domain | Description / Transformation Rule |
| :--- | :--- | :--- | :--- |
| `Transaction_ID` | `string` -> `string` | Primary Key (`^TXN-\d{4,5}$`, Unique) | รหัสธุรกรรมการซื้อขาย (`50,000` ค่าไม่ซ้ำ) |
| `Customer_ID` | `string` -> `string` | Foreign Key (`^CUST-\d{3,4}$`) | รหัสประจำตัวลูกค้า เชื่อม `customers_data.csv` (FK Match `100.0%`) |
| `Transaction_Date` | `string` -> `datetime64` | `YYYY-MM-DD` (`2025-01-01` ถึง `2025-12-31`) | วันที่ทำรายการซื้อขาย |
| `Category` | `string` -> `string` | `Dry Food`, `Beverages`, `Personal Care`, `Household`, `Snacks` | หมวดหมู่สินค้า (ตรวจ Domain Violations = 0) |
| `Channel` | `string` -> `string` | `In-Store`, `Online` | ช่องทางการจำหน่าย |
| `Units_Sold` | `string/float` -> `int64` | `> 0` (ปกติ `1–24` ชิ้น; พบ `NaN` `750` แถว, Outliers `50` แถว) | จำนวนชิ้นที่ซื้อ (แยกตัวเลขจากข้อความหากมี annotation และคัดกรอง Outlier) |
| `Price_Per_Unit` | `float64` -> `float64` | `>= 0` THB (`35`, `45`, `120`, `250`, `890`) | ราคาขายต่อหน่วย (บาท) คงที่ตามหมวดหมู่สินค้า |
| `Total_Amount` | `float64` -> `float64` | `Units_Sold × Price_Per_Unit` THB | ยอดรวมเงินสั่งซื้อ (บาท) ตรวจความตรงสูตร 0 mismatch |
| `Payment_Method` | `string` -> `string` | `Cash`, `Credit Card`, `PromptPay` | วิธีการชำระเงิน |
| `Region` | `string` -> `string` | `Central`, `North`, `South`, `Northeast`, `West` | ภูมิภาคที่เกิดยอดขาย |

### 1.2 `customers_data.csv` (`1,000` แถว: `CUST-001` ถึง `CUST-1000`)

| Field Name | Data Type (Raw -> Clean) | Constraint / Domain | Description / Transformation Rule |
| :--- | :--- | :--- | :--- |
| `Customer_ID` | `string` -> `string` | Primary Key (`^CUST-\d{3,4}$`, Unique) | รหัสประจำตัวลูกค้า (`1,000` ค่าไม่ซ้ำ) |
| `Gender` | `string` -> `string` | `Male`, `Female` | เพศของลูกค้า (`Female` 514, `Male` 486) |
| `Age` | `int64` -> `int64` | `18 – 90` (ช่วงจริง `18 – 65`) | อายุของลูกค้า (ปี) |
| `Membership_Tier` | `string` -> `string` | `Basic`, `Silver`, `Gold`, `Platinum` | ระดับสมาชิก (`Basic` 499, `Silver` 304, `Gold` 142, `Platinum` 55) |
| `Signup_Date` | `string` -> `datetime64` | `YYYY-MM-DD` (`2023-01-01` ถึง `2024-12-31`) | วันที่ลงทะเบียนสมาชิก |

---

## 2. คอลัมน์ที่สร้างเพิ่มเพื่อการตรวจสอบและวิเคราะห์ (`data/clean/`)

| Field Name | Table | Data Type | Formula / Rule | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `units_raw` | `transactions_flagged` | `string` | ค่าดิบก่อนแปลงชนิดข้อมูล | ตรวจสอบย้อนกลับ (Audit Trail) |
| `units_sold_clean` | `transactions_flagged` | `float64` | ตัวเลขที่ parse แล้ว (`NaN` คงเป็น `NaN`) | คำนวณทางสถิติและ Dual-Reporting |
| `total_amount_clean` | `transactions_flagged` | `float64` | `units_sold_clean × Price_Per_Unit` | ตรวจสอบความสอดคล้องเชิงตัวเลข |
| `is_missing_units` | `transactions_flagged` | `bool` | `units_sold_clean.isna()` | Flag แถวข้อมูลสูญหาย (`750` แถว) |
| `is_formatting_dirty` | `transactions_flagged` | `bool` | มีข้อความปะปนใน `Units_Sold` หรือไม่ | ตรวจจับ Dirty Formatting |
| `z_score_units` | `transactions_flagged` | `float64` | `(Units - 13.7536) / 40.5671` | วัดระยะห่างจากค่าเฉลี่ย (Standard Deviations) |
| `is_iqr_flagged` | `transactions_flagged` | `bool` | `Units_Sold > 38.5` (`Q3 + 1.5 × IQR`) | Flag ค่าเกินเพดาน Tukey Fence |
| `is_outlier_units` | `transactions_flagged` | `bool` | `abs(z_score_units) > 3.0` | Flag Outlier รุนแรง (`50` แถว) |
| `clean_status` | `transactions_flagged` | `string` | `VALID_STANDARD`, `VALID_BULK`, `EXCLUDED_MISSING`, `EXCLUDED_EXTREME_OUTLIER` | สถานะการคัดกรองแต่ละแถว |
| `in_clean_core` | `transactions_flagged` | `bool` | `~is_missing_units & ~is_outlier_units` | ตัวกรองหลักสำหรับ `49,200` แถว |
| `Year_Month` | `sales_joined_*` | `string` | `YYYY-MM` จาก `Transaction_Date` | วิเคราะห์ Time Series รายเดือน |
| `Age_Group` | `customers_clean` | `string` | `18-29`, `30-39`, `40-49`, `50+` | แบ่งกลุ่มประชากรศาสตร์ |
| `Tenure_Days` | `sales_joined_*` | `int64` | `Transaction_Date - Signup_Date` (วัน) | วิเคราะห์ความสัมพันธ์อายุสมาชิกกับการซื้อ |
