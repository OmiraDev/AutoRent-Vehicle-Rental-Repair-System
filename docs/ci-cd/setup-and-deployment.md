# AutoRent - Setup and Deployment Guide

## Current Verification - 2026-12-28

- Full audit and successful CI baseline: ef74a8e
- UI complexity refactor and local frontend verification: e1ad963

| Verification | Result |
|---|---|
| Backend automated tests | 146/146 passed |
| Backend test suites | 14/14 passed |
| Frontend automated tests | 77/77 passed |
| Browser fixture checks | 12/12 passed |
| MongoDB integration checks | 16/16 passed |
| Payment backend line coverage | 91.87% |
| Payment backend branch coverage | 86.26% |
| Payment backend function coverage | 100% |
| Frontend lint | Passed |
| Payment component build | Passed |
| Static complexity check | Passed after refactoring |

The backend totals include shared module tests.
Browser tests use controlled API fixtures.
MongoDB integration tests use isolated test data and identities.

The full local audit at ef74a8e recorded 18 passed checks,
zero failed checks and two review items.

The UI complexity review item was subsequently resolved
at e1ad963 and verified through frontend regression tests,
browser checks, lint and component compilation.

Backend development dependency findings remain documented
for team review. No forced dependency change was applied.

Verified GitHub Actions runs at ef74a8e:

- Push CI #118:
  https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52286573468

- Pull request CI #119:
  https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52286580069

Both runs completed successfully.

The workflow uploaded the payment-verification-evidence artifact.

CI verification of the later refactor must be checked
after it is pushed.

Shared JWT authentication, application routing, currency
agreement, WebSockets, production deployment, integrated
system testing and final assessment submissions remain pending.

Earlier verification records below are historical evidence.
See docs/testing/payment-final-verification.md for details.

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

No separate authentication system or additional demo
application is required.

## Git Workflow

- Work on feature/payment-management.
- Submit changes through a pull request to develop.
- Obtain reviewer approval before merging.
- Never commit secrets, node_modules or build output.

## Earlier Verification - 2026-12-28

Backend test commit: 38465f0

| Verification | Result |
|---|---|
| Backend test suites | 14 passed |
| Backend automated tests | 146 passed |
| Frontend automated tests | 62 passed |
| MongoDB integration checks | 16 passed |
| Combined automated tests | 208 passed |
| Combined test and integration checks | 224 passed |

Frontend and MongoDB results were verified at e40ece5.
Commit 38465f0 adds backend tests without changing
the application implementation.

### Payment Backend Coverage

| Metric | Previous | Latest |
|---|---|---|
| Statements | 84.98% | 91.89% |
| Branches | 79.39% | 86.26% |
| Functions | 100% | 100% |
| Lines | 84.68% | 91.87% |

Coverage applies to the selected payment controller,
dashboard controller, payment model, routes and service.
It does not represent the complete AutoRent application.

### Reproduce Coverage

Run from the repository root:

    npm --prefix backend test -- --coverage --collectCoverageFrom=controllers/paymentController.js --collectCoverageFrom=controllers/paymentDashboardController.js --collectCoverageFrom=services/paymentService.js --collectCoverageFrom=models/Payment.js --collectCoverageFrom=routes/paymentRoutes.js --coverageReporters=text --coverageReporters=json-summary --coverageReporters=html --coverageDirectory=coverage/payment

### Reproduce MongoDB Integration Tests

    docker compose up -d --build backend
    docker compose exec -T backend node scripts/payment-integration.js

The script uses a temporary isolated MongoDB database
and removes it after testing. Test identities are not
production JWT authentication.

### Verified GitHub Actions

Commit e40ece5:

- Push CI #112: https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52274249797
- Pull Request CI #113: https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52274259188

Both workflows passed, including Docker smoke tests
and automated MongoDB integration tests.

At the time of this historical entry, CI publication was pending. See the current verification section for newer successful runs.

### Dependency Security Audit

- Backend production dependencies: 0 reported vulnerabilities.
- Backend development dependencies: 18 moderate findings.
- Frontend production and development dependencies: 0 reported vulnerabilities.

The backend findings involve testing dependencies.
No forced dependency downgrade was performed.
The development Docker image still includes dev dependencies.

### Remaining Dependencies

- Shared JWT authentication.
- Shared frontend routing.
- Booking and rental currency agreement.
- Rental completion integration.
- Shared payment-recorded WebSocket notification.
- Authenticated browser testing and receipt printing.
- Removal of standalone preview after integration.
- Production deployment and final reviewed PR.

The booking lock protects concurrent payment creation,
editing and confirmation within one backend process.
Multiple backend instances require database-level or
shared concurrency control.
## Production Docker Verification - 2026-12-29
- Separate production Dockerfiles for frontend and backend.
- Nginx reverse proxy and production frontend build.
- Separate production MongoDB volume and restricted database user.
- Protected environment secrets and reusable environment template.
- Local runtime results: frontend 200, backend health 200, unauthorized payment access 401.
- Updated CI workflow with 21 steps; remote execution pending.
- GHCR publishing and external deployment awaiting team approval.
### Run Production Services

```powershell
docker compose --env-file .env.production -p autorent-prod -f docker-compose.prod.yml up -d --build --wait
```

## Local Production Recovery Verification - 2026-12-30

| Verification | Observed Result | Status |
|---|---|---|
| Container networking | All three services connected to the production network | PASS |
| MongoDB authentication | Unauthenticated collection access rejected | PASS |
| Persistent storage | Original database volume preserved | PASS |
| Record persistence | Temporary test record retained after MongoDB restart | PASS |
| Test data cleanup | Temporary collection removed; original collections preserved | PASS |
| Controlled backend failure | HTTP 502 returned by Nginx | PASS |
| Manual service recovery | Backend restored successfully with HTTP 200 | PASS |
| Frontend availability | HTTP 200 after recovery | PASS |
| Payment endpoint protection | Unauthenticated request rejected with HTTP 401 | PASS |
| Continuous integration | GitHub Actions pipeline #157 completed successfully | PASS |

### Remaining Verification

- External production deployment and HTTPS.
- Automatic service recovery and graceful shutdown.
- Deployment rollback verification.
- Team approval for registry publishing and deployment.

## Day 14 - Automatic Container Recovery Verification

Verification date: 2026-12-31

The production Compose configuration now applies
the `unless-stopped` restart policy to the backend,
frontend and MongoDB services.

| Verification | Observed result |
|---|---|
| Production Docker image builds | Passed |
| Production Compose startup | Passed |
| Backend automatic restart | Passed (0 to 1) |
| MongoDB automatic restart | Passed (0 to 1) |
| Frontend automatic restart | Passed (0 to 1) |
| Database connection after recovery | Passed |
| Original test record preservation | Passed |
| Frontend HTTP response | 200 |
| Backend health HTTP response | 200 |
| SPA fallback HTTP response | 200 |
| Unauthorized payment API response | 401 |
| Temporary resource cleanup | Passed |
| Original database volume preservation | Passed |

Testing was performed using an isolated local production
configuration based on commit 9c2e0de.

Controlled process termination verified automatic
container recovery without manual container restart.

The temporary database record remained available
after backend and MongoDB recovery.

### Limitations

- Restart policies recover exited container processes.
- Health checks alone do not trigger automatic restarts.
- Automatic stale database lock recovery is not implemented.
- External production deployment and automated CD
  remain pending team integration and hosting approval.

## Production Runtime Verification - 2027-01-02

| Verification | Result |
|---|---|
| Production Compose configuration | PASS |
| Backend and frontend image builds | PASS |
| MongoDB and backend health | PASS |
| Frontend HTTP status | 200 |
| Backend health API | PASS |
| Unauthorized payment API | 401 |
| Backend non-root execution | UID 1000 |
| Automatic backend recovery | PASS - restart count 0 to 1 |
| Temporary resource cleanup | PASS |
| GitHub Actions static validation | PASS - actionlint exit code 0 |

A separate production-runtime CI job was added to automate
production startup, security checks, recovery and cleanup.

Remote CI execution and external deployment remain pending.
Testing used isolated temporary resources.
