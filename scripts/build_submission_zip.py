"""Package all SmartRetail Thailand competition deliverables into smartretail_submission.zip."""

from __future__ import annotations

import zipfile
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUT_ZIP = PROJECT_ROOT / "smartretail_submission.zip"

INCLUDE_FILES = [
    "README.md",
    "AGENTS.md",
    "requirements.txt",
    "Dockerfile",
]

INCLUDE_DIRS = [
    "data/raw",
    "data/clean",
    "src",
    "notebooks",
    "tests",
    "docs",
    "deliverables",
    "scripts",
]


def build_zip(root: Path = PROJECT_ROOT, out_zip: Path = OUT_ZIP) -> Path:
    """Create competition submission ZIP excluding build caches and node_modules."""
    with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for rel in INCLUDE_FILES:
            path = root / rel
            if path.is_file():
                zf.write(path, arcname=rel)
        for folder in INCLUDE_DIRS:
            dir_path = root / folder
            if not dir_path.exists():
                continue
            for file_path in sorted(dir_path.rglob("*")):
                if file_path.is_file() and "__pycache__" not in file_path.parts:
                    zf.write(file_path, arcname=file_path.relative_to(root).as_posix())
    return out_zip


if __name__ == "__main__":
    archive = build_zip()
    size_mb = archive.stat().st_size / (1024 * 1024)
    print(f"Created {archive} ({size_mb:.2f} MB)")
