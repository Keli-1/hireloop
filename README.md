# HireLoop — Job portal

![Screenshot](docs/screenshot.webp)

Employers post jobs and move candidates through a drag-and-drop hiring pipeline; candidates apply with a PDF CV.

**Live demo:** https://keli-hireloop.onrender.com *(free hosting: the first visit after a quiet spell can take up to a minute to wake up, and demo data resets then)*

## Features
- Job search with filters for category, type, experience, pay, remote
- Candidate profiles with skills, experience and CV upload
- Applications with status tracking and withdrawal
- Employer company page, job management, kanban pipeline with private notes

## Demo accounts
Password for all: `password` (there are one-click buttons on the login page)

| Role | Email |
|------|-------|
| Job seeker | seeker@hireloop.test |
| Employer | employer@hireloop.test |

## Tech
- **Back end:** Node.js 22 with zero npm dependencies: a custom HTTP router, built-in `node:sqlite` database, scrypt password hashing, HMAC-signed tokens, role and ownership checks on every route
- **Front end:** vanilla JavaScript single-page app with hash routing and escaped HTML templates

## Run locally
```bash
node server.js          # http://localhost:3007
```
Requires Node.js 22.5+. The database (`data/app.db`) is created and filled with demo data on first start.

## Credits
Original code by [Ernest Kekeli Wemegah](https://keli-1.github.io), inspired by the features of job-portal projects. Photos from [Unsplash](https://unsplash.com).
