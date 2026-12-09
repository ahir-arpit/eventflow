# EventFlow Assignment Requirements (Source of Truth)

Strict specification extracted from the Hiring Assignment PDF. Do not add features outside this list.

## General Guidelines
- All registrations are **free** (no payment gateway).
- Keep API keys/secrets in `.env` and provide `.env.example`.
- Document any assumptions, DB choice rationale, schema/ER diagram, setup steps, and test credentials in `README.md`.
- Commit regularly with meaningful Git history.

## Core Modules (1–9) & Cross-Cutting (11)

### 1. Organization Registration & Authentication (Core)
- Sign-up form: organization name, email, phone, password, logo, description.
- Login and logout.
- Each organization gets its own dashboard.
- Server-side access control: an organization can view and manage **only its own** events and registrations.

### 2. Organization Dashboard (Core)
- Total events created, total active events, total registrations.
- Upcoming events and past events.
- Recent registrations.
- Quick action to create a new event.

### 3. Event Creation (Core)
- Basic details: name, description, category, date, start time, end time, venue/location, online or offline, organizer details, contact information.
- Media: event banner and event logo.
- *(Bonus)*: multiple event images and a promotional video link.

### 4. Landing Page Builder (Core — Most Important)
- No-code builder for the event landing page.
- At least one layout/template. *(Bonus: two or more to choose from.)*
- Add or edit page headings, event description, and highlights.
- Upload custom banners and images.
- Sections:
  1. About the Event
  2. Event Schedule
  3. Speakers / Guests
  4. Sponsors
  5. Venue Details
  6. FAQs
  7. Contact Information
- Add, remove, and reorder sections (up/down buttons). *(Bonus: drag-and-drop.)*
- Customize basic colors, fonts, and page appearance.
- Preview the page before publishing.

### 5. Dynamic Registration Form Builder (Core)
- Choose what to collect (examples: full name, email, phone, college/university, course/branch, year of study, company, designation, age, gender, address).
- Add new fields and remove existing ones.
- Mark each field mandatory or optional.
- Field types: `short text`, `long text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`. *(Bonus: file upload.)*
- Add custom options for `dropdown`, `radio`, and `checkbox` fields.
- Basic validation: required fields, email format, phone format. *(Bonus: custom rules such as min/max length or number range.)*
- Form appears automatically on the event's public landing page.

### 6. Ticket Categories & Capacity (Core)
- Multiple free ticket categories per event (e.g., General, Student Pass, VIP).
- Quantity per category and maximum registration limit per event.
- Registration start and end dates.
- Show remaining seats on the public page.
- Stop registrations automatically when seats run out or the end date passes.

### 7. Publishing & Public Link (Core)
- Generate a unique, readable public URL per event (e.g., `/event/techfest-2027`).
- Anyone can open it without logging in, view the full landing page, fill the form, pick a ticket category, and complete registration.
- Organizer can publish, unpublish, or close registrations.

### 8. Participant Registration (Core)
- Save every submitted field in the database.
- Generate a unique registration ID.
- Store the chosen ticket category.
- Show a confirmation page after successful registration.
- Send a confirmation email (sandbox/SMTP/provider).
- *(Bonus)*: Downloadable ticket with a QR code.

### 9. Event Management Dashboard (Core)
- Per-event stats: total registrations, registrations per ticket category, seats remaining. *(Bonus: registrations-over-time chart.)*
- Participant management:
  - View all participants and each participant's full details.
  - Search by name, email, or phone.
  - Filter by ticket category and registration date.
  - Export participants to CSV.
- Event actions: edit event details, edit landing page, edit ticket categories, close registrations, publish/unpublish, delete or cancel the event.

### 10. Admin Panel — Platform Owner (Bonus)
- Separate login for platform admin:
  - View all organizations and all events.
  - View total registrations across the platform.
  - Activate or deactivate organizations.
  - Take down reported or inappropriate events.

### 11. UI/UX (Applies to All)
- Modern, professional, fully responsive on mobile, tablet, and desktop.
- Form validation on both client and server.
- Loading states, empty states, and clear error messages.
- Clean navigation and easy, step-by-step event creation flow.
