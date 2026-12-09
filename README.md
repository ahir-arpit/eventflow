# EventFlow — Event Management & Registration Platform

EventFlow is a full-stack Event Management & Registration Platform built as a separated **React + Vite (TypeScript)** frontend and **Node.js + Express + MongoDB (TypeScript)** backend. Organizations can register accounts, create free events, customize dynamic public landing pages and registration forms, configure ticket categories and capacity limits, publish shareable event URLs, accept atomic participant registrations with confirmation emails, and manage participants with CSV exports. A separate Super Admin portal provides platform-wide moderation.

---

## Tech Stack & Architecture Rationale

### Folder Structure
```text
eventflow/
├── backend/                # Express + TypeScript REST API + Mongoose models + Uploads
├── frontend/               # React + Vite + TypeScript + Tailwind CSS v4 SPA
└── package.json            # Root scripts (concurrent dev, build, typecheck)
```

### Stack Choices
| Layer | Technology | Reason for Choice |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite, TypeScript, Tailwind CSS v4, React Router | Fast dev feedback, strict static typing across forms/configs, clean responsive utility styling, and simple SPA routing. |
| **Icons** | `lucide-react` | Lightweight, consistent iconography across dashboards, builders, and public pages. |
| **Backend** | Node.js, Express, TypeScript (`tsx`) | Clean REST API boundary with shared TypeScript interfaces and fast watch-mode reloads. |
| **Database** | MongoDB + Mongoose | Natural fit for storing per-event dynamic JSON configurations (`landingConfig` sections/theme and custom `formFields` schemas) alongside relational references (`Organization` → `Event` → `TicketCategory` / `Registration`) without rigid schema migrations. |
| **Auth** | JWT in `httpOnly` cookies + `bcryptjs` | Separates organization sessions (`eventflow_token`) from platform admin sessions (`eventflow_admin_token`), preventing XSS token theft. |
| **Email** | `nodemailer` (SMTP + Ethereal sandbox fallback) | Supports Gmail/Mailtrap/custom SMTP via environment variables and falls back to Ethereal preview links in local development when SMTP credentials are omitted. |
| **Uploads** | `multer` (local disk storage) | Handles event banners, event logos, and organization logos up to 5 MB (`image/jpeg`, `image/png`, `image/webp`) served via `/uploads`. |

---

## Database Schema & ER Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : "owns"
    EVENT ||--o{ TICKET_CATEGORY : "defines"
    EVENT ||--o{ REGISTRATION : "receives"
    TICKET_CATEGORY ||--o{ REGISTRATION : "assigned_to"

    ORGANIZATION {
        ObjectId _id PK
        string name
        string email UK
        string phone
        string passwordHash
        string logoUrl
        string description
        boolean isActive
        date createdAt
        date updatedAt
    }

    EVENT {
        ObjectId _id PK
        ObjectId organizationId FK
        string slug UK
        string name
        string description
        string category
        date date
        string startTime
        string endTime
        string mode "OFFLINE | ONLINE"
        string venue
        string organizerName
        string organizerDetails
        string contactEmail
        string contactPhone
        string bannerUrl
        string logoUrl
        string status "DRAFT | PUBLISHED | CLOSED | CANCELLED"
        boolean isTakenDown
        string takenDownReason
        number maxCapacity
        number totalRegistered
        date registrationStart
        date registrationEnd
        mixed landingConfig "Template, hero, theme, ordered sections"
        mixed formFields "Custom participant fields array"
        date createdAt
        date updatedAt
    }

    TICKET_CATEGORY {
        ObjectId _id PK
        ObjectId eventId FK
        string name
        string description
        number quantity
        number registeredCount
        number sortOrder
        date createdAt
        date updatedAt
    }

    REGISTRATION {
        ObjectId _id PK
        string registrationCode UK "REG-YYYY-XXXXXX"
        ObjectId eventId FK
        ObjectId ticketCategoryId FK
        string participantName
        string participantEmail
        string participantPhone
        mixed responses "Key-value dynamic form answers"
        date createdAt
        date updatedAt
    }
```

---

## Local Setup Instructions

### Prerequisites
- **Node.js** v18+ (v20+ recommended)
- **MongoDB** running locally on `127.0.0.1:27017` (or a MongoDB Atlas connection URI)

### 1. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment Variables
Copy the provided `.env.example` templates:
```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

#### Backend (`backend/.env`)
- `PORT=5000`
- `MONGODB_URI=mongodb://127.0.0.1:27017/eventflow`
- `JWT_SECRET=replace-with-a-long-random-secret-key` (required `>=16` chars in production)
- `FRONTEND_URL=http://localhost:5173`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — Optional for local dev. Leave `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` blank to use Ethereal sandbox preview URLs, or supply SMTP credentials (e.g., Gmail App Password on port `587`).
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — Platform admin credentials (local non-production fallback defaults to `admin@eventflow.local` / `Admin@123456`).

#### Frontend (`frontend/.env`)
- `VITE_API_URL=` — Leave empty in local development so Vite proxies `/api/*` and `/uploads/*` directly to `http://127.0.0.1:5000`.

### 3. Seed Demo Data
Run the idempotent seed script to create a demo organization and sample published event (`TechFest 2027`):
```bash
npm --prefix backend run seed
```

### 4. Start Development Servers
From the repository root, run both backend and frontend concurrently:
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000`
- **Health Check**: `GET http://localhost:5000/api/health`

### Useful Scripts
```bash
npm run typecheck   # Typecheck both backend and frontend
npm run build       # Compile backend TypeScript and build frontend production bundle
```

---

## Test Credentials

### Organization Account (Seeded via `npm --prefix backend run seed`)
- **Login URL**: `http://localhost:5173/login`
- **Email**: `demo@eventflow.local`
- **Password**: `Demo@123456`
- **Sample Published Event**: `http://localhost:5173/event/techfest-2027`

### Super Admin Account (Module 10)
- **Login URL**: `http://localhost:5173/admin/login`
- **Email**: `admin@eventflow.local` *(or `ADMIN_EMAIL` in `backend/.env`)*
- **Password**: `Admin@123456` *(or `ADMIN_PASSWORD` in `backend/.env`)*

---

## Features Completed vs. Skipped

### Implemented Features
- **Module 1 — Organization Authentication**: Signup with organization name, email, phone, password, description, and optional logo upload; cookie-based login/logout and persisted session check (`/api/auth/me`).
- **Module 2 — Organization Dashboard**: Summary KPIs (Total Events, Published Events, Total Registrations), status badges, quick links to event builders, preview, and management.
- **Module 3 — Event Creation & Management**: 3-step event creation wizard (Basic Details, Organizer & Contact, Event Media banner/logo), unique auto-generated URL slugs, edit details, and delete event confirmation.
- **Module 4 — Customizable Event Landing Page Builder**: Section-based live landing page editor (About, Schedule, Speakers, FAQ, Contact, Custom Section), hero banner & highlights editor, 4 theme presets + custom colors/fonts, reorderable/toggleable sections, and full preview route (`/events/:id/preview`).
- **Module 5 — Dynamic Registration Form Builder**: Custom participant registration fields (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), field presets, required flags, placeholders/options, ordering, and server-side validation against the saved schema.
- **Module 6 — Ticket Categories & Capacity**: Free ticket categories (e.g., General, Student Pass, VIP) with quantities, category descriptions, optional total `maxCapacity`, `registrationStart`/`registrationEnd` window dates, and live remaining seat availability calculation.
- **Module 7 — Publishing & Public Event Link**: `DRAFT` ↔ `PUBLISHED` ↔ `CLOSED` transitions, public route `/event/:slug`, draft/inactive blocking, and shareable link copy button.
- **Module 8 — Participant Registration & Confirmation**: Public registration workflow with atomic seat reservation (`$inc` guards + rollback on capacity overflow), unique `REG-YYYY-XXXXXX` registration ID, confirmation screen with downloadable QR-code entry pass (PNG & print/PDF), and transactional email delivery via SMTP / Ethereal sandbox with inline QR ticket attachment.
- **Module 9 — Event Management Dashboard**: Event status toggles (`Publish`, `Close`, `Cancel`, `Reopen`), capacity & ticket-tier breakdown, searchable/filterable participant list (by name, email, ID, ticket category, and date), and formula-safe CSV export.
- **Module 10 — Super Admin Panel (Bonus)**: Dedicated admin login (`/admin/login`), platform-wide stats, organization Activate/Deactivate moderation, and event Take Down / Restore moderation with reason tracking.
- **Module 11 — UI/UX & Validation**: Responsive mobile/tablet/desktop layouts (adaptive card lists on mobile tables and responsive builder toggles), client & server validation, and consistent loading, empty, and retryable error states.

### Bonus / Optional Items Skipped
To keep the implementation focused on the core specification:
- Drag-and-drop visual reordering (implemented via accessible Up/Down reorder buttons instead)
- Multiple selectable landing page layout templates (implemented theme presets & section toggles on a unified clean layout)
- Registrations-over-time analytics chart
- Multiple event gallery images and promotional video link fields
- `file` upload field type in participant forms and custom regex/min-max rule builders
- Automated unit/integration test suite (verified manually and via API scripts)

---

## Assumptions Made
1. **Free Events Only**: All events and ticket categories are free; no payment gateway or ticket pricing is included.
2. **UTC Date Boundaries**: Date-only fields (`date`, `registrationStart`, `registrationEnd`) are stored as UTC midnight dates and evaluated against UTC day boundaries (`00:00:00` to `23:59:59.999` UTC) so registration windows behave consistently across time zones.
3. **Local Disk Uploads**: Uploaded images (`backend/uploads/`) are stored locally on disk and capped at 5 MB (`jpg`, `png`, `webp`). In production multi-instance hosting, external object storage (e.g., S3) would replace local disk storage.
4. **Admin Credentials via Environment**: Because the admin role operates across all organizations, admin credentials are configured via `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env` rather than stored in the `Organization` collection.
5. **Email Delivery**: If SMTP environment variables are not configured in local development, `nodemailer` automatically creates an Ethereal test inbox and returns its preview URL in the registration API response for easy verification.
