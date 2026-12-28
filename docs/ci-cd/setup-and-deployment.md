# AutoRent - Setup and Deployment Guide

## Responsibility

- Member: 05
- Module: Payments and Billing
- Shared responsibility: GitHub, CI/CD and Docker
- Feature branch: feature/payment-management

## Prerequisites

- Git
- Node.js 24
- npm
- Docker Desktop with Docker Compose

## Local Application Setup

Run from the repository root:

    docker compose up -d --build --wait
    docker compose ps

## Application Services

| Service | Address |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000 |
| Backend health | http://localhost:5000/api/health |
| MongoDB | Internal Docker network |

MongoDB data is stored in the mongo_data volume.

## Runtime Verification

    curl.exe --fail http://localhost:5000/api/health
    curl.exe --fail http://localhost:5173/
    docker compose logs --tail=20 backend frontend

The payment dashboard must reject requests without
valid authentication with HTTP 401.

    curl.exe -i http://localhost:5000/api/payments/dashboard

## Stop Services

    docker compose down

Do not remove database volumes unless data deletion
is explicitly required and approved.

## Continuous Integration

GitHub Actions automatically performs:

- Locked dependency installation using npm ci.
- Backend automated tests.
- Frontend payment tests.
- Payment component compilation.
- ESLint validation.
- Frontend production build.
- Docker image builds.
- Docker service startup.
- Runtime and payment security smoke tests.
- Docker service cleanup.

## Verified CI Evidence

Commit: 98f6263

Both workflows completed successfully.

Push workflow #103:
https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52231346986

Pull request workflow #104:
https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52231353411

## Payment Testing Evidence

See docs/testing/payment-integration.md for automated
tests and isolated MongoDB integration results.

## Production Deployment Preparation

Before production deployment, the team must agree on:

- Hosting platform or deployment server.
- Production frontend and backend addresses.
- Production database configuration.
- Secure environment variables and JWT secrets.
- HTTPS and production CORS configuration.
- Deployment workflow, health verification and rollback.

The existing Docker Compose configuration is intended
for local development and CI verification. It uses the
Vite development server and local port bindings.

Production deployment has not yet been completed.

## Pending Shared Integration

- Shared JWT authentication.
- Shared React Router and payment navigation.
- Booking and rental currency agreement.
- Actual completed rental workflow.
- Authenticated browser verification.
- Standalone payment preview removal.

No separate authentication system or additional demo
application is required.

## Git Workflow

- Work on feature/payment-management.
- Submit changes through a pull request to develop.
- Obtain reviewer approval before merging.
- Never commit secrets, node_modules or build output.
