# Software Testing — EntaneerMind

Testing repository for **261449 Software Testing (2/2569)**, Department of Computer Engineering, Chiang Mai University.

This repository contains the test plan, risk register, traceability matrix, automated test suites, and a snapshot of the System Under Test (**EntaneerMind** v1.0.0 — a mental health counseling appointment and queue management web application for CMU Engineering).

## Team & Roles

| Name | Student ID | Role for EntaneerMind |
| :--- | :--- | :--- |
| Ratchaporn Buanut | 660610790 | Tester (Test Plan, Test Design, Automation & Execution) |
| Saranpong Maneesophon | 630612191 | SUT Owner |
| Pimpitcha Kanitpanyajaroen | 640610654 | SUT Owner |

## Original SUT Repositories

* **Backend (Express + TypeScript + Prisma + PostgreSQL):** https://github.com/fordsaranpong/Entaneer-back
* **Frontend (React 19 + Vite + TypeScript):** https://github.com/fordsaranpong/Entaneer-font

## Repository Structure

```text
.
├── docs/
│   ├── test-plan.md          # Assignment 1: Test Plan (Sections 1–8 & Appendices A–C)
│   ├── risks.md              # Product Risk Register (R1–R10 with source code references)
│   └── rtm.csv               # Requirements Traceability Matrix (F1–F6 -> R1–R10)
├── Entaneer-back-master/     # SUT Backend source code (v1.0.0)
├── Entaneer-font-master/     # SUT Frontend source code (v1.0.0)
├── testing/                  # Test setup scripts, synthetic seed data, and API test suites
├── docker-compose.test.yml   # Isolated PostgreSQL test database configuration
└── .gitignore                # Excludes .env, node_modules, build outputs, and test artifacts
```

## Milestones & Tags

| Milestone | Tag | Status | Key Deliverables |
| :--- | :---: | :---: | :--- |
| **A1: Test Plan** | `a1` | Completed | [`docs/test-plan.md`](docs/test-plan.md), [`docs/risks.md`](docs/risks.md), [`docs/rtm.csv`](docs/rtm.csv) |
| **A2: Test Design** | `a2` | Planned | Black-box & white-box test design, Unit/API tests (≥ 80% branch coverage), updated `docs/rtm.csv` |
| **A3: Automation & CI** | `a3` | Planned | Playwright E2E + Supertest API automation, GitHub Actions CI pipeline & coverage gate |
| **A4: Execution & Report** | `a4` | Planned | Full execution, k6 load test, OWASP ZAP scan, axe/Lighthouse audit, Test Completion Report |

## PDPA & Security Policy

* All test accounts, student IDs, phone numbers, and counseling notes used in this repository are **100% synthetic data** (no real personal data).
* Environment secrets (`.env`, `DATABASE_URL`, `JWT_SECRET`, OAuth/SMTP credentials) are excluded via `.gitignore` and must never be committed to Git history.
