# CARFlow — Angular 20 CAR Management System

A responsive Angular 20 standalone-component frontend for a Corrective Action Request (CAR) Management System.

## Features
- Responsive enterprise dashboard with KPI cards, status overview, severity analysis and recent activity
- CAR list with live search and status/severity filters
- CAR details with ownership, attachments, activity history and workflow status updates
- Four-step CAR creation wizard with validation
- Workflow stage overview
- Reports with plant/severity analysis and print-to-PDF export
- Team directory
- JSON seed data and browser `localStorage` persistence
- Angular Signals for reactive state; Angular Router and template-driven forms

## Run locally
Requirements: Node.js 20.19+ (or 22.12+) and npm.

```bash
npm install
npm start
```

Open `http://localhost:4200`.

## Build
```bash
npm run build
```

## Free deployment
GitHub Actions builds and deploys `main` to GitHub Pages at
`https://sandeepkumarvankayala-wq.github.io/car-management-angular20/`.
Check the repository's Actions tab for deployment status.

## Data
Initial records are in `src/app/data/cars.data.json`. The `CarService` loads this JSON and persists changes in browser localStorage under `carflow-records-v1`. Clear that key in browser storage to restore the sample records.

## Important
This is a frontend prototype. Authentication, role-based permissions, server APIs, real file uploads, notifications and database persistence are not connected. Demo records and profile media remain in each user's browser; GitHub Pages does not provide a backend. The help assistant uses local JSON guidance and is not connected to a live AI service. The reports' monthly trend is explicitly sample reporting data; connect it to your API for production use.
