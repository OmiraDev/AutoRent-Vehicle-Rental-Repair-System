AutoRent – User Management Requirements

1. Introduction

This document describes the user management and authentication requirements of the AutoRent Vehicle Rental and Repair Management System.

The User Management module is responsible for user registration, authentication, profile management, and access control.

2. User Roles

The system supports three main user roles:

- Admin: Manages users, assigns roles, activates or deactivates accounts, and has administrative access.
- Staff: Accesses authorized operational features according to assigned permissions.
- Customer: Registers an account, logs in, and manages their own profile.

3. Functional Requirements

3.1 User Registration

- Users can register by providing their name, email, password, and phone number.
- The system must validate all required fields.
- Email addresses must be unique.
- Public registration must automatically assign the Customer role.
- Passwords must be securely hashed before storage.

3.2 User Login

- Registered users can log in using their email and password.
- The system must validate login credentials.
- Successful login must generate an authentication token.
- Invalid credentials must return an appropriate error message.

3.3 User Logout

- Users must be able to log out.
- The client must clear the stored authentication session or token.

3.4 Profile Management

- Authenticated users can view their own profile.
- Users can update permitted personal information.
- Customers and Staff cannot modify another user's profile.

3.5 User Management

- Admin can view registered users.
- Admin can create authorized Staff accounts.
- Admin can update user details.
- Admin can change user roles and account status.
- Admin can deactivate user accounts.
- Only Admin can delete user accounts, subject to related-record restrictions.

4. Non-Functional Requirements

- Passwords must be stored using secure password hashing.
- Protected endpoints must require valid authentication.
- Role-based authorization must be enforced on the backend.
- User information must be protected from unauthorized access.
- The system must validate inputs and handle errors appropriately.
- Password hashes must never be exposed through API responses.

5. Acceptance Criteria

- A user can register with valid information.
- Duplicate email registration is rejected.
- Users can log in with valid credentials.
- Invalid login attempts are rejected.
- Unauthenticated users cannot access protected endpoints.
- Customers cannot access Admin-only functions.
- Users cannot update another user's profile.
- Admin can manage user accounts and permissions.