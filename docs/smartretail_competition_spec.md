# ชุดโจทย์จำลองการแข่งขันทักษะการวิเคราะห์ข้อมูล (ปวช.) ระดับจังหวัด
**ปีการศึกษา 2568 - 2572 (ตามเกณฑ์มาตรฐาน อศท. ครบถ้วนทุกมิติ)**

> **หมายเหตุเอกสาร**: เอกสารฉบับนี้ถอดความและจัดโครงสร้างจากเนื้อหาไฟล์ PDF ต้นฉบับแบบครบถ้วนทุกหมวดหมู่ ตัวเลข ตาราง และเกณฑ์การประเมิน โดยแยกส่วน **"สรุปประเด็นทางเทคนิคเพิ่มเติม"** ไว้ท้ายเอกสารอย่างชัดเจนเพื่อไม่ให้ปะปนกับเนื้อหาต้นฉบับ

---

## สารบัญ
1. [โจทย์การแข่งขันจำลอง (Competition Scenario)](#1-โจทย์การแข่งขันจำลอง-competition-scenario)
2. [ชุดข้อมูลจำลองสมบูรณ์ (Complete Mock Dataset)](#2-ชุดข้อมูลจำลองสมบูรณ์-complete-mock-dataset)
3. [เอกสารพจนานุกรมข้อมูล (Data Dictionary)](#3-เอกสารพจนานุกรมข้อมูล-data-dictionary)
4. [สิ่งที่ผู้เข้าแข่งขันต้องส่งมอบ (Deliverables Checklists)](#4-สิ่งที่ผู้เข้าแข่งขันต้องส่งมอบ-deliverables-checklists)
5. [เกณฑ์การประเมินและ Rubric Score (100 คะแนนเต็ม)](#5-เกณฑ์การประเมินและ-rubric-score-100-คะแนนเต็ม)
6. [สรุปประเด็นทางเทคนิคและจุดที่ต้องตรวจสอบจากข้อมูลต้นฉบับ (Technical Notes)](#6-สรุปประเด็นทางเทคนิคและจุดที่ต้องตรวจสอบจากข้อมูลต้นฉบับ-technical-notes)

---

## 1. โจทย์การแข่งขันจำลอง (Competition Scenario)

- **หัวข้อ**: `"การวิเคราะห์พฤติกรรมลูกค้าและประสิทธิภาพยอดขายของธุรกิจค้าปลีกอุปโภคบริโภค (SmartRetail Thailand)"`
- **สถานการณ์จำลอง**: บริษัท SmartRetail จำหน่ายสินค้าอุปโภคบริโภคผ่านช่องทางหน้าร้านและออนไลน์ กำลังประสบปัญหายอดขายเติบโตลดลง และต้องการปรับปรุงกลยุทธ์การขาย คณะกรรมการการแข่งขันจึงมอบหมายให้ผู้เข้าแข่งขันในฐานะ **Data Analyst** ดำเนินการวิเคราะห์ข้อมูลดิบของบริษัทเพื่อหา Insight เชิงธุรกิจ

### โจทย์และภารกิจที่ต้องดำเนินการ

1. **การจัดการและจัดเตรียมข้อมูล (Data Preparation)**:
   - ตรวจสอบความถูกต้อง
   - เชื่อมโยง Primary/Foreign Key
   - ทำความสะอาดข้อมูล (Missing values, Outliers, Data Types)
   - จัดทำ Data Dictionary และ Data Pipeline
2. **การสำรวจข้อมูล (Exploratory Data Analysis)**:
   - สรุปค่าสถิติเชิงพรรณนา (Mean, Median, Standard Deviation, IQR)
   - หาแนวโน้มยอดขายตามช่วงเวลา (Time Series)
   - ความสัมพันธ์ของตัวแปร (Correlation)
   - เปรียบเทียบข้ามกลุ่ม (ช่องทางการขาย, หมวดหมู่สินค้า, ภูมิภาค)
3. **การสร้างการนำเสนอและพัฒนาระบบ (Visualization & Web System)**:
   - ออกแบบ Dashboard/Web Interface (`Overview -> Detail`) ที่ใช้งานง่าย
   - มีตัวกรอง (Filter) แสดงสถานะระบบ และสามารถส่งออกข้อมูลได้
   - พร้อมรองรับเวอร์ชันออนไลน์/เครื่อง
4. **จัดทำเอกสารและสื่อนำเสนอ (Deliverables)**:
   - จัดทำเว็บนำเสนอข้อมูล (Data Visualization Web Interface)
   - อินโฟกราฟิกคู่มือใช้งาน (Infographic User Manual)
   - สไลด์นำเสนอ (Presentation Slide)
5. **การนำเสนอและตอบคำถาม (Presentation & Q&A)**:
   - นำเสนอต่อคณะกรรมการ **10 นาที**
   - ตอบคำถามเชิงเทคนิคและ Insight เชิงธุรกิจ

---

## 2. ชุดข้อมูลจำลองสมบูรณ์ (Complete Mock Dataset)

ชุดข้อมูลประกอบด้วย **2 ตารางหลัก** เชื่อมด้วย `Customer_ID` (`FK Match Rate >= 99%`)

### ตารางที่ 1: `transactions_data.csv` (ตารางรายการสั่งซื้อ)

> มีข้อมูลจำลองปัญหา **Outliers**, **Missing Values** และ **Data Formatting** ที่ต้อง Cleanup ตามเกณฑ์

| Transaction_ID | Customer_ID | Transaction_Date | Category | Channel | Units_Sold | Price_Per_Unit | Total_Amount | Payment_Method | Region |
| :--- | :--- | :--- | :--- | :--- | :--- | ---: | ---: | :--- | :--- |
| TXN-1001 | CUST-001 | 2025-01-05 | Dry Food | In-Store | 5 | 120 | 600 | Credit Card | Central |
| TXN-1002 | CUST-002 | 2025-01-06 | Beverages | Online | 12 | 45 | 540 | PromptPay | North |
| TXN-1003 | CUST-003 | 2025-01-08 | Personal Care | In-Store | 2 | 250 | 500 | Cash | South |
| TXN-1004 | CUST-004 | 2025-01-10 | Household | Online | 1 | 890 | 890 | Credit Card | Northeast |
| TXN-1005 | CUST-005 | 2025-01-12 | Dry Food | In-Store | 10 | 120 | 1200 | Cash | Central |
| TXN-1006 | CUST-001 | 2025-01-15 | Beverages | Online | 24 | 45 | 1080 | PromptPay | Central |
| TXN-1007 | CUST-006 | 2025-01-18 | Snacks | In-Store | NaN | 35 | NaN | Cash | North |
| TXN-1008 | CUST-007 | 2025-01-20 | Personal Care | Online | 3 | 250 | 750 | Credit Card | West |
| TXN-1009 | CUST-008 | 2025-01-22 | Dry Food | Online | 50 | 120 | 6000 | PromptPay | Central |
| TXN-1010 | CUST-009 | 2025-01-25 | Household | In-Store | 2 | 890 | 1780 | Cash | South |
| TXN-1011 | CUST-010 | 2025-02-01 | Beverages | Online | 5 | 45 | 225 | PromptPay | Northeast |
| TXN-1012 | CUST-002 | 2025-02-03 | Personal Care | Online | 4 | 250 | 1000 | Credit Card | North |
| TXN-1013 | CUST-003 | 2025-02-05 | Household | In-Store | 999 (Outlier) | 890 | 889110 | Cash | South |
| TXN-1014 | CUST-005 | 2025-02-10 | Dry Food | Online | 8 | 120 | 960 | PromptPay | Central |
| TXN-1015 | CUST-007 | 2025-02-14 | Snacks | Online | 15 | 35 | 525 | Credit Card | West |

---

### ตารางที่ 2: `customers_data.csv` (ตารางข้อมูลลูกค้า)

| Customer_ID | Gender | Age | Membership_Tier | Signup_Date |
| :--- | :--- | ---: | :--- | :--- |
| CUST-001 | Female | 28 | Gold | 2024-03-15 |
| CUST-002 | Male | 35 | Silver | 2024-05-20 |
| CUST-003 | Female | 42 | Basic | 2024-01-10 |
| CUST-004 | Male | 50 | Platinum | 2023-11-05 |
| CUST-005 | Female | 23 | Basic | 2024-08-12 |
| CUST-006 | Male | 31 | Basic | 2024-09-01 |
| CUST-007 | Female | 39 | Gold | 2024-02-18 |
| CUST-008 | Male | 45 | Platinum | 2023-12-01 |
| CUST-009 | Female | 55 | Silver | 2024-04-11 |
| CUST-010 | Male | 22 | Basic | 2024-10-05 |

---

## 3. เอกสารพจนานุกรมข้อมูล (Data Dictionary)

| Field Name | Table | Data Type | Constraint / Domain | Description / Example |
| :--- | :--- | :--- | :--- | :--- |
| Transaction_ID | Transactions | String | Primary Key (Format: TXN-XXXX) | รหัสธุรกรรมการซื้อขาย |
| Customer_ID | Both | String | Foreign Key (Format: CUST-XXX) | รหัสประจำตัวลูกค้า |
| Transaction_Date | Transactions | Date | YYYY-MM-DD | วันที่ทำรายการซื้อขาย |
| Category | Transactions | String | Dry Food, Beverages, Personal Care, Household, Snacks | หมวดหมู่สินค้า |
| Channel | Transactions | String | In-Store, Online | ช่องทางการจำหน่าย |
| Units_Sold | Transactions | Integer | > 0 (ระวัง Outliers / Missing) | จำนวนชิ้นที่ซื้อ |
| Price_Per_Unit | Transactions | Float | THB (>= 0) | ราคาขายต่อหน่วย (บาท) |
| Total_Amount | Transactions | Float | THB (Units_Sold x Price_Per_Unit) | ยอดรวมเงินสั่งซื้อ (บาท) |
| Payment_Method | Transactions | String | Cash, Credit Card, PromptPay | วิธีการชำระเงิน |
| Region | Transactions | String | Central, North, South, Northeast, West | ภูมิภาคที่เกิดยอดขาย |
| Gender | Customers | String | Male, Female | เพศของลูกค้า |
| Age | Customers | Integer | 18 - 90 | อายุของลูกค้า (ปี) |
| Membership_Tier | Customers | String | Basic, Silver, Gold, Platinum | ระดับสมาชิกของลูกค้า |
| Signup_Date | Customers | Date | YYYY-MM-DD | วันที่ลงทะเบียนสมาชิก |

---

## 4. สิ่งที่ผู้เข้าแข่งขันต้องส่งมอบ (Deliverables Checklists)

*(หมายเหตุ: ในเอกสารต้นฉบับหัวข้อนี้วางต่อจากข้อ 3 โดยไม่ได้ใส่เลขนำหน้าหัวข้อ 4)*

1. **Data Visualization Web Interface / Dashboard**: ลิงก์ URL เข้าสู่ระบบออนไลน์ พร้อม User/Password สำหรับทดสอบ หรือไฟล์ติดตั้งกรณีสำรอง
2. **Infographic User Manual**: ภาพอินโฟกราฟิกสรุปขั้นตอนการใช้งานระบบ และแนวคิดการวิเคราะห์ข้อมูล
3. **Presentation Slide**: ไฟล์สไลด์นำเสนอโครงเรื่อง: `Problem -> Method -> Findings -> Recommendations`
4. **Data Cleaning Steps & Cleaned Dataset**: ไฟล์ CSV Cleaned พร้อมไฟล์ Script/Notebook สรุปขั้นตอนทำซ้ำได้

---

## 5. เกณฑ์การประเมินและ Rubric Score (100 คะแนนเต็ม)

| หัวข้อการประเมิน | คะแนนเต็ม | ประเด็นการตรวจประเมินสำคัญ (Key Evaluation Criteria) |
| :--- | :---: | :--- |
| 1. การเตรียมและจัดการข้อมูล | 18 | • ความครบถ้วนของ Data Schema, Data Types, FK Match >= 99%<br>• การทำความสะอาด missing values & outliers (IQR/Z-Score) สอดคล้องเชิงตัวเลข<br>• มี Data Dictionary และ Pipeline ทำซ้ำได้ (CSV/Parquet) |
| 2. การสำรวจข้อมูล (EDA) | 18 | • สถิติเชิงพรรณนา (Mean/Median/Std/IQR) และการกระจายตัว<br>• วิเคราะห์แนวโน้มเวลา (Trends/Seasonality) และความสัมพันธ์ตัวแปร (Heatmap/Correlation)<br>• ระบุ Business Insight ย่อย 3-5 ข้อ พร้อมตัวเลขอ้างอิง |
| 3. การสื่อสารด้วย กราฟ/ตาราง | 20 | • เลือกประเภทกราฟตรงกับวัตถุประสงค์และชนิดข้อมูล แกน/สเกลถูกต้อง<br>• การเขียนอธิบายแบบ `What -> So What -> Now What` ใต้ภาพ<br>• ความถูกต้องและสอดคล้องกันของตัวเลขระหว่างกราฟ ตาราง และเนื้อหา |
| 4. การใช้งานระบบ (UX/UI) | 6 | • การนำทางชัดเจนแบบ `Overview -> Detail` (หาคำตอบได้ใน 3-4 คลิก)<br>• การแจ้งสถานะระบบ (Loading / Empty State / Error Handling)<br>• อ่านง่ายผ่านเกณฑ์ Accessibility (ขนาดตัวอักษร, Color Contrast) |
| 5. การติดตั้งและใช้งานจริง | 3 | • ระบบพร้อมใช้งานผ่าน Cloud/Server ล็อกอินเข้าใช้งานได้ราบรื่นไม่สะดุด<br>• มีเวอร์ชันติดตั้งบนเครื่องสำรอง (Installer/Docker/Script) ที่ทำงานได้ครบถ้วน |
| 6. ประสิทธิภาพ (Performance) | 5 | • โหลดหน้าแรกและโต้ตอบตัวกรอง (Filter/Drill-down) ได้รวดเร็วสม่ำเสมอ<br>• มีหลักฐานแนวทางการออกแบบที่รองรับความเร็วของระบบอย่างชัดเจน |
| 7. สรุปสาระสำคัญผ่านสไลด์ | 20 | • โครงเรื่องชัด 4 ช่วง (`Problem -> Method -> Findings -> Recommendations`)<br>• 1 สไลด์ต่อ 1 ประเด็นหลัก พร้อมหลักฐานอ้างอิงย้อนกลับไปยังผลงานจริงได้<br>• มีข้อเสนอแนะเชิงปฏิบัติต่อธุรกิจที่ระบุผู้รับผิดชอบและกรอบเวลา |
| 8. การนำเสนอและตอบคำถาม | 10 | • อธิบายชัดเจน ตรงประเด็น บุคลิกภาพดี มั่นใจ บริหารเวลาภายใน 10 นาที<br>• ตอบคำถาม Q&A ของกรรมการได้ถูกต้อง อ้างอิงหลักฐานเชิงข้อมูลได้คล่องแคล่ว |
| **รวมคะแนนทั้งสิ้น** | **100** | **เกณฑ์เหรียญรางวัล**: เหรียญทอง (`>= 80 คะแนน`), เหรียญเงิน (`70 - 79 คะแนน`), เหรียญทองแดง (`60 - 69 คะแนน`) |

---

## 6. สรุปประเด็นทางเทคนิคและจุดที่ต้องตรวจสอบจากข้อมูลต้นฉบับ (Technical Notes)

> ส่วนนี้เป็นข้อสังเกตเชิงวิเคราะห์ที่สรุปจากข้อมูลจริงในหมวดที่ 2–5 เพื่อใช้อ้างอิงในการออกแบบ Pipeline, EDA และระบบ

1. **สรุปโครงสร้างข้อมูลดิบ**
   - `transactions_data.csv`: จำนวน 15 แถว (`TXN-1001` ถึง `TXN-1015`), 10 คอลัมน์, ช่วงวันที่ `2025-01-05` ถึง `2025-02-14`
   - `customers_data.csv`: จำนวน 10 แถว (`CUST-001` ถึง `CUST-010`), 5 คอลัมน์, ช่วงวันที่สมัครสมาชิก `2023-11-05` ถึง `2024-10-05`
   - **ความสมบูรณ์ของคีย์เชื่อมโยง (FK Match)**: รหัส `Customer_ID` ใน `transactions_data.csv` ทั้ง 15 แถว (`CUST-001` ถึง `CUST-010`) จับคู่กับ `customers_data.csv` ได้ครบ 100% (`>= 99%` ตามเกณฑ์)
2. **ประเด็น Data Quality ที่ตรวจพบใน `transactions_data.csv`**
   - **Missing Values (`TXN-1007`)**: `Units_Sold` และ `Total_Amount` มีค่าเป็น `NaN` (ในขณะที่ `Price_Per_Unit = 35`, หมวด `Snacks`, ช่องทาง `In-Store`, ลูกค้า `CUST-006`)
   - **Outlier & Data Formatting (`TXN-1013`)**: `Units_Sold` มีค่าเป็นข้อความ `999 (Outlier)` ซึ่งมีข้อความ `(Outlier)` ปะปน ทำให้คอลัมน์ไม่สามารถแปลงเป็น `Integer` ได้โดยตรงหากไม่ parse/clean ก่อน และส่งผลให้ `Total_Amount = 889110` (`999 × 890`) สูงผิดปกติเมื่อเทียบกับรายการอื่น
3. **โครงสร้างสัดส่วนคะแนน Rubric (100 คะแนน)**
   - **น้ำหนักคะแนนสูงสุด (รวม 76 คะแนน)**: การสื่อสารด้วยกราฟ/ตาราง (20) + สรุปสาระสำคัญผ่านสไลด์ (20) + การเตรียมและจัดการข้อมูล (18) + การสำรวจข้อมูล EDA (18)
   - **น้ำหนักด้านระบบและการนำเสนอ (รวม 24 คะแนน)**: การนำเสนอและ Q&A (10) + UX/UI (6) + Performance (5) + การติดตั้งและใช้งานจริง (3)
   - **เกณฑ์ระดับเหรียญ**: ทอง `>= 80`, เงิน `70–79`, ทองแดง `60–69`
