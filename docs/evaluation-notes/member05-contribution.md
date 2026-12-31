# Member 05 - Individual Contribution Evidence

## Historical Verification - 2026-12-28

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

Project: AutoRent
Member: Thisen
Module: Payments and Billing
Shared responsibility: CI/CD and Docker
Branch: feature/payment-management

## Backend Contribution

- Payment model and validation.
- Payment CRUD endpoints.
- Advance and final payment eligibility.
- Payment confirmation and voiding.
- Booking balance calculation.
- Duplicate reference and overpayment prevention.
- Role-based payment authorization.
- Payment dashboard and receipt APIs.

## Frontend Contribution

- React payment management component.
- Payment entry and payment history.
- Search, filtering and balance summaries.
- Payment API service and action handlers.
- Printable receipt interface.
- Role-based UI controls.
- Loading, validation and error states.
- Dashboard response validation.

Original application routing and shared authentication
integration remain pending.

## CI/CD and Docker Contribution

- GitHub Actions pipeline maintenance.
- Locked dependency installation.
- Automated frontend and backend tests.
- ESLint and production build verification.
- Payment component build verification.
- Docker image builds.
- Docker service startup and runtime smoke tests.
- Docker cleanup and setup documentation.

Actual production deployment remains pending.

## Verified Testing Evidence

Earlier verified code commit: 690e9b7

| Category | Verified local result |
|---|---|
| Backend tests | 122 passed |
| Frontend tests | 62 passed |
| Total automated tests | 184 passed |
| MongoDB integration | Passed |
| ESLint | Passed |
| Docker runtime verification | Passed |

GitHub Push CI #108:
https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52270027324

GitHub Pull Request CI #109:
https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52270036363

Both workflow runs succeeded.

## Contribution Links

Feature branch:
https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/tree/feature/payment-management

Pull request:
https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/pull/8

## Supporting Documentation

- docs/testing/payment-integration.md
- docs/ci-cd/setup-and-deployment.md
- docs/requirements/payment-api.md
- docs/diagrams/payment-workflow.md

## Remaining Work

- Shared JWT authentication integration.
- Shared React Router and dashboard integration.
- Booking and rental currency agreement.
- Actual rental completion integration.
- Authenticated browser and receipt print verification.
- Removal of standalone payment preview.
- Production deployment and verification.
- Final screenshots, report evidence and reviewed PR.

## Final Evidence Checklist

- [x] Payment backend implementation
- [x] React payment component
- [x] Automated payment testing
- [x] MongoDB integration evidence
- [x] Successful GitHub Actions runs
- [x] Docker documentation
- [x] Payment API handoff documentation
- [x] Payment workflow diagrams
- [ ] Integrated application screenshots
- [ ] Final receipt print evidence
- [ ] Production deployment evidence
- [ ] Final reviewed and merged pull request

Actual effort, final assessment evidence and AI-use
declaration must be recorded accurately at submission.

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
## Planned vs Delivered Features

| Planned feature | Delivered outcome | Status |
|---|---|---|
| Payment CRUD | Payment creation, retrieval, editing and deletion | Completed |
| Payment lifecycle | Confirmation and voiding operations | Completed |
| Billing and balance | Integer-cent calculations and overpayment prevention | Completed |
| Payment security | Controller-level role and ownership checks | Independently verified |
| Payment interface | React forms, payment history and filtering | Implemented |
| Printable receipts | Receipt data and print layout | Fixture-tested |
| Database integration | MongoDB payment operations and test isolation | Verified |
| Automated testing | Backend, frontend and browser fixture tests | Completed |
| CI pipeline | Automated testing, audits and builds | Verified |
| Production Docker | Separate images and production Compose configuration | Locally verified |
| Shared JWT authentication | Integration with shared authentication | Pending |
| Application routing | Shared navigation and dashboard integration | Pending |
| WebSocket notifications | Authorized real-time payment events | Pending |
| Rental integration | Actual completion and late fee workflow | Pending |
| Production deployment | External hosting, HTTPS and automated deployment | Pending |
| Final acceptance testing | Integrated system testing and student UAT | Pending |

The payment module has been implemented and tested
independently. Shared integration and external deployment
are required before the full system can be considered complete.
## Latest Individual Contribution Summary

Member: Thisen (Member 05)

| Contribution area | Work completed |
|---|---|
| Backend development | Payment APIs, validation, billing and payment lifecycle operations |
| Frontend development | Payment interface, forms, history, filtering and printable receipts |
| Security | Role restrictions, ownership validation and overpayment prevention |
| Testing | Automated tests, browser fixtures and MongoDB integration checks |
| DevOps | CI workflow improvements and production Docker configuration |
| Reliability | Database persistence testing and manual service recovery verification |
| Documentation | Requirements, architecture, workflows, data models, design principles and installation guidance |

### Latest Verification Evidence

| Verification | Result |
|---|---|
| Backend tests | 153/153 passed |
| Frontend tests | 77/77 passed |
| MongoDB integration | 16/16 passed |
| Browser fixture checks | 15/15 passed |
| Total recorded checks | 261/261 passed |
| Payment backend line coverage | 92.50% |
| Payment backend branch coverage | 86.83% |
| Payment backend function coverage | 100% |
| Static analysis | Passed |
| CI pipeline #159 | Passed |

### Contribution Branches

- feature/payment-management
- ci/pipeline-setup

Shared module integration, external deployment and final
pull request review remain pending.
## Individual Effort Record

Estimated total effort: 25 hours.

Activities included requirements analysis, backend
development, frontend implementation, automated testing,
debugging, Docker configuration, CI verification and
technical documentation.

The recorded duration is an approximate estimate of
individual project effort.
## Generative AI Declaration

ChatGPT was used for technical explanations, coding and
configuration assistance, debugging, testing guidance,
and drafting technical documentation and diagrams.

The reported verification results are based on actual
test executions and observed application behaviour.

The use of generative AI will be disclosed in the official
signed declaration required by the PUSL3120 assessment brief.