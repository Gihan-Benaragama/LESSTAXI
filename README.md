# LessTaxi HR & Attendance Management System

A full-stack Mini HR & Attendance Management System built with **Next.js (React + Tailwind CSS)**, **Node.js + Express**, and **MongoDB Atlas (Mongoose)**.

## Features

- **Authentication & Role Protection**:
  - `httpOnly` JWT cookie authentication (`HS256`) and `bcrypt` password hashing.
  - Admin-only employee account creation with generated one-time temporary passwords.
  - Forced password change on first login (invalidating prior tokens via `passwordChangedAt`).
  - Role-protected routes and API endpoints (`admin` vs `employee`).
- **Employee Management (Admin)**:
  - Add, view, edit, search by name, and deactivate employees.
- **Attendance Tracking (Employee)**:
  - Server-timestamped Check In and Check Out supporting multiple work sessions per day.
  - Database-level partial unique index preventing double check-ins while an open session exists.
  - Today's activity view and monthly attendance history.
- **Monthly Attendance Reports (Admin)**:
  - Select any employee and month (`YYYY-MM`) to inspect daily sessions, daily totals, interactive daily hours chart, and total monthly hours.
  - Export monthly reports to **CSV** or **PDF** (print view), with **basic salary estimation** (`totalHours × hourlyRate`).
- **Optional Email Delivery**:
  - When `SMTP_*` environment variables are configured, new employee temporary credentials are automatically emailed via `nodemailer` (and still shown once in the Admin UI if SMTP is not set).

## Project Structure

```text
lesstaxi-hr/
├── server/   # Express + Mongoose REST API
└── client/   # Next.js App Router frontend
```

## Prerequisites

- Node.js 20+ and npm
- A MongoDB Atlas cluster (or MongoDB connection URI)

## Environment Variables

### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and fill in your values:

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Express server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb+srv://...` |
| `JWT_SECRET` | Secret key for signing JWTs | `your-secret-key` |
| `CLIENT_URL` | Allowed frontend origin (CORS/CSRF) | `http://localhost:3000` |
| `ADMIN_EMAIL` | Initial admin email for seeding | `admin@lesstaxi.com` |
| `ADMIN_PASSWORD` | Initial admin password for seeding | `ChangeMe123!` |
| `SMTP_HOST` | *(Optional)* SMTP server host for emailing credentials | `smtp.gmail.com` |
| `SMTP_PORT` | *(Optional)* SMTP port | `587` |
| `SMTP_USER` | *(Optional)* SMTP username | `user@example.com` |
| `SMTP_PASS` | *(Optional)* SMTP password / app password | `app-password` |
| `SMTP_FROM` | *(Optional)* Sender email address | `no-reply@lesstaxi.com` |

### Frontend (`client/.env.local`)
Copy `client/.env.example` to `client/.env.local`:

| Variable | Description | Example |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend API base URL | `http://localhost:5000` |

## Installation & Running Locally

### 1. Start the Backend (`server/`)
```bash
cd server
npm install
node src/seed.js   # Seeds the initial Admin account (uses ADMIN_EMAIL & ADMIN_PASSWORD)
npm run dev        # Starts Express on http://localhost:5000
```

### 2. Start the Frontend (`client/`)
```bash
cd client
npm install
npm run dev        # Starts Next.js on http://localhost:3000
```

Open `http://localhost:3000` in your browser.
