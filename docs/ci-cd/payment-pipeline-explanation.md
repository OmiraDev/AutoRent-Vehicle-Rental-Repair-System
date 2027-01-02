# AutoRent CI/CD Pipeline Explanation

Owner: Member 05
Responsibility: Payments, Billing and DevOps
CI branch: ci/pipeline-setup
Reviewed commit: 9c2e0de

## 1. Pipeline Purpose
The AutoRent CI pipeline automates software verification,
dependency security checks, application builds and Docker
container testing.

It helps identify integration problems before changes are
merged into shared branches and prepares the application
for future production deployment.
## 2. Workflow Triggers and Permissions
| Configuration | Description |
|---|---|
| Push | Runs verification when commits are pushed. |
| Pull Request | Checks proposed changes before merging. |
| Runner | Ubuntu-based GitHub Actions environment. |
| Node.js | Version 24. |
| Permissions | Read-only repository contents access. |

The current workflow performs continuous integration.
Automated production deployment remains pending.
## 3. Continuous Integration Stages
| Stage | Purpose |
|---|---|
| Environment setup | Checks out the repository and configures Node.js. |
| Dependency installation | Installs backend and frontend dependencies using npm ci. |
| Automated testing | Verifies backend and frontend functionality. |
| Security auditing | Checks production dependencies for vulnerabilities. |
| Browser testing | Verifies payment interface behaviour using controlled fixtures. |
| Static analysis | Checks frontend code quality using ESLint. |
| Application build | Verifies frontend and payment component compilation. |
| Docker build | Builds development and production container images. |
| Smoke testing | Checks application availability and unauthorized access. |
| Database integration | Verifies payment operations against MongoDB. |
| Cleanup | Stops development containers after verification. |
| Evidence collection | Uploads test results and coverage reports. |

The updated CI workflow contains 21 configured steps.
## 4. Pipeline Architecture Diagram
~~~mermaid
flowchart TD
    A[Git Push or Pull Request] --> B[GitHub Actions]
    B --> C[Checkout and Node.js Setup]
    C --> D[Backend Dependencies and Tests]
    D --> E[Frontend Dependencies]
    E --> F[Production Dependency Audits]
    F --> G[Frontend and Browser Tests]
    G --> H[Component Build, Lint and Frontend Build]
    H --> I[Development and Production Docker Builds]
    I --> J[Start Development Containers]
    J --> K[Docker Smoke Tests]
    K --> L[MongoDB Integration Tests]
    L --> M[Container Cleanup]
    M --> N[Upload Verification Evidence]
~~~

Failure logs are collected when verification fails.
Cleanup and evidence uploading are configured to run
regardless of the verification outcome.

Production image builds are verified by CI, while registry
publishing and external deployment remain pending.
## 5. Testing and Security Controls
- Jest tests verify backend functionality and payment rules.
- Frontend tests verify billing calculations and API interactions.
- Playwright browser fixtures verify payment interface behaviour.
- ESLint identifies frontend code quality issues.
- npm audit checks production dependencies for vulnerabilities.
- Docker smoke tests verify service availability.
- MongoDB integration tests verify payment operations using isolated test data.
- Unauthorized payment requests must return HTTP 401.

Shared JWT authentication and full authenticated
end-to-end testing remain pending.
## 6. Evidence and Artifact Management
The pipeline uploads verification evidence as a GitHub Actions artifact named payment-verification-evidence.

The artifact includes:

- Backend test results.
- Frontend test results.
- Browser fixture test results.
- MongoDB integration test results.
- Payment backend coverage reports.

Artifacts are retained for 30 days and support regression
analysis, debugging and project assessment.
## 7. Production Deployment Preparation
Production deployment preparation includes:

- Separate production Dockerfiles.
- Multi-stage frontend builds.
- Nginx hosting and API reverse proxy.
- Non-root backend execution.
- MongoDB authentication and restricted database access.
- Persistent database volumes.
- Environment-based secret management.
- Container health checks.

Production images have been built successfully.
Local persistence and manual recovery have also been verified.

Registry publishing, external hosting, HTTPS and automated
deployment remain pending team approval and implementation.
## 8. Verified Workflow Results
| Verification | Result |
|---|---|
| Production CI pipeline #157 | Passed |
| DevOps documentation pipeline #158 | Passed |
| Payment regression pipeline #159 | Passed |
| Production Docker image builds | Passed |
| Container networking | Passed |
| MongoDB authentication | Passed |
| Database record persistence | Passed |
| Controlled backend failure | HTTP 502 |
| Manual backend recovery | HTTP 200 |
| Unauthorized payment access | HTTP 401 |

Payment branch workflow evidence:

https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52630340084

These results demonstrate successful CI verification
and local production container testing.
## 9. Current Limitations
- Container registry publishing remains pending.
- External production deployment and HTTPS are not yet configured.
- Automated continuous deployment has not been implemented.
- Deployment rollback requires verification.
- Automatic service recovery and graceful shutdown require further testing.
- Shared authentication and full system integration remain pending.
- Backend development dependency findings require team review.

The current pipeline provides automated continuous
integration and production build verification.
Full continuous deployment remains future work.