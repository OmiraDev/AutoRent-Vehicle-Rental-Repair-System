# AutoRent Payment Module Installation Guide

Owner: Member 05
Module: Payments, Billing and DevOps
Branch: feature/payment-management

## 1. System Requirements
| Software | Requirement |
|---|---|
| Git | Repository cloning and version control |
| Docker Desktop | Container management |
| Docker Compose | Multi-container application startup |
| Node.js | Version 24 for local development |
| npm | Dependency installation and testing |
| MongoDB | Version 8.0 through Docker |
| Visual Studio Code | Recommended development editor |

Docker Desktop must be running before starting the application.
## 2. Repository Setup
Clone the project repository:

```powershell
git clone https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System.git

cd AutoRent-Vehicle-Rental-Repair-System

git fetch origin

git switch feature/payment-management

git status -sb
```

Use the assigned feature branch for development.
Do not push directly to main or develop.
All integration changes require pull request review.
## 3. Environment Configuration
The repository provides an .env.example file containing
example environment settings.

| Variable | Purpose |
|---|---|
| PORT | Backend server port |
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Authentication signing secret |
| NODE_ENV | Application environment |

The development Docker Compose configuration supplies
PORT, MONGO_URI and NODE_ENV directly to the backend.

JWT configuration requires shared authentication integration.

Never commit actual passwords, JWT secrets or private
environment files to GitHub.
## 4. Docker Development Setup
Start Docker Desktop and open a terminal in the
repository root directory.

Build and start the development containers:

```powershell
docker compose up -d --build --wait
```

Check the container status:

```powershell
docker compose ps
```

Check backend logs:

```powershell
docker compose logs --tail 50 backend
```

Verify the MongoDB connection:

```powershell
docker compose exec -T mongodb mongosh --quiet --eval "db.adminCommand('ping')"
```

Stop the application:

```powershell
docker compose down
```

MongoDB data is retained in the mongo_data volume.

Do not use docker compose down -v unless intentional
database deletion is required.
## 5. Application Access
| Service | Address |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5000 |
| Health endpoint | http://localhost:5000/api/health |
| Payment API | http://localhost:5000/api/payments |

Verify backend availability:

```powershell
curl.exe -i http://localhost:5000/api/health
```

Verify unauthenticated payment access:

```powershell
curl.exe -i http://localhost:5000/api/payments/dashboard
```

Expected health response: HTTP 200.
Expected unauthenticated payment response: HTTP 401.

The complete payment interface requires shared application
routing and authentication integration.
## 6. Automated Testing
Run backend tests from the repository root:

```powershell
cd backend
npm ci
npm test
cd ..
```

Run frontend tests and static analysis:

```powershell
cd frontend
npm ci
node --test tests/*.test.mjs
npm run lint
npm run build
cd ..
```

Run MongoDB integration checks while Docker is running:

```powershell
docker compose exec -T backend node scripts/payment-integration.js
```

Previously verified regression results:

| Verification | Result |
|---|---|
| Backend tests | 153/153 passed |
| Frontend tests | 77/77 passed |
| MongoDB integration | 16/16 passed |
| Browser fixture checks | 15/15 passed |
| Total recorded checks | 261/261 passed |

Browser fixture checks are not equivalent to full
authenticated end-to-end application testing.
## 7. Production Deployment
Production Docker configuration is maintained separately
on the ci/pipeline-setup branch.

The production configuration includes:

- Multi-stage frontend Docker build.
- Nginx frontend hosting and API reverse proxy.
- Non-root backend container.
- Authenticated MongoDB connection.
- Persistent database storage.
- Environment-based secret configuration.
- Container health checks.

Local production container verification and manual
service recovery have been completed.

External deployment, HTTPS configuration, automated
deployment and rollback verification remain pending.

Refer to docs/ci-cd/setup-and-deployment.md on the
ci/pipeline-setup branch for further instructions.
## 8. Troubleshooting
| Problem | Recommended action |
|---|---|
| Docker daemon unavailable | Start Docker Desktop |
| Port already in use | Identify the conflicting service |
| Backend connection failure | Check backend and MongoDB logs |
| MongoDB unavailable | Verify container health and connection settings |
| HTTP 401 | Check authentication and shared JWT integration |
| HTTP 403 | Check user role and resource ownership |
| HTTP 409 | Check payment reference, balance or concurrent updates |
| Frontend build failure | Check dependencies and build output |
| Payment page unavailable | Verify shared routing integration |
| CI pipeline failure | Review the failed GitHub Actions step |

Do not delete database volumes, remove tests or force
dependency updates merely to resolve an error.
## 9. Current Integration Limitations
The payment module has been independently implemented
and regression-tested.

The following work remains pending:

- Shared JWT authentication integration.
- Shared frontend routing and navigation.
- Booking and rental monetary contract confirmation.
- Actual rental late fee integration.
- Authenticated WebSocket notifications.
- Multi-instance concurrency protection.
- Full authenticated end-to-end testing.
- External production deployment.

Independent module verification does not establish
completion of the entire integrated application.