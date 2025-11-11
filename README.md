# Personal Finance Tracker

A full stack personal finance tracker that lets you record income and expenses, generate monthly summaries, and visualize category spending. The backend is built with Node.js, Express, and MongoDB, while the frontend is a lightweight HTML, CSS, and vanilla JavaScript app that uses Chart.js for interactive graphs.

## Features

- Add income and expense transactions with categories, descriptions, and dates.
- See monthly totals for income, expenses, and net position.
- Visualize spending and earnings per category with interactive charts.
- Inspect monthly transaction history with quick delete actions.
- Seed the database with sample data for local testing.
- Secure authentication with username/password login and JWT-protected APIs.

## Project Structure

```
project/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── reportController.js
│   │   └── transactionController.js
│   ├── models/
│   │   └── Transaction.js
│   ├── routes/
│   │   ├── reportRoutes.js
│   │   └── transactionRoutes.js
│   ├── scripts/
│   │   └── seed.js
│   ├── utils/
│   │   └── dateUtils.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   │   ├── app.js
│   │   ├── index.html
│   │   └── styles.css
│   └── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+
- A running MongoDB instance (local or hosted)

### Backend setup

1. `cd backend`
2. `npm install`
3. Copy `.env.example` to `.env` and update `MONGO_URI`, `JWT_SECRET`, and `TOKEN_EXPIRES_IN` if needed.
4. (Optional) Seed sample data: `npm run seed` (creates a demo user `demo / password123`)
5. Start the API: `npm run dev`

The backend runs at `http://localhost:5000` by default.

### Frontend setup

1. Open a new terminal and `cd frontend`
2. `npm install`
3. Serve the static site: `npm start`

The frontend uses Lite Server and opens on `http://localhost:3000`. It expects the backend API at `http://localhost:5000`.

## API Overview

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| POST | `/api/auth/register` | Create a user (requires `username`, `password`, `confirmPassword`) |
| POST | `/api/auth/login` | Login and obtain a JWT |
| POST | `/api/transactions` | Create a new transaction (auth required) |
| GET | `/api/transactions?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` | List transactions (auth required) |
| DELETE | `/api/transactions/:id` | Delete a transaction (auth required) |
| GET | `/api/reports/monthly?year=YYYY&month=MM` | Monthly totals and chart data (auth required) |
| GET | `/api/reports/category?year=YYYY&month=MM` | Category totals (auth required, month optional) |

## Next Steps

- Add authentication to support multiple users.
- Introduce recurring transactions and budget targets.
- Export reports as CSV or PDF.
- Deploy the stack with environment-specific configurations.