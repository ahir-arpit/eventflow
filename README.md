# EventFlow — Event Management & Registration Platform

EventFlow is a full-stack **Event Management & Registration Platform** built with a separated **React + Vite + TypeScript** frontend and **Node.js + Express + MongoDB** backend.

Organizations can create accounts, launch events through a 3-step wizard, customize branded landing pages without writing code, build dynamic participant registration forms, configure free ticket categories and capacity limits, publish shareable event URLs, accept concurrent registrations with atomic seat locking, deliver confirmation emails with embedded QR codes, and manage attendees with CSV exports.

---

## Table of Contents

1. [System Architecture](#system-architecture)
2. [End-to-End Platform Flows](#end-to-end-platform-flows)
   - [Organizer Event Creation to Publishing Flow](#1-organizer-event-creation-to-publishing-flow)
   - [Participant Booking & Atomic Seat Reservation Sequence](#2-participant-booking--atomic-seat-reservation-sequence)
   - [Event Status Lifecycle](#3-event-status-lifecycle)
3. [Database Schema & ER Diagram](#database-schema--er-diagram)
4. [Tech Stack & Design Decisions](#tech-stack--design-decisions)
5. [Folder Structure](#folder-structure)
6. [User Application Views](#user-application-views)
7. [Local Setup Instructions](#local-setup-instructions)
8. [Account Setup & Access](#account-setup--access)
9. [Features Completed vs. Skipped](#features-completed-vs-skipped)
10. [Assumptions Made](#assumptions-made)

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (React + Vite + Tailwind CSS v4)"]
        Home["HomePage (Live Event Banners)"]
        OrgUI["Organizer Dashboard & Visual Builders"]
        PublicUI["Public Event Landing & QR Ticket Pass UI"]
        ModUI["Platform Moderation Console"]
    end

    subgraph Server["Backend Service (Express + TypeScript)"]
        Auth["Authentication & Session Layer"]
        EventSvc["Event Lifecycle, Builders & CSV Service"]
        PublicSvc["Public Discovery & Atomic Booking Service"]
        ModSvc["Platform Moderation Service"]
        UploadMW["Image Upload Validator"]
        Mailer["Transactional Mailer & QR Generator"]
    end

    subgraph Storage["Persistence & Media"]
        Mongo[("MongoDB (Mongoose Models)")]
        Disk["Local Media Disk Storage"]
        SMTP["SMTP / Ethereal Sandbox"]
    end

    Home --> PublicSvc
    PublicUI --> PublicSvc
    OrgUI --> Auth
    OrgUI --> EventSvc
    OrgUI --> UploadMW
    ModUI --> ModSvc

    Auth --> Mongo
    EventSvc --> Mongo
    PublicSvc --> Mongo
    PublicSvc --> Mailer
    ModSvc --> Mongo
    UploadMW --> Disk
    Mailer --> SMTP
```

### Key Architectural Highlights
- **Separated Frontend & Backend (`frontend/` & `backend/`)**: Independent TypeScript builds (`tsc` on backend, `tsc -b && vite build` on frontend) connected cleanly via proxy in local development.
- **Role-Isolated `httpOnly` Sessions**: Separate `httpOnly` JWT cookies keep organization sessions and platform moderation sessions isolated and protected from client-side script access.
- **Media Pipeline**: Event banners, event logos, and organization logos validate MIME type (`jpeg`, `png`, `webp`) and size (5 MB max) before local disk storage.

---

## End-to-End Platform Flows

### 1. Organizer Event Creation to Publishing Flow

```mermaid
flowchart LR
    Signup["1. Organization Signup / Login"] --> Dash["2. Isolated Dashboard KPIs"]
    Dash --> Step1["3a. Basic Details (Name, Date, Venue, Slug)"]
    Step1 --> Step2["3b. Organizer & Contact Info"]
    Step2 --> Step3["3c. Event Banner & Logo Upload"]
    Step3 --> Draft["Event Saved as DRAFT"]
    Draft --> Landing["4. Landing Page Builder (Hero, Sections, Theme)"]
    Draft --> Form["5. Dynamic Form Builder (Custom Fields)"]
    Draft --> Tickets["6. Ticket Categories & Cutoff Window"]
    Landing --> Preview["Full Landing Preview"]
    Form --> Preview
    Tickets --> Preview
    Preview --> Publish["7. Publish Event (/event/slug)"]
    Publish --> Console["8. Manage Attendees, Search, Filter & CSV Export"]
```

**How the organizer workflow works step-by-step:**
1. **Signup & Session Persistence**: Organizations register with name, email, phone, password (`bcryptjs` hashed), description, and optional logo. Authenticated sessions persist across reloads via `httpOnly` cookies.
2. **3-Step Event Wizard**: Organizers configure basic event details, organizer contact info, and banner/logo images. A unique URL slug is automatically generated from the event name (with collision suffixes if needed).
3. **No-Code Visual Builders**:
   - **Landing Page Builder**: Customize hero heading/subheading/banner/highlights, select 4 theme presets or custom colors/fonts, reorder or toggle sections (`About`, `Schedule`, `Speakers`, `FAQ`, `Contact`, `Custom`), and keep edits synchronized with core event details.
   - **Form Builder**: Add and reorder required or optional fields (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`) stored per event.
   - **Ticket Settings**: Configure free ticket tiers (e.g., `General`, `Student Pass`, `VIP`), tier quantities, optional total `maxCapacity`, and UTC `registrationStart`/`registrationEnd` window dates.
4. **Publish & Manage**: Publishing an event surfaces its banner on the Home page and opens public registration at `/event/:slug`. Organizers can track category utilization, search/filter attendees by ticket tier or date, export formula-safe CSVs, or close/cancel the event.

---

### 2. Participant Booking & Atomic Seat Reservation Sequence

To prevent race-condition overbooking when multiple attendees register concurrently, EventFlow reserves category and event-level seats using MongoDB atomic `$inc` preconditions and rolls back cleanly if overall capacity is reached.

```mermaid
sequenceDiagram
    actor User as Participant
    participant Home as HomePage (Live Banners)
    participant Page as PublicEventPage (/event/:slug)
    participant Backend as Booking Engine
    participant DB as MongoDB
    participant Mail as Mailer & QR Generator

    User->>Home: Browse live published event banners
    User->>Page: Click event banner to view details
    Page->>Backend: Request published event & live availability
    Backend->>DB: Load published event, active org & ticket tiers
    Backend-->>Page: Event config + remaining seat counts

    User->>Page: Select ticket tier & submit dynamic form
    Page->>Backend: Submit registration payload
    Backend->>Backend: Verify status, active org, window & form schema

    Backend->>DB: Atomic TicketCategory $inc (+1 if registeredCount < quantity)
    alt Category Sold Out
        DB-->>Backend: null
        Backend-->>Page: Conflict (Selected ticket category is sold out)
    else Category Seat Reserved
        DB-->>Backend: Reserved TicketCategory
        Backend->>DB: Atomic Event $inc (+1 if totalRegistered < maxCapacity)
        alt Event Capacity Full
            DB-->>Backend: null
            Backend->>DB: Rollback TicketCategory registeredCount (-1)
            Backend-->>Page: Conflict (All seats for this event are filled)
        else Event Seat Reserved
            DB-->>Backend: Updated Event
            Backend->>DB: Create Registration (REG-YYYY-XXXXXX)
            Backend->>Mail: Generate QR PNG + send email (SMTP or Ethereal)
            Backend-->>Page: Created (Registration + Email Delivery Status)
            Page-->>User: Show Confirmation & Downloadable QR Ticket Pass
        end
    end
```

**On the Confirmation Screen (`/event/:slug/confirmation/:code`):**
- Renders the **Official Event Entry Pass** with a scannable QR code pointing to the verification link.
- **Download QR Ticket (PNG)**: Draws a `1200×520` pass directly on HTML5 Canvas with the embedded QR code and downloads `eventflow-ticket-<REG-CODE>.png`.
- **Print / Save PDF & Copy Link**: Print-aware styles hide non-ticket UI chrome for clean PDF printing.
- **Confirmation Email**: Delivers HTML and plain-text confirmation with an inline QR PNG attachment.

---

### 3. Event Status Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Created via 3-step wizard
    DRAFT --> PUBLISHED: Organizer publishes event
    PUBLISHED --> DRAFT: Organizer unpublishes
    PUBLISHED --> CLOSED: Organizer closes registrations
    CLOSED --> PUBLISHED: Organizer reopens registrations
    PUBLISHED --> CANCELLED: Organizer cancels event
    DRAFT --> CANCELLED: Organizer cancels event
```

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

## Tech Stack & Design Decisions

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite, TypeScript, Tailwind CSS v4, React Router | Fast dev feedback, strict static typing across landing/form builders, responsive utility styling, and clean client routing. |
| **QR & Icons** | `qrcode`, `lucide-react` | Client & server QR PNG generation (HTML5 Canvas ticket PNG export + inline email attachment) and crisp UI iconography. |
| **Backend** | Node.js, Express, TypeScript (`tsx`), Zod | Structured REST architecture with strict schema validation for dynamic form answers, ticket settings, and inputs. |
| **Database** | MongoDB + Mongoose | Stores flexible per-event JSON schemas (`landingConfig` sections/theme and `formFields`) natively alongside relational references (`Organization` -> `Event` -> `TicketCategory` / `Registration`). |
| **Security & Auth** | `bcryptjs`, `jsonwebtoken`, `cookie-parser` | Password hashing and isolated `httpOnly` cookie authentication protecting against XSS token theft. |
| **Email** | `nodemailer` | Works with standard SMTP providers (Gmail App Password, Mailtrap, Resend) and falls back to Ethereal sandbox preview links in local development. |
| **Uploads** | `multer` | Enforces 5 MB size limits and image MIME validation (`jpeg`, `png`, `webp`) with cleanup on delete/replace. |

---

## Folder Structure

```text
eventflow/
├── backend/
│   ├── src/
│   │   ├── config/         # Environment configuration & MongoDB connection
│   │   ├── lib/            # Availability engine, form validation, QR mailer, defaults, slugs
│   │   ├── middleware/     # Session auth guards & image upload middleware
│   │   ├── models/         # Organization, Event, TicketCategory, Registration
│   │   ├── routes/         # Modular backend route handlers
│   │   ├── scripts/        # Idempotent local database seed script
│   │   ├── types/          # Shared backend TypeScript types
│   │   ├── app.ts          # Express setup, CORS & middleware wiring
│   │   └── server.ts       # HTTP server entrypoint
│   ├── uploads/            # Local uploaded images (gitignored except .gitkeep)
│   └── .env.example
├── frontend/
│   ├── public/images/      # Brand logo assets & HomePage 3D/conference visuals
│   ├── src/
│   │   ├── components/     # EventForm, LandingPageRenderer, EventTicketPass, builders
│   │   ├── context/        # AuthContext (session state)
│   │   ├── lib/            # Client request helper, form defaults, landing defaults
│   │   ├── pages/          # Home, Auth, Dashboard, Builders, PublicEvent, Confirmation
│   │   └── types/          # Frontend TypeScript interfaces
│   └── .env.example
└── package.json            # Root scripts (dev, build, typecheck)
```

---

## User Application Views

| Page | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Home page featuring live event banners, 3D visuals & workflow overview |
| `/signup`, `/login` | Public | Organization registration and sign-in |
| `/event/:slug` | Public | Branded event landing page, live ticket availability & dynamic booking form |
| `/event/:slug/confirmation/:code` | Public | Booking confirmation, QR Code entry pass, PNG download & Print/PDF |
| `/dashboard` | Organizer | Organizer dashboard KPIs and event cards |
| `/events/new` | Organizer | 3-step event creation wizard |
| `/events/:id` | Organizer | Event overview, edit details & delete event |
| `/events/:id/landing` | Organizer | Live-preview landing page builder |
| `/events/:id/form` | Organizer | Live-preview dynamic registration form builder |
| `/events/:id/tickets` | Organizer | Ticket categories, capacity & registration window settings |
| `/events/:id/preview` | Organizer | Full organizer landing page preview before publishing |
| `/events/:id/manage` | Organizer | Status controls, attendee list/cards, search/filters & CSV export |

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
Copy the `.env.example` templates into local `.env` files (never commit `.env` files):
```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

#### Backend (`backend/.env`)
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/eventflow
JWT_SECRET=<your-long-random-secret>
FRONTEND_URL=http://localhost:5173

# Optional SMTP (leave blank for automatic Ethereal sandbox previews)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=EventFlow <noreply@example.com>

# Platform Moderation Credentials (configure your own values locally)
ADMIN_EMAIL=<your-admin-email>
ADMIN_PASSWORD=<your-strong-admin-password>
```

#### Frontend (`frontend/.env`)
```env
# Leave empty in local development to use Vite proxy
VITE_API_URL=
```

### 3. Seed Demo Data (Optional)
Run the idempotent local seed script to populate a sample organization and published event:
```bash
npm --prefix backend run seed
```

### 4. Start Development Servers
From the repository root, launch both servers concurrently:
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend**: `http://localhost:5000`

### Useful Workspace Scripts
```bash
npm run typecheck   # Run tsc --noEmit on both backend and frontend
npm run build       # Compile backend TypeScript and build frontend production bundle
```

---

## Account Setup & Access

> **Security Note:** No live credentials, secrets, API routes, or passwords are stored in this README. Always configure secrets locally inside gitignored `.env` files.

- **Organization Accounts**: Create an account from the signup page (`http://localhost:5173/signup`) or run the local seed script (`npm --prefix backend run seed`) when setting up locally.
- **Platform Moderation**: Uses the email and password configured in your local `backend/.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`).

---

## Features Completed vs. Skipped

### Implemented Features
- **Module 1 — Organization Authentication**: Signup with logo upload, cookie login/logout, persisted session bootstrap, and active-status guard.
- **Module 2 — Organization Dashboard**: Live KPIs, status badges, quick links to builders, preview, and management console.
- **Module 3 — Event Creation & Management**: 3-step creation wizard, unique slug generation, edit details/media, and delete cascade.
- **Module 4 — Landing Page Builder**: Hero editor, theme presets + custom colors/fonts, reorderable/toggleable sections, image uploads, and full preview route.
- **Module 5 — Dynamic Registration Form Builder**: 9 custom field types, quick presets, client & server schema validation.
- **Module 6 — Ticket Categories & Capacity**: Free ticket tiers, per-tier quantities, total `maxCapacity`, and UTC registration windows.
- **Module 7 — Publishing, Discovery & Public Link**: `DRAFT` / `PUBLISHED` / `CLOSED` / `CANCELLED` transitions, Home page live event banners, and shareable `/event/:slug`.
- **Module 8 — Participant Registration & QR Ticket**: Atomic seat reservation, unique `REG-YYYY-XXXXXX` ID, confirmation page, **downloadable QR-code entry pass (PNG & Print/PDF)**, and email delivery with inline QR attachment.
- **Module 9 — Event Management Dashboard**: Live capacity stats, searchable/filterable attendee table & mobile cards, and formula-safe CSV export.
- **Module 10 — Super Admin Moderation (Bonus)**: Isolated moderator session, platform-wide metrics, organization Activate/Deactivate, and event Take Down / Restore moderation.
- **Module 11 — UI/UX & Validation**: Responsive mobile/tablet/desktop layouts, client & server error handling, loading skeletons, and retryable error states.

### Bonus / Optional Items Skipped
- Drag-and-drop visual reordering (implemented via accessible Up/Down reorder buttons instead)
- Multiple selectable landing page layout templates (implemented theme presets & section toggles on a unified responsive layout)
- Registrations-over-time analytics chart
- Multiple event gallery images and promotional video link fields
- `file` upload field type in participant forms and custom regex/min-max rule builders
- Automated unit/integration test suite (verified via build/typecheck and end-to-end API scripts)

---

## Assumptions Made
1. **Free Events Only**: All events and ticket categories are free; no payment gateway is integrated.
2. **UTC Date Boundaries**: Date-only fields (`date`, `registrationStart`, `registrationEnd`) are stored at UTC midnight and evaluated across UTC day boundaries (`00:00:00` to `23:59:59.999` UTC) for consistent timezone behavior.
3. **Local Disk Uploads**: Uploaded images (`backend/uploads/`) are stored on disk and limited to 5 MB (`jpg`, `png`, `webp`). Multi-instance cloud deployments should swap this for object storage (e.g., S3 or GCS).
4. **Environment-Based Moderator Credentials**: Platform moderator credentials are read from `backend/.env` rather than stored in the `Organization` collection.
5. **Email Fallback**: When SMTP variables are omitted locally, `nodemailer` creates an Ethereal test inbox and surfaces its preview link in development.
