# School Management System (Multi-Tenant SaaS)

React + PrimeReact frontend, Node.js + Express backend, MongoDB database, JWT authentication.

Every school signs up as its own tenant. Every record (students, teachers, fees, users, activity) carries a
`schoolId`, and the server takes that ID from the logged-in user, never from the request, so one school can
never read or change another school's data.

## Folder structure

```
school-management-system/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── server.js                 # Express app, CORS, helmet, rate limit, error handling
│       ├── config/db.js              # MongoDB connection (uses MONGODB_URI)
│       ├── models/                   # School, User, Student, Teacher, Fee, Activity, Counter
│       ├── middleware/               # auth.js (JWT + roles), errorHandler.js
│       ├── controllers/              # auth, school, dashboard/reports, student, teacher, fee
│       ├── routes/index.js           # all API routes
│       └── utils/                    # crudFactory (tenant-scoped CRUD), csv, token, logActivity
├── frontend/
│   ├── .env.example
│   ├── package.json
│   ├── scripts/copy-themes.js        # copies PrimeReact light/dark themes into /public/themes
│   └── src/
│       ├── main.jsx, App.jsx, index.css
│       ├── api/client.js             # axios instance, token handling, CSV download
│       ├── context/                  # Auth, Theme (light/dark), Toast
│       ├── hooks/useCrud.js          # server-side pagination/search/filter/sort + CRUD
│       ├── components/               # AppLayout (sidebar/header), StatCard, ImageUpload, ProtectedRoute
│       ├── pages/                    # Landing (login/signup), Dashboard, Students, Teachers,
│       │                             # Fees, Reports, Settings, ResetPassword
│       └── utils/                    # formatters, PDF receipt generator
└── render.yaml                       # one-click Render deploy (API + static site)
```

## Run locally

Requirements: Node.js 18+ and a MongoDB connection string (MongoDB Atlas free tier works).

**1. Backend**

```bash
cd backend
cp .env.example .env
# edit .env and replace MONGODB_URI with your own connection string
npm install
npm run dev          # http://localhost:5000
```

**2. Frontend**

```bash
cd frontend
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api
npm install              # also copies the PrimeReact themes into public/themes
npm run dev              # http://localhost:5173
```

Open http://localhost:5173, choose **Sign up**, create your school, and you land on the dashboard.

## Environment variables

| File | Variable | Purpose |
| --- | --- | --- |
| backend/.env | `MONGODB_URI` | **Your MongoDB connection string** |
| backend/.env | `JWT_SECRET` | Long random string used to sign tokens |
| backend/.env | `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| backend/.env | `CLIENT_URL` | Frontend origin(s) allowed by CORS, comma separated |
| backend/.env | `PORT` | Defaults to 5000 (hosts set this automatically) |
| frontend/.env | `VITE_API_URL` | Backend URL including `/api` |

## Deploy

**Render (easiest):** push the repo to GitHub, choose *New > Blueprint* and select it. `render.yaml` creates
both services. Then set `MONGODB_URI` and `CLIENT_URL` on the API, and `VITE_API_URL` on the static site
(redeploy the site after setting it). In MongoDB Atlas, allow network access from your host
(Network Access > `0.0.0.0/0` for a quick start).

**Vercel / Netlify (frontend) + Render / Railway (backend):** deploy `frontend/` with build command
`npm run build` and output `dist`, set `VITE_API_URL`, then add the frontend URL to `CLIENT_URL` on the
backend. `vercel.json` and `public/_redirects` already handle SPA routing.

## API overview

All routes are under `/api`. Everything except auth routes needs `Authorization: Bearer <token>`.

| Method | Route | Access |
| --- | --- | --- |
| POST | `/auth/signup`, `/auth/login` | public |
| POST | `/auth/forgot-password`, `/auth/reset-password/:token` | public |
| GET | `/auth/me` | any user |
| PUT | `/auth/change-password` | any user |
| GET | `/dashboard`, `/reports/summary` | any user |
| GET / PUT | `/school` | read: any, update: admin |
| GET/POST/PUT/DELETE | `/users` | admin |
| GET/POST/GET :id/PUT :id | `/students`, `/teachers`, `/fees` | any user |
| DELETE | `/students/:id`, `/teachers/:id`, `/fees/:id` | admin |
| GET | `/students/export`, `/teachers/export`, `/fees/export` | any user (CSV) |

List endpoints accept `page`, `limit`, `search`, `sortField`, `sortOrder` and filters (`class`, `section`,
`paymentStatus`, `subject`).

## Notes

- **Roles:** `admin` can do everything; `staff` can view, add and edit records but cannot delete or manage users/settings.
- **Forgot password:** no email provider is bundled. In development the reset link is returned by the API (and
  logged in the browser console); in production it is written to the server log. Plug your provider
  (SendGrid, Resend, SES...) into `forgotPassword` in `authController.js` to email it.
- **Images:** photos and logos are resized in the browser and stored in MongoDB as base64 (about 30-60 KB each).
  For large schools, switch to S3/Cloudinary and store URLs instead.
- **Auto IDs:** leaving Student ID / Teacher ID empty generates `STU-0001`, `TCH-0001`; fee receipts get `RCP-000001`
  (per school).
- **Fees:** remaining amount and status (Paid / Partial / Pending) are always computed by the server from the fee
  and paid amounts.
- The landing page uses an inline SVG illustration plus feature cards, so there are no external image dependencies.
