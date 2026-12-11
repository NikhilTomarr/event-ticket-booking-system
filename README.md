# Event Ticket Booking System (Incubyte TDD Kata)

A full-stack **Event Ticket Booking System** built using **Test-Driven Development (TDD)**, Clean Architecture, and SOLID principles. Users can discover, search, book, and cancel event tickets, while Admins can create, update, delete events, and manage seat availability.

---

## Tech Stack

- **Backend:** Node.js, Express.js, SQLite (`better-sqlite3`), JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Testing:** Jest, Supertest
- **Frontend:** React (Vite), Tailwind CSS
- **CI/CD:** GitHub Actions

---

## Project Architecture

```text
event-ticket-booking-system/
├── backend/
│   ├── src/
│   │   ├── db/            # SQLite database initialization & schema
│   │   ├── middleware/    # JWT authentication & role-based authorization
│   │   ├── routes/        # Express route definitions
│   │   ├── controllers/   # HTTP request/response handling
│   │   ├── services/      # Business logic & atomic SQLite transactions
│   │   ├── app.js         # Express app factory (exported for Supertest)
│   │   └── server.js      # HTTP server entry point
│   └── tests/             # Jest + Supertest integration test suites
├── frontend/
│   └── src/
│       ├── api.js         # Centralized fetch wrapper with JWT injection
│       ├── context/       # AuthContext for user/admin state
│       └── components/    # AuthForm, EventsDashboard, MyBookings, AdminEventModal
├── prompts/               # Raw, unedited AI chat history
├── screenshots/           # Application UI screenshots
└── .github/workflows/     # GitHub Actions CI pipeline
```

---

## Core Features & Business Rules

- **Authentication & Authorization:** JWT-based Register and Login with role-based access (`user` and `admin`).
- **Events Management (Admin Only):** Create, update, and delete events, plus add seats (`POST /api/events/:id/add-seats`). Enforces a unique `event_code` across all events.
- **Event Discovery & Search:** View upcoming events and filter by name, venue, category, price range (`minPrice`, `maxPrice`), and date range (`startDate`, `endDate`) using parameterized SQL queries to prevent SQL injection.
- **Atomic Ticket Booking:** Uses SQLite `BEGIN IMMEDIATE` transactions (`db.transaction().immediate()`) to verify seat availability, block past-event bookings, validate whole-number ticket counts ($\ge 1$), deduct seats, and store `total_price` at booking time.
- **Booking History & Cancellation:** Users can view their bookings (`GET /api/bookings/me`) and cancel their own bookings before the event starts. Cancellation restores seats atomically and prevents double-cancellation.

---

## Local Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- npm
- Git

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd event-ticket-booking-system
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file inside the `backend/` folder:
```env
PORT=5000
JWT_SECRET=incubyte_super_secret_key_2026
```

Run the test suite:
```bash
npm test
```

Start the backend server (runs on `http://localhost:5000`):
```bash
npm start
```

### 3. Frontend Setup
Open a new terminal from the project root:
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Test Report

All **18 integration tests** across **3 test suites** pass using Jest and Supertest against isolated SQLite databases:

| Test Suite | Tests Passed | Coverage Summary |
| :--- | :---: | :--- |
| `tests/auth.test.js` | 4 / 4 | User registration (201), duplicate email rejection (409), JWT login (200), invalid password rejection (401) |
| `tests/events.test.js` | 8 / 8 | Unauthenticated rejection (401), Admin-only create/update/delete (403 for users), unique `event_code` (409), upcoming-only listing, multi-filter search |
| `tests/bookings.test.js` | 6 / 6 | Atomic booking & seat deduction, invalid ticket counts (0, decimal, exceeding seats), past-event block, Admin add-seats, user-only booking history, owner-only cancellation & double-cancel guard |
| **Total** | **18 / 18** | **All Suites Passing** |

---

## Screenshots

*(Ensure your screenshots are saved inside the `screenshots/` folder with matching filenames)*

### Register
![Register Page](screenshots/register.png)

### Login
![Login Page](screenshots/login.png)

### Admin Dashboard
![Admin Dashboard](screenshots/admin.png)

### Add Events Dashboard
![Add Events Dashboard](screenshots/addevents.png)

### User Dashboard & Search Filters
![User Dashboard](screenshots/dashboard.png)

### My Bookings & Cancellation
![My Bookings](screenshots/bookings.png)

---

## My AI Usage

- **AI Tool Used:** Gemini
- **How I Used AI:**
  Coming from a Java background, I used Gemini as an architecture and learning partner while building this project in Node.js, Express, SQLite, and React:
  1. **Architecture & Schema Design:** Brainstormed a SOLID-compliant layered folder structure (`routes` $\rightarrow$ `controllers` $\rightarrow$ `services` $\rightarrow$ `db`) and a normalized SQLite schema before writing code.
  2. **Backend Concepts:** Learned Express equivalents of Java/Spring concepts—specifically `bcryptjs` hashing, `jsonwebtoken` signing, separating `authenticate` and `authorize` middleware, and using `better-sqlite3` `db.transaction().immediate()` for atomic bookings and cancellations.
  3. **Query Safety:** Designed dynamic `WHERE` clauses using the parameterized Condition-Array pattern (`?` placeholders) to prevent SQL injection.
  4. **Frontend & CI:** Structured a reusable `fetch` API client with JWT injection, React Context (`AuthContext`) for role-based UI state, and a GitHub Actions CI workflow.
- **Reflection:**
  Using AI significantly sped up my transition from Java to the Node.js/React stack and helped me avoid pitfalls like race conditions in SQLite and SQL injection. However, every suggestion still required careful review against the requirements—for example, the initial schema suggested by AI omitted `event_code` and `category`, which I caught and added myself. Following strict Red-Green-Refactor TDD ensured that all business rules were verified by automated tests before moving forward.
- **Unedited Chat History:**
  The complete, unedited AI session logs are stored in the `prompts/` folder at the root of this repository.