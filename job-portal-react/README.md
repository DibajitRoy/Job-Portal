# HireNest React Job Portal

A complete React conversion of the uploaded Project 06 Job Portal brief. It is built with Vite, React, localStorage, and Chart.js so it can run without a backend during a lab/demo.

## Included features

- User registration with role selection: Employer or Job Seeker
- Login with role-based dashboard routing
- Profile completion and profile editing for employers and seekers
- Password update with current password verification
- File validation simulation for company logo and resume PDF
- Admin category CRUD with blocked deletion when jobs reference a category
- Employer job CRUD
- Employer job dashboard with live application counts
- Active/closed job status toggle
- Public active job board with search and filters
- Saved jobs/bookmark toggle
- Job details and application form
- Duplicate application prevention in app logic
- My Applications page with status badges
- Employer application review panel
- Status update dropdown for applications
- Chart.js horizontal application funnel chart
- Admin panel with filters, soft-delete, total jobs, total applications, and applications per category

## Demo accounts

```txt
Admin:    admin@jobportal.test / admin123
Employer: employer@jobportal.test / employer123
Seeker:   seeker@jobportal.test / seeker123
```

## How to run

```bash
npm install
npm run dev
```

Then open the local Vite URL shown in the terminal.

## Build for deployment

```bash
npm run build
npm run preview
```

## Important note

The original brief was written for PHP MVC with a shared database. This React version uses browser localStorage as a demo database because React alone does not include a server, PHP sessions, or server-side file uploads. For production, connect the same UI to a backend such as Node/Express, Laravel, PHP MVC, or Supabase and move authentication, password hashing, file uploads, and duplicate constraints to the server/database.
