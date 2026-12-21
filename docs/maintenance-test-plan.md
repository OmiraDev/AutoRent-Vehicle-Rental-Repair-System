# Repair & Maintenance Module – Test Plan

## 1. Module Overview
This module manages vehicle repairs and scheduled maintenance activities in the AutoRent system.

## 2. Maintenance Statuses
- Scheduled
- In Progress
- Completed
- Cancelled

## 3. Business Rules
1. Only authorized staff/admin users can schedule maintenance.
2. Each maintenance record must be linked to a valid vehicle.
3. Start date and end date are required.
4. End date must be after the start date.
5. Maintenance cost cannot be negative.
6. A vehicle cannot have overlapping maintenance schedules.
7. Completed maintenance records must be preserved.
8. Only administrators can delete erroneous, unstarted maintenance records.

## 4. Validation Rules
- Vehicle ID must be valid.
- Maintenance type is required.
- Description is required.
- Start date and end date must be valid.
- End date must be after start date.
- Cost must be zero or a positive number.
- Conflicting schedules must be rejected.

## 5. Test Cases

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| MT01 | Create valid maintenance | Record created |
| MT02 | Enter invalid vehicle ID | Validation error |
| MT03 | Enter negative cost | Validation error |
| MT04 | End date before start date | Validation error |
| MT05 | Create overlapping maintenance | Conflict error |
| MT06 | Complete maintenance | Status becomes Completed |
| MT07 | Cancel maintenance | Status becomes Cancelled |
| MT08 | Unauthorized deletion | Access denied |

## 6. API Requirements
Base route: `/api/maintenance`

- Create maintenance
- View maintenance records
- Update maintenance
- Delete permitted records
- Start maintenance
- Complete maintenance
- Cancel maintenance

## 7. Maintenance Data Fields

Each maintenance record will contain the following fields:

| Field | Description |
|---|---|
| vehicleId | Reference to the related vehicle |
| type | Type of repair or maintenance |
| description | Details about the maintenance |
| startDate | Scheduled maintenance start date |
| endDate | Expected maintenance end date |
| completedAt | Actual maintenance completion date |
| cost | Maintenance cost |
| status | Current maintenance status |

## 8. Date Validation

- Start date must be a valid date.
- End date must be a valid date.
- End date must be after the start date.
- Maintenance periods must not overlap.
- The team must follow one agreed date and timezone format.

## 9. Maintenance Status Transition Rules

The maintenance module uses four statuses:

- Scheduled
- In Progress
- Completed
- Cancelled

Proposed status transitions:

| Current Status | Allowed Next Status |
|---|---|
| Scheduled | In Progress, Cancelled |
| In Progress | Completed, Cancelled |
| Completed | No further changes |
| Cancelled | No further changes |

Status transitions must be validated by the backend.

Completed and Cancelled records must be preserved in the system.


## 10. Vehicle Availability Rules

1. When maintenance starts, the vehicle status should be updated to Maintenance.
2. A vehicle with an active maintenance schedule must not be assigned to a conflicting rental.
3. The system must check existing bookings and rentals before scheduling maintenance.
4. When maintenance is completed or cancelled, the vehicle's availability must be checked.
5. The system must not automatically mark every vehicle as Available.
6. Vehicle status updates must be handled through the vehicle management service.
7. All availability restrictions must be enforced by the backend.


## 11. API Error Responses

The maintenance API should use consistent HTTP status codes.

| HTTP Status | Description | Example |
|---|---|---|
| 200 | Successful request | Maintenance updated |
| 201 | Resource created | Maintenance scheduled |
| 204 | Successful deletion | Maintenance deleted |
| 400 | Bad request | Invalid date or negative cost |
| 401 | Unauthorized | User is not logged in |
| 403 | Forbidden | User does not have permission |
| 404 | Not found | Maintenance or vehicle not found |
| 409 | Conflict | Overlapping maintenance schedule |

Additional Requirements:

- Error messages should be clear and understandable.
- The API must not expose internal stack traces.
- All errors should follow the team's agreed API response format.

## 12. Additional Test Cases – Day 3

| Test ID | Test Scenario | Expected Result | Priority |
|---|---|---|---|
| MT09 | Create maintenance without required fields | Validation error displayed | High |
| MT10 | View all maintenance records | Maintenance records displayed | High |
| MT11 | Update maintenance details | Record updated successfully | High |
| MT12 | Delete an unstarted maintenance record as admin | Record deleted successfully | Medium |
| MT13 | Delete a completed maintenance record | Deletion rejected | High |
| MT14 | Start a scheduled maintenance | Status changes to In Progress | High |
| MT15 | Complete an ongoing maintenance | Status changes to Completed | High |
| MT16 | Access maintenance API without authentication | 401 Unauthorized response | High |
| MT17 | Access restricted maintenance action without permission | 403 Forbidden response | High |
| MT18 | Complete maintenance with conflicting vehicle activity | Vehicle availability checked before update | High |

## 13. Test Execution Approach

1. Verify maintenance input validations.
2. Test maintenance CRUD operations.
3. Test maintenance status transitions.
4. Verify user permissions.
5. Test overlapping maintenance schedules.
6. Verify vehicle availability updates.
7. Record actual results and report failed test cases.

Note: Actual test results must be recorded after executing the tests.


## 14. Maintenance Module Integration Requirements

### 14.1 Vehicle Module Integration
- Each maintenance record must reference a valid vehicle using vehicleId.
- Vehicle information should be retrieved from the Vehicle module.
- Vehicle status should change to Maintenance when a repair starts.
- Vehicle availability should be checked when maintenance is completed or cancelled.

### 14.2 Rental Module Integration
- The system must check active rentals before scheduling maintenance.
- Vehicles currently rented must not be assigned conflicting maintenance schedules.
- Rental and maintenance dates must be checked to prevent conflicts.

### 14.3 Booking Module Integration
- Maintenance schedules must be checked before approving vehicle bookings.
- A vehicle scheduled for maintenance must not be approved for conflicting bookings.

### 14.4 Backend Integration
- Maintenance operations must use the agreed API routes.
- Backend validation must enforce all maintenance business rules.
- API responses must follow the common team response format.

### 14.5 Integration Testing
- Verify that maintenance records correctly reference vehicles.
- Verify vehicle status updates.
- Verify rental and booking conflict prevention.
- Verify maintenance completion and cancellation.
- Record integration issues for further investigation.

Note: Integration tests should be executed after the related modules and APIs are available.