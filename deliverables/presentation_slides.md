# SmartRetail Thailand (`NTR_Project`) — 12-Slide Presentation Deck & 10-Minute Script
**โครงเรื่อง**: `Problem -> Method -> Findings -> Recommendations` (1 สไลด์ = 1 ประเด็นหลัก)

---

## Slide 1 — Title Slide (`0:00 – 0:30`)
- **Title**: SmartRetail Thailand: การวิเคราะห์พฤติกรรมลูกค้าและประสิทธิภาพยอดขาย
- **Subtitle**: เปลี่ยนข้อมูลดิบ 50,000 ธุรกรรม ให้เป็นกลยุทธ์เร่งยอดขายที่วัดผลได้
- **Metadata**: `NTR_Project` | ชุดข้อมูลจริง ปี 2025 (`50,000` Transactions × `1,000` Customers)

---

## Slide 2 — [PROBLEM] สถานการณ์ธุรกิจและโจทย์สำคัญ (`0:30 – 1:15`)
- **Key Message**: SmartRetail ยอดขายทรงตัวนิ่งตลอด 12 เดือน (~฿11.85M/เดือน) ต้องการคำตอบเชิงข้อมูลว่า "อะไรฉุดการเติบโต และควรลงทุนตรงไหน"
- **Evidence**:
  - ช่องทางจำหน่าย: `Online` & `In-Store` ครอบคลุม 5 ภูมิภาค, 5 หมวดหมู่สินค้า
  - เป้าหมาย: ตรวจสอบคุณภาพข้อมูล -> วิเคราะห์สาเหตุ -> สร้าง Dashboard -> เสนอ Action Plan

---

## Slide 3 — [METHOD] สถาปัตยกรรม Data Pipeline & คุณภาพข้อมูล 4 มิติ (`1:15 – 2:15`)
- **Key Message**: เชื่อมโยงข้อมูลสมบูรณ์ 100.0% FK Match (`50,000 / 50,000`) และทำความสะอาดด้วยระบบ Dual-Reporting
- **Evidence**:
  - `Completeness`: พบ Missing `750` แถว (`1.50%`) ขาด `Units_Sold` & `Total_Amount` พร้อมกัน -> Sensitivity Check ต่างเพียง `+1.49%`
  - `Validity`: Format ID, Domain, และสูตร `Units × Price = Total` ถูกต้อง `0` mismatch
  - `Outliers`: ตรวจจับที่ `Units_Sold` (`IQR Upper = 38.5` และ `|Z| > 3`) พบตรงกัน **50 แถว** (`999`, `1,200`, `1,500` ชิ้น)

---

## Slide 4 — [METHOD] ทำไมตรวจ Outlier ที่ `Units_Sold` และผลกระทบ Dual-Reporting (`2:15 – 3:15`)
- **Key Message**: Outlier เพียง `0.10%` (50 แถว) ปั่นรายได้รวมเกินจริง `+฿14.54M` (+9.28%) และเพิ่มความผันผวน (Std) ถึง 3.57 เท่า
- **Evidence Table**:
  - Raw Non-Null (`49,250`): Revenue `฿156.70M` | Mean AOV `฿3,181.69` | Std `฿15,697.61`
  - Cleaned Core (`49,200`): Revenue `฿142.16M` | Mean AOV `฿2,889.36` | Std `฿4,399.19`
  - ข้อสังเกตสำคัญ: หากใช้ IQR บน `Total_Amount` จะตัดสินค้า `Household` (฿890/ชิ้น) ออกผิดพลาดถึง `5,300` แถว!

---

## Slide 5 — [FINDING 1] แนวโน้มยอดขายรายเดือน: ทรงตัวนิ่งทั้งปี (`3:15 – 4:10`)
- **Key Message**: รายได้ปี 2025 แกว่งตัวแคบๆ ระหว่าง `฿10.97M` (ก.พ.) ถึง `฿12.53M` (ส.ค.) ไม่มีแนวโน้มเติบโตขาขึ้น
- **What -> So What -> Now What**:
  - ครึ่งปีแรก `฿70.40M` vs ครึ่งปีหลัง `฿71.76M` (`+1.9%`) AOV คงที่ราว `฿2,750–฿2,994`
  - ต้องสร้างแรงขับเคลื่อนจากโครงสร้างตะกร้าสินค้า (Product Mix) และความถี่

---

## Slide 6 — [FINDING 2] ช่องทาง Online นำหน้า แต่ AOV ไม่ต่างจากหน้าร้าน (`4:10 – 5:00`)
- **Key Message**: `Online` ครองส่วนแบ่ง `55.53%` (`฿78.95M`, `27,166` บิล) ขณะที่ `In-Store` อยู่ที่ `44.47%` (`฿63.21M`, `22,034` บิล)
- **Detail**: AOV แทบไม่ต่าง (`฿2,906` vs `฿2,869`) และ `Credit Card + PromptPay` รวมกันคิดเป็น `70.54%` ของรายได้ทั้งหมด

---

## Slide 7 — [FINDING 3] ตัวขับเคลื่อนรายได้หลักคือ "ราคาต่อหน่วย" ไม่ใช่ "จำนวนชิ้น" (`5:00 – 6:00`)
- **Key Message**: `Price_Per_Unit` สัมพันธ์กับยอดบิลสูงถึง **`r = +0.812`** (เทียบ `Units_Sold` `r = +0.360`)
- **Evidence**:
  - `Household` (฿890/ชิ้น) มีเพียง `15.2%` ของบิล แต่สร้างรายได้ถึง **`58.03%` (`฿82.49M`)**
  - `Household + Personal Care` = **`79.78%` ของรายได้ทั้งหมด**
  - `Dry Food + Beverages + Snacks` กินสัดส่วน `64.6%` ของจำนวนบิล แต่ทำเงินรวมแค่ **`20.22%`**

---

## Slide 8 — [FINDING 4] โอกาสภูมิภาค: `West` กำลังซื้อต่อบิลสูงสุด แต่ขาดปริมาณลูกค้า (`6:00 – 6:50`)
- **Key Message**: ภาคตะวันตก (`West`) มี AOV อันดับ 1 ของประเทศ (`฿2,947.38`) แต่รายได้น้อยสุด (`10.51%`, `฿14.94M`)
- **Evidence**: `Central` ครอง `35.30%` (`฿50.18M`, `17,058` บิล) มากกว่า `West` (`5,069` บิล) ถึง `3.36 เท่า` ทั้งที่กำลังซื้อต่อตะกร้าของ `West` สูงกว่า!

---

## Slide 9 — [FINDING 5] Loyalty Tier Paradox: ระบบสมาชิกยังไม่สร้างความต่าง (`6:50 – 7:45`)
- **Key Message**: ลูกค้า `Platinum` ซื้อเฉลี่ย `49.96 ครั้ง/ปี` (`฿144,240`) ต่างจาก `Basic` (`48.96 ครั้ง/ปี`, `฿140,548`) เพียง **`+2.6%`**
- **Evidence**: `Age` (`r = -0.004`) และ `Tenure_Days` (`r = +0.001`) ไม่สัมพันธ์กับยอดซื้อ ลูกค้า `Basic` (`499` ราย = `49.9%`) คือฐานรายได้หลัก `49.34%`

---

## Slide 10 — [DEMO] ระบบ Web Dashboard & Performance Design (`7:45 – 8:30`)
- **Key Message**: Next.js Static Export + Pre-aggregated OLAP Cube (`345.1 KB`) โหลดทันที ตอบโจทย์ใน <= 3 คลิก
- **Highlights**: Demo Login (`judge@smartretail.co.th`), Dual-Reporting Toggle (`Cleaned vs Raw`), `What -> So What -> Now What` ใต้ทุกกราฟ, Export Full `49.2k` CSV และรันออฟไลน์ได้

---

## Slide 11 — [RECOMMENDATIONS] แผนปฏิบัติการเชิงธุรกิจ (Owner, Timeline, KPI) (`8:30 – 9:30`)
| มาตรการ | Owner | Timeline | Target KPI |
| :--- | :--- | :---: | :--- |
| 1. POS/E-Com Validation (`Units <= 38`, No `NaN`) | Data Eng & IT/POS | 30 วัน (Q1) | Missing < 0.1%, Outlier = 0 |
| 2. Cross-Sell Bundles (Food/Bev + Household/PC) | Merchandising Lead | 60 วัน (Q1–Q2) | ดัน Mean AOV เป็น `฿3,200+` (`+10%`) |
| 3. Loyalty 2.0 (Household Perks for Gold/Plat) | CRM & Loyalty Lead | 90 วัน (Q2) | Gold/Plat CLV > Basic `>= 15%` |
| 4. Geo-Targeted Online Growth (`West` & `South`) | Digital Mkt & Regional Ops | 90 วัน (Q2–Q3) | เพิ่มออเดอร์ West/South `+20%` |

---

## Slide 12 — Summary & Q&A Cheat Sheet (`9:30 – 10:00`)
- **Summary**: Clean Data (`98.4%`) -> High-Margin Cross-Sell -> Loyalty Redesign -> Regional Online Expansion
- **Q&A Readiness**:
  - *ทำไมไม่ลบ 750 Missing ทิ้งเฉยๆ?* -> ทำ Dual-Reporting + Sensitivity Check (`+1.49%`) แล้วว่าไม่กระทบข้อสรุป
  - *ทำไมไม่ใช้ IQR กับ `Total_Amount`?* -> จะตัดสินค้า `Household` ปกติออกถึง 5,300 แถว จึงต้องตรวจที่ `Units_Sold`
