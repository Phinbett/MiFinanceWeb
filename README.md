# Mi Finance

**A Personal Financial Management System**

Mi Finance is a personal finance management application built to help individuals manage their money, track financial activities, plan financial goals, and gain insights into their financial position.

Unlike conventional expense trackers, Mi Finance combines accounting principles with financial planning, providing a structured approach to managing money.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | ASP.NET Core 10 / C# |
| Frontend | React + TypeScript |
| Database | PostgreSQL |
| ORM | Entity Framework Core |
| Authentication | JWT Bearer Authentication |
| API Documentation | Swagger / OpenAPI |

## Core Features

- **Financial Accounts:** Manage assets, liabilities, income, expenses and equity accounts.
- **Transactions:** Record income, expenses, transfers and manual adjustments.
- **Financial Planning:** Create and manage savings goals, projects and financial obligations.
- **Money Allocation:** Allocate funds between accounts and track allocation history.
- **Loan Management:** Track loans, interest, repayments and adjustments.
- **Budgeting:** Set monthly spending limits and monitor budget utilization.
- **Notifications:** Receive in-app notifications for financial activities, security events and budget breaches.
- **Financial Reporting:** Generate net worth, income vs. expenses, cash flow and financial activity reports.

## Architecture & Design

![Mi Finance Architecture](docs/architecture/architecture.png)

Mi Finance follows a modular, domain-driven architecture organized around three primary domains:

- **Financial Domain:** Owns accounts, transactions, allocations, loans and ledger operations.
- **Planning Domain:** Manages goals, projects and obligations.
- **Platform Domain:** Handles authentication, authorization, notifications, settings and reporting.

### Financial Operations Engine

A central design decision is the Financial Operations Engine, which provides reusable financial operations across the application.

Rather than allowing individual modules to manipulate account balances directly, financial activities are delegated to shared operations responsible for:

- Business validation.
- Account balance updates.
- Ledger entries.
- Audit records.
- Financial consistency.

This centralization reduces duplicated business logic and ensures consistent handling of financial activities.

### Key Design Principles

- Money always resides within financial accounts.
- Financial plans represent the intended purpose of money, not ownership.
- Transactions and ledger records are immutable.
- Corrections are handled through reversals and adjustments.
- Financial operations are atomic and auditable.
- Reports derive from financial records.

## Project Structure

The solution consists of two primary applications:

```text
MiFinance/
├── MyFinanceApp/       # ASP.NET Core backend
├── MiFinanceWeb/       # React + TypeScript frontend
├── docs/               # Project documentation
└── README.md
```

## Getting Started

### Prerequisites

- .NET 10 SDK
- Node.js and npm
- PostgreSQL

### Backend

```bash
cd MyFinanceApp
dotnet restore
dotnet run
```

The API documentation is available through Swagger at:

```text
http://localhost:5299/swagger
```

Configure the PostgreSQL connection string and other application settings before running the backend.

### Frontend

```bash
cd MiFinanceWeb
npm install
npm run dev
```

Configure the frontend API base URL to point to the running backend.

## Current Implementation Status

The backend currently supports:

- JWT authentication, refresh token rotation and password recovery.
- Financial accounts and transactions.
- Financial plans, goals and projects.
- Allocations and reversals.
- Loan management and repayments.
- Monthly budgets.
- In-app notifications and notification preferences.
- Financial reporting.

Some planned capabilities are still under development, including recurring transaction scheduling, Daily Log API endpoints, general application settings and push notification delivery.

## Screenshots

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Accounts
![Accounts](docs/screenshots/accounts.png)

### Transactions
![Transactions](docs/screenshots/transactions.png)

### Transactions
![Budgets](docs/screenshots/budgets.png)

### Transactions
![Goals](docs/screenshots/goals.png)

### Transactions
![Notifications](docs/screenshots/notifications.png)

### Transactions
![Reports](docs/screenshots/reports.png)

### Transactions
![Login](docs/screenshots/login-register.png)

## Future Enhancements

Potential areas of expansion include:

- Multi-currency support.
- Investment management.
- Bank integrations.
- SACCO management.
- Business finance.
- Shared financial profiles.
- AI-assisted financial insights.

---

**Mi Finance — Understand your money. Plan its purpose. Track every move.**