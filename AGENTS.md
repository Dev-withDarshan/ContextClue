# AGENTS.md — Repository Governance & Working Rules

This file defines non-negotiable rules for AI agents and contributors working in `D:\ContextClue`.

## Core Principles

1. **Do not blindly start coding.** Application implementation begins only after `docs/REQUIREMENTS.md` and `docs/ARCHITECTURE.md` are reviewed and approved.
2. **Zero fabrication.** Never invent project requirements, syllabus outcomes, research findings, participant data, usability scores, screenshots, test results, or implemented features.
3. **Prefer simplicity.** Choose the simplest effective architecture that satisfies approved requirements and remains understandable to an undergraduate developer.
4. **Verify before claiming completion.** Every requirement and milestone status must use `PASS`, `FAIL`, or `NOT VERIFIED`, backed by reproducible evidence.
5. **Protect secrets and privacy.** Never commit API keys, passwords, tokens, `.env` files, personal information, or local database dumps.

## Approval Gates

Ask for explicit user approval before:

- Beginning application implementation (Phase 4)
- Introducing substantial new dependencies or paid external services
- Changing approved project scope
- Deleting existing files
- Creating, configuring, or pushing to a remote GitHub repository or deploying externally

## Required Documentation

Maintain the following files throughout development:

- `README.md`
- `AGENTS.md`
- `PROGRESS.md`
- `CHANGELOG.md`
- `.gitignore`
- `docs/REQUIREMENTS.md`
- `docs/ARCHITECTURE.md`
- `docs/HCI_EVALUATION.md`
- `docs/TEST_REPORT.md`
- `docs/AUDIT_REPORT.md`
- `docs/audits/01_INITIAL_WORKSPACE_AUDIT.md` (and subsequent audit logs as needed)
- `docs/VIVA_GUIDE.md` *(scheduled for Phase 8)*

## Milestone Reporting Format

Every major milestone recorded in `PROGRESS.md` must include:

- Implementation summary
- Files changed
- Test results
- Known limitations
- Audit findings
- Git commit hash
- GitHub synchronization status

## Version Control Workflow

- Default branch: `main`
- Make small, meaningful commits using Conventional Commit prefixes where practical (e.g., `docs:`, `feat:`, `fix:`, `test:`, `chore:`).
- Verify `git status` and review staged diffs before committing to ensure no secrets or generated junk are included.
