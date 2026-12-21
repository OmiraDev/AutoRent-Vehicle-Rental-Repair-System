AutoRent – Role Permission Matrix

1. Purpose

This document defines the access permissions of Admin, Staff, and Customer roles in the AutoRent system.

2. Permission Matrix

Function| Admin| Staff| Customer
Register account| Yes| No| Yes
Login| Yes| Yes| Yes
Logout| Yes| Yes| Yes
View own profile| Yes| Yes| Yes
Update own profile| Yes| Yes| Yes
View all users| Yes| No| No
Create Staff accounts| Yes| No| No
Update user roles| Yes| No| No
Activate / Deactivate users| Yes| No| No
Delete users| Yes| No| No
Access Admin functions| Yes| No| No

3. Authorization Rules

1. Every protected API endpoint must verify the authentication token.
2. Only Admin users can access user management operations.
3. Customers can only view and update their own profiles.
4. Staff members cannot change user roles or account statuses.
5. Public registration must assign the Customer role automatically.
6. Users must not be able to grant themselves higher privileges.
7. Unauthorized requests must return HTTP 401 or 403 as appropriate.

4. Security Considerations

- Role authorization must be checked on the backend.
- Client-side route protection alone is insufficient.
- User ownership must be verified before profile updates.
- Admin-only actions must be restricted to authorized Admin accounts.