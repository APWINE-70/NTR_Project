# คู่มือกลยุทธ์และขั้นตอนการทำคะแนนสูงสุด 100/100 (ตามเกณฑ์ อศท.)
**โปรเจกต์**: SmartRetail Thailand (`NTR_Project`) — ชุดข้อมูลจริง `50,000` ธุรกรรม + `1,000` ลูกค้า

---

## 1. ภาพรวมกลยุทธ์: ทำอย่างไรให้ได้ 100/100 (และเหรียญทอง >= 80 คะแนน)

หัวใจสำคัญของการคว้าคะแนนเต็มในเกณฑ์มาตรฐาน อศท. คือ **ความสอดคล้องของตัวเลข (Single Source of Truth)** ตั้งแต่ Pipeline -> รายงาน -> Dashboard -> สไลด์ โดยมี **4 เสาหลัก** ดังนี้:

1. **ไม่ลบทิ้งเงียบๆ แต่ใช้ Dual-Reporting + Flagging** (พิชิต 18+18 คะแนน Data Prep & EDA)
2. **ตรวจ Outlier ที่ `Units_Sold` ไม่ใช่ `Total_Amount` แบบไร้เงื่อนไข** (จุดแยกความต่างระดับมืออาชีพ!)
3. **ทุกกราฟต้องมีคำอธิบาย `What -> So What -> Now What` และหาคำตอบได้ใน 3–4 คลิก** (พิชิต 20+6+5+3 = 34 คะแนน Web & Communication)
4. **เล่าเรื่องสไลด์ 10 นาทีแบบ `Problem -> Method -> Findings -> Recommendations` โดย 1 สไลด์ = 1 ประเด็นหลัก + ระบุ Owner & Timeline** (พิชิต 20+10 = 30 คะแนน)

---

## 2. แผนที่พิชิตคะแนนเต็มรายข้อ (Rubric 100 Points Breakdown)

| หัวข้อ Rubric | เต็ม | จุดตายที่คนส่วนใหญ่เสียคะแนน | วิธีทำที่โปรเจกต์นี้ใช้เพื่อให้ได้คะแนนเต็ม |
| :--- | :---: | :--- | :--- |
| **1. การเตรียมและจัดการข้อมูล** | **18** | ลบแถวผิดปกติทิ้งโดยไม่มี Audit Log หรือตรวจ Outlier ที่ `Total_Amount` จนไปตัดสินค้าแพง (`Household 890 บาท`) ออก | เก็บ Flag ครบทุกแถว (`transactions_flagged.parquet`) แยก `Cleaned Core (49,200)` vs `Raw (49,250)` ตรวจ Outlier บน `Units_Sold` (ทั้ง IQR `Upper=38.5` และ `|Z|>3` จับได้ตรงกันเป๊ะ `50` แถว), FK Match `100%`, มี `unittest` 5 เคส |
| **2. การสำรวจข้อมูล (EDA)** | **18** | แสดงแค่กราฟยอดรวม ไม่ใส่ Mean/Median/Std/IQR, ไม่เช็ก Correlation หรือ Sensitivity Check | คำนวณครบ `Mean, Median, Std, Q1, Q3, IQR, Min, Max` ทั้งก่อน-หลัง, Time Series 12 เดือน, Pearson Correlation (`Price r=0.812` vs `Units r=0.360`), Sensitivity Test เติม Missing 750 แถว (`+1.49%`) และสรุป 5 Insight ระดับผู้บริหาร |
| **3. การสื่อสารด้วยกราฟ/ตาราง** | **20** | กราฟไม่มีหน่วย/แกนเริ่มไม่เป็น 0, ไม่มีสรุปใต้กราฟ, ตัวเลขกราฟไม่ตรงสไลด์ | ทุกกราฟใน Dashboard ใช้สเกล 0, เลือกกราฟตรงชนิดข้อมูล, มีกล่อง **`What -> So What -> Now What`** ใต้ทุกกราฟ และดึงเลขชุดเดียวจาก `eda_summary.json` |
| **4. การใช้งานระบบ (UX/UI)** | **6** | เมนูซับซ้อน, ไม่มี Loading/Empty/Error State, ฟอนต์เล็กสีกลืน | โครงสร้าง `Overview -> Detail` 4 แท็บ หาคำตอบใน <= 3 คลิก, มี `Loading / Empty / Reset Filter / Login Error`, Color Contrast ชัดเจน |
| **5. การติดตั้งและใช้งานจริง** | **3** | เว็บเข้าไม่ได้ ไม่มี Demo Login หรือไม่มีตัวรันสำรองเมื่อไม่มีเน็ต | หน้า Login มีปุ่ม **Quick Demo Fill (`judge@smartretail.co.th` / `SmartRetail2025!`)**, รองรับ Vercel Static Hosting + สคริปต์ออฟไลน์ `run_local.ps1` / `run_local.bat` / `Dockerfile` |
| **6. ประสิทธิภาพ (Performance)** | **5** | ยัด JSON 50,000 แถว (15-20 MB) ลงหน้าเว็บจนเบราว์เซอร์ค้าง | Pre-aggregate เป็น Multi-dimensional OLAP Cube (`dashboard_data.json` เหลือเพียง `344.3 KB`!) + Static Export โหลดหน้าแรกทันทีและ Filter < 5 ms |
| **7. สรุปสาระสำคัญผ่านสไลด์** | **20** | อัดตัวหนังสือเต็มสไลด์, ไม่มี Owner/Timeline ในข้อเสนอแนะ | 12 สไลด์ (`1 สไลด์ = 1 ประเด็นหลัก`) ตามโครงเรื่อง `Problem -> Method -> Findings -> Recommendations` พร้อมตาราง Action Plan ระบุผู้รับผิดชอบและกรอบเวลา Q1–Q4 |
| **8. การนำเสนอและตอบคำถาม** | **10** | พูดเกิน 10 นาที, ตอบคำถามเรื่อง Outlier/Correlation ไม่ได้ | มีบทพูดจับเวลา 10 นาทีเป๊ะ และคลังคำตอบ Q&A สำหรับคำถามยอดฮิตของกรรมการ |

---

## 3. ขั้นตอนการปฏิบัติงานโดยละเอียด (Step-by-Step Guide)

### ขั้นที่ 1: จัดวางและตรวจสอบข้อมูลดิบ (`data/raw/`)
1. นำไฟล์ต้นฉบับ `transactions_data.csv` (`50,000` แถว) และ `customers_data.csv` (`1,000` แถว) วางใน `data/raw/` โดย **ห้ามแก้ไขไฟล์ดิบโดยตรง**
2. รันสคริปต์ตรวจสอบคุณภาพ 4 มิติ:
   ```powershell
   python -m src.audit_quality
   ```
3. ตรวจผลลัพธ์ใน `data/clean/quality_audit_summary.json`:
   - FK Match Rate: `50,000 / 50,000 = 100.0%` (ผ่านเกณฑ์ `>= 99%`)
   - Missing Values: `750` แถว (`1.50%`) ขาดทั้ง `Units_Sold` และ `Total_Amount` พร้อมกัน
   - Outliers on `Units_Sold`: `Q1=6.0`, `Q3=19.0`, `IQR=13.0`, `Upper Fence=38.5` -> ทั้ง IQR และ `|Z|>3` จับได้ตรงกัน **50 แถว** (`999`: 16, `1200`: 15, `1500`: 19)

### ขั้นที่ 2: ทำความสะอาดข้อมูลแบบทำซ้ำได้ (`src/clean_pipeline.py`)
1. รัน Pipeline:
   ```powershell
   python -m src.clean_pipeline
   ```
2. สิ่งที่ได้ใน `data/clean/` (ทั้ง `.csv` และ `.parquet`):
   - `transactions_flagged.*` (`50,000` แถว พร้อม flag `is_missing_units`, `is_outlier_units`, `is_iqr_flagged`, `z_score_units`, `clean_status`)
   - `transactions_clean_core.*` (`49,200` แถว ถูกต้อง 100%)
   - `sales_joined_clean.*` (`49,200` แถว เชื่อมข้อมูลลูกค้า + `Age_Group` + `Tenure_Days`)
   - `audit_log.json` ยืนยันความแตกต่าง Raw (`156,698,000 บาท`) vs Cleaned Core (`142,156,505 บาท`) ซึ่ง Outlier 50 แถวทำให้ยอดขายบิดเบือนสูงเกินจริงถึง **`14,541,495 บาท (9.28%)`** และทำให้ Std พุ่งจาก `4,399.19` เป็น `15,697.61`!

### ขั้นที่ 3: วิเคราะห์ EDA เชิงลึก (`src/eda_analysis.py`) และทดสอบความถูกต้อง (`tests/`)
1. รัน EDA และ Unit Tests:
   ```powershell
   python -m src.eda_analysis
   python -m src.export_web_data
   python -m unittest discover -s tests -v
   ```
2. ตรวจสอบ Insight 5 ข้อหลักที่ตอบโจทย์ **"ทำไมยอดขาย SmartRetail เติบโตลดลง/ชะงักงัน"**:
   - **Insight 1 (Data Distortion)**: Outlier 0.10% (50 แถว) ปั่นยอดรวมเกินจริง 14.54 ล้านบาท (+9.28%) และทำให้ค่าเบี่ยงเบนมาตรฐาน (Std) ของยอดต่อบิลสูงขึ้น 3.57 เท่า
   - **Insight 2 (Flat Monthly Growth — อาการยอดขายชะงัก)**: ตลอดปี 2025 รายได้รายเดือนแกว่งตัวคงที่ในช่วง `10.97M – 12.53M บาท/เดือน` (เฉลี่ย `11.85M`) ไม่มีแนวโน้มขาขึ้นตลอด 12 เดือน สะท้อนปัญหาการเติบโตชะงักจริงตามโจทย์
   - **Insight 3 (Product Mix > Volume, `r=0.812` vs `r=0.360`)**: ราคาต่อหน่วย (`Price_Per_Unit`) สัมพันธ์กับยอดบิลสูงถึง `r = +0.812` เทียบกับจำนวนชิ้น (`r = +0.360`) ทำให้ `Household` ที่มีเพียง 15.2% ของบิล ทำรายได้ถึง **`58.03%` (`82.49M บาท`)** ขณะที่ `Dry Food + Beverages + Snacks` กินสัดส่วนถึง 64.6% ของจำนวนบิล แต่ทำรายได้รวมกันแค่ `20.22%`
   - **Insight 4 (Regional Volume Gap in West)**: `West` มี AOV สูงที่สุดในประเทศ (`2,947.38 บาท/บิล` สูงกว่า `Central` ที่ `2,941.90 บาท`) แต่ยอดขายรวมน้อยสุด (`10.51%`, `14.94M`) เพราะจำนวนบิลน้อยกว่า Central ถึง `3.36 เท่า` (`5,069` vs `17,058`) -> โอกาสขยายฐานลูกค้าในภาคตะวันตก
   - **Insight 5 (Loyalty Tier Paradox)**: ลูกค้า `Basic` (499 คน) สั่งซื้อเฉลี่ย `48.96 ครั้ง/ปี` (`140,548 บาท`) แทบไม่ต่างจาก `Platinum` (55 คน) ที่ `49.96 ครั้ง/ปี` (`144,240 บาท`, ต่างกันแค่ `+2.6%`) และ `Age`/`Tenure_Days` มีสหสัมพันธ์ใกล้ 0 (`r ≈ 0`) แปลว่าระบบสมาชิกปัจจุบัน **ยังไม่สร้างแรงจูงใจให้ซื้อซ้ำหรืออัปเกรดตะกร้าสินค้า**

### ขั้นที่ 4: สร้างและตรวจเช็ก Web Dashboard (`web/`)
1. Build Static Export บน Windows:
   ```powershell
   cd C:\Users\Surface\Documents\GGEZBRO\web
   cmd /c npm install
   cmd /c npm run build
   ```
2. ทดสอบรันบนเครื่องสำรอง:
   ```powershell
   cd C:\Users\Surface\Documents\GGEZBRO
   .\scripts\run_local.ps1
   ```
3. ตรวจ 4 หน้าใน `<= 3 คลิก`: Login -> Executive Overview -> Category/Region/Customer Insights -> Data Quality & Audit -> Transaction Explorer & CSV Export

### ขั้นที่ 5: ซ้อมนำเสนอ 10 นาทีจาก `deliverables/slides.html`
- ช่วง 1 (`0:00–1:30`): ปัญหาธุรกิจและโครงสร้างข้อมูล (`50,000` txns × `1,000` customers)
- ช่วง 2 (`1:30–3:30`): ระเบียบวิธี Cleaning & Dual-Reporting (`750` Missing + `50` Outliers = `14.54M` distortion)
- ช่วง 3 (`3:30–7:30`): 5 Findings หลัก (Flat trend, Product Mix `r=0.812`, Online `55.53%`, West AOV Gap, Loyalty Paradox)
- ช่วง 4 (`7:30–10:00`): 4 ข้อเสนอแนะเชิงปฏิบัติพร้อม Owner, Timeline, KPI และการสาธิตเว็บสั้นๆ 30 วินาที
