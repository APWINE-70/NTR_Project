# Project Knowledge & Agent Guidelines (`NTR_Project`)

## Repository & Workspace Overview
- **Local Workspace**: `C:\Users\Surface\Documents\GGEZBRO`
- **Remote Repository**: `https://github.com/APWINE-70/NTR_Project.git` (`APWINE-70/NTR_Project`)
- **Default Branch**: `main` (`init.defaultbranch=main`)
- **Project Status**: Newly initialized repository (general template; update this file once the tech stack and directory layout are established).

## Current Directory Structure
- `AGENTS.md` — Project knowledge and agent working guidelines
- `README.md` — Project overview and Git workflow documentation
- `.gitignore` — Standard OS, editor, and environment exclusions

## Environment & Git Configuration
- **OS / Shell**: Windows with PowerShell
- **Git Config** (observed at setup):
  - `user.name`: `Wine`
  - `user.email`: `winekae172@gmail.com`
  - `init.defaultbranch`: `main`
  - `credential.helper`: `manager`

## Working Conventions for Agents
- Keep this file updated as the codebase grows (tech stack, directory structure, build/test commands, environment variables, and architectural decisions).
- **Rule Format Note**: Standalone `AGENTS.md` files do not use YAML frontmatter and are loaded automatically for `C:\Users\Surface\Documents\GGEZBRO` and all subdirectories (subject to a 24 KB per-file size limit).
- Do not push to `origin` unless explicitly requested by the user.
