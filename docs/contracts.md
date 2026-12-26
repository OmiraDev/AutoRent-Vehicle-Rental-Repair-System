# AutoRent - Shared API Contracts

1. User Roles

The system has three user roles:

- Admin: Manages users, roles, account statuses and system operations.
- Staff: Manages vehicles, bookings, rentals, payments and maintenance according to assigned permissions.
- Customer: Registers, logs in, browses vehicles and manages their own bookings.

2. Authentication

- Users must log in using their registered email and password.
- Passwords must be hashed using bcrypt before storing them.
- Successful login returns a JWT access token.
- Protected API requests must include a valid JWT.
- The backend must verify the token before allowing access to protected resources.
- Public registration must create Customer accounts only.
- Logout must clear the client's authentication session/token.

3. Authorization Rules

- Admin can view and manage user accounts.
- Staff cannot change user roles or manage user accounts.
- Customers can view and update only their own profiles.
- Only Admin can change user roles and account statuses.
- Customers cannot access or modify another customer's private information.
- Every protected backend route must check user permissions.

4. User Data Fields

| Field | Description |
|---|---|
| name | User's full name |
| email | Unique email address |
| passwordHash | Hashed password |
| phone | Contact number |
| role | Admin, Staff or Customer |
| status | Active or Inactive |
| createdAt | Account creation date |

5. User API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register a customer |
| POST | /api/auth/login | Authenticate a user |
| GET | /api/users | Retrieve users (Admin only) |
| GET | /api/users/me | Retrieve own profile |
| PATCH | /api/users/me | Update own profile |
| GET | /api/users/:id | Retrieve a user (Admin only) |
| PATCH | /api/users/:id | Admin updates user |
| DELETE | /api/users/:id | Admin deletes or deactivates eligible user |

6. HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 204 | Successfully deleted |
| 400 | Invalid request data |
| 401 | Authentication required or invalid token |
| 403 | Permission denied |
| 404 | Resource not found |
| 409 | Duplicate or conflicting data |

7. Security Requirements

- Never store plain-text passwords.
- Never return passwordHash in API responses.
- Store JWT secrets in environment variables.
- Reject expired or invalid tokens.
- Validate user input on the backend.
- Prevent duplicate email registration.
- Do not expose internal error details or stack traces.

8. Team Agreement

These are the proposed initial contracts for the Users and Authentication module. Shared API conventions and permissions must be reviewed and agreed upon by all team members before integration.