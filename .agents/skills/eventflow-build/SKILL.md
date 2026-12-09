---
name: eventflow-build
description: >-
  Step-by-step build guide and strict scope guard for the EventFlow Event
  Management & Registration Platform hiring assignment. Use when planning,
  implementing, reviewing, or verifying any phase of this project so that
  all Core modules (1-9, 11) are built cleanly without adding out-of-scope features.
---

# EventFlow Assignment Build Guide

Follow this skill whenever building or modifying the EventFlow platform.

## Core Rules (Strict Scope)

1. **No Extra Features**: Only implement features explicitly specified in [requirements.md](./references/requirements.md). Do NOT add payment gateways, social logins, unrequested third-party integrations, or unrelated modules.
2. **Core First, Bonus Later**: Complete all Core modules (1–9) and UI/UX (11) end-to-end before touching any Bonus item (Module 10 or items marked *Bonus*).
3. **Server-Side Isolation**: Every organization-scoped API/action MUST verify on the server that the resource belongs to the authenticated organization. Never rely on UI hiding alone.
4. **No Leaked Secrets**: Keep secrets in `.env` (gitignored) and maintain `.env.example` with placeholder keys.
5. **Meaningful Git Commits**: Commit at the end of each verified phase with clear commit messages so the Git history reflects step-by-step progress.

## Step-by-Step Build Phases

Execute phases strictly in order, verifying each phase before moving to the next:

- **Phase 1 — Project Setup, Git, Environment & Database Schema**
  - Initialize Git, `.gitignore`, separate `backend/` (Express + TypeScript + MongoDB/Mongoose) and `frontend/` (Vite + React + TypeScript + Tailwind CSS), `.env.example` in both folders, and Mongoose schemas covering Organizations, Events, TicketCategories, and Registrations.
  - Verify both `backend/` and `frontend/` typecheck and build cleanly.

- **Phase 2 — Module 1: Organization Registration & Authentication**
  - Sign-up (name, email, phone, password, logo upload, description), login, logout, hashed passwords, HTTP-only session/JWT auth, and server-side ownership middleware/helpers.
  - Verify auth flow and unauthorized access rejection (401/403).

- **Phase 3 — Module 2 & 3: Organization Dashboard & Event Creation**
  - Organization dashboard metrics (total events, active events, total registrations), upcoming/past events lists, recent registrations, quick create action.
  - Event creation flow with basic details (name, description, category, date, start/end time, venue/location, online/offline, organizer details, contact info) and media uploads (event banner, event logo).

- **Phase 4 — Module 4: Landing Page Builder (Core — Highest Priority)**
  - No-code landing page builder with at least 1 clean template.
  - Edit headings, event description, highlights; upload custom banners/images.
  - Structured sections: About the Event, Event Schedule, Speakers / Guests, Sponsors, Venue Details, FAQs, Contact Information.
  - Add, remove, and reorder sections (up/down controls).
  - Customize basic colors, fonts, and appearance.
  - Live preview before publishing.

- **Phase 5 — Module 5 & 6: Dynamic Registration Form Builder & Ticket Categories**
  - Dynamic form builder: add/remove fields, mandatory/optional toggle, field types (`short text`, `long text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), custom options for dropdown/radio/checkbox, client + server validation.
  - Ticket categories & capacity: multiple free categories (e.g., General, Student Pass, VIP), quantity per category, max event registration limit, registration start/end dates, automatic cutoff when seats run out or end date passes.

- **Phase 6 — Module 7 & 8: Publishing, Public Landing Page & Participant Registration**
  - Unique readable public slug URL (`/event/<slug>`), publish/unpublish/close registrations actions.
  - Public view (no login required): renders customized landing page, remaining seats, ticket category selector, and dynamic form.
  - Submission: atomic seat-capacity check, store all submitted fields + chosen ticket category, generate unique registration ID, confirmation page, confirmation email.

- **Phase 7 — Module 9: Event Management Dashboard & Event Actions**
  - Per-event stats (total registrations, per-category counts, seats remaining).
  - Participant management: view all participants & full dynamic details, search (name/email/phone), filter (ticket category, registration date), CSV export.
  - Event actions: edit event details, edit landing page, edit ticket categories, close registrations, publish/unpublish, delete/cancel event.

- **Phase 8 — Module 11 Polish, Documentation & Final Verification**
  - Responsive review (mobile, tablet, desktop), loading/empty/error states, client & server validation audit.
  - Complete `README.md` (overview, stack & DB rationale, local setup, `.env.example`, schema/ER diagram, test credentials, completed/skipped features, assumptions).
  - End-to-end verification of the full demo walkthrough.

- **Optional Bonus Phase (Only if Core Phases 1–8 are 100% solid)**
  - Module 10 Admin Panel, QR code downloadable ticket, drag-and-drop section reordering, extra landing page templates, registrations-over-time chart, multiple event images + promo video link, file-upload form field, custom field validation rules, automated tests.

## Verification Checklist per Phase

Before committing a phase:
1. Confirm TypeScript/lint/build passes cleanly with zero errors.
2. Confirm server-side auth & ownership checks cannot be bypassed.
3. Confirm UI shows proper loading, empty, and validation error states.
4. Stage and commit only intended files (never `.env` or uploaded user artifacts if untracked).
