# SmartRetail Thailand (`NTR_Project`)

โปรเจกต์วิเคราะห์พฤติกรรมลูกค้าและประสิทธิภาพยอดขายธุรกิจค้าปลีก **SmartRetail Thailand** (ตามเกณฑ์มาตรฐาน อศท. 100 คะแนน) เชื่อมต่อระหว่าง `C:\Users\Surface\Documents\GGEZBRO` กับ GitHub [`APWINE-70/NTR_Project`](https://github.com/APWINE-70/NTR_Project.git)

---

## โครงสร้างโปรเจกต์ (Project Layout)
- `data/raw/` — ชุดข้อมูลดิบ (`transactions_data.csv` 50,000 แถว, `customers_data.csv` 1,000 แถว)
- `data/clean/` — ผลลัพธ์ Clean & Flagged (`.csv` / `.parquet`), `quality_audit_summary.json`, `audit_log.json`, `eda_summary.json`
- `src/` — Reproducible Python Pipeline (`schema.py`, `audit_quality.py`, `clean_pipeline.py`, `eda_analysis.py`, `export_web_data.py`)
- `notebooks/` — Jupyter Notebook สรุปขั้นตอนทำซ้ำได้ ([smartretail_analysis.ipynb](notebooks/smartretail_analysis.ipynb))
- `tests/` — ชุดทดสอบ `unittest` (`5` invariants)
- `docs/` — [competition spec](docs/smartretail_competition_spec.md), [winning playbook 100/100](docs/winning_playbook_100pts.md), [data dictionary](docs/data_dictionary.md), [quality report](docs/quality_report.md), [cleaning summary](docs/cleaning_summary.md), [executive insights](docs/executive_insights.md)
- `web/` — Next.js 14 Static Export Dashboard (`output: "export"`, Tailwind CSS, Recharts)
- `deliverables/` — สไลด์นำเสนอ 12 หน้า (`presentation_slides.md`, `slides.html`) พร้อมสคริปต์ 10 นาที และอินโฟกราฟิกคู่มือใช้งาน (`infographic_user_manual.html`)
- `scripts/`, `Dockerfile` — ตัวรันบนเครื่องสำรอง (`run_local.ps1`, `run_local.bat`)

## คำสั่งรันและทดสอบ (Quick Commands)
```powershell
# 1. รัน Python Pipeline + ตรวจสอบ Unit Tests
python -m src.audit_quality
python -m src.clean_pipeline
python -m src.eda_analysis
python -m src.export_web_data
python -m unittest discover -s tests -v

# 2. Build เว็บ Next.js Static Export (Windows PowerShell)
cd web
cmd /c npm install
cmd /c npm run build

# 3. รันบนเครื่องสำรอง (Local Fallback)
.\scripts\run_local.ps1
```

## บัญชีทดสอบสำหรับกรรมการ (Judge Demo Login)
- **Email**: `judge@smartretail.co.th`
- **Password**: `SmartRetail2025!`
