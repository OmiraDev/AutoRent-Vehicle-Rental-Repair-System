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

JWT Security Rules

- JWT access tokens must be generated after successful login.
- Tokens must contain the authenticated user's ID and role.
- Tokens must have an expiry time.
- The backend must verify the JWT signature before allowing access to protected routes.
- Missing, malformed, invalid or expired tokens must be rejected.
- Requests with missing or invalid authentication must receive HTTP 401 Unauthorized.
- Authenticated users without the required permissions must receive HTTP 403 Forbidden.
- JWT secrets must be stored securely in environment variables.
- Logout must clear the authentication token from the client.

3. Role-Permission Matrix

Permission| Admin| Staff| Customer
View all users| Yes| No| No
Manage user accounts| Yes| No| No
Change user roles| Yes| No| No
Activate or deactivate accounts| Yes| No| No
View own profile| Yes| Yes| Yes
Update own profile| Yes| Yes| Yes
Manage vehicles| Yes| Yes| No
Manage bookings| Yes| Yes| Own bookings only
Manage rentals| Yes| Yes| No
Manage payments| Yes| Yes| Own payments only
Manage maintenance| Yes| Yes| No

Authorization Rules

- Only Admin can manage user accounts, roles and account statuses.
- Staff cannot manage user accounts or change user roles.
- Customers can access and update only their own profiles.
- Customers can manage only their own bookings and view their own payment information.
- Every protected backend route must verify user permissions.
- Public registration must create Customer accounts only.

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

## 9. Proposed API Response Format

### Successful Response

{
  "success": true,
  "message": "Request completed successfully",
  "data": {}
}

### Error Response

{
  "success": false,
  "message": "An error occurred",
  "error": "Error description"
}

### API Response Rules

- All modules should follow a consistent response structure.
- Successful requests should return an appropriate HTTP status code.
- Error responses should include a meaningful message.
- Validation errors should return HTTP 400.
- Authentication errors should return HTTP 401.
- Authorization errors should return HTTP 403.
- Resource not found errors should return HTTP 404.
- Duplicate or conflicting data should return HTTP 409.