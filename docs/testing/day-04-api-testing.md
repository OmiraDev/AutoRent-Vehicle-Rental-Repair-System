Day 04 – API Testing Report

1. Overview

This document records the API testing activities completed for the AutoRent Vehicle Rental and Repair System.

2. Database Connection

- Database: MongoDB Atlas
- Cluster: AutoRentCluster
- Connection Status: Successful
- Backend Server: Running on port 5000

3. API Testing Results

Test Case| Expected Result| Actual Result| Status
User Registration| Registration successful| Registration successful| Passed
User Login| JWT token generated| Login successful with JWT token| Passed
Get User Profile| User profile retrieved| User profile retrieved successfully| Passed
Duplicate Email Registration| Reject duplicate email| Email already registered| Passed

4. Automated Testing

Test framework: Jest

- Test Suites: 2 passed
- Tests: 5 passed
- Failed Tests: 0

Test files:

- "tests/auth.test.js"
- "tests/health.test.js"

5. Conclusion

The registration, login, JWT authentication, user profile retrieval, and duplicate email validation were successfully tested.

All automated backend tests passed successfully.