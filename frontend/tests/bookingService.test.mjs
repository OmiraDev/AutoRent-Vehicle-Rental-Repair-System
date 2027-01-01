import test from "node:test";
import assert from "node:assert/strict";

import {
    getBookings,
    getBookingById,
    checkBookingAvailability,
    createBooking,
    updateBookingDates,
    updateBookingStatus,
    cancelBooking,
    deleteBooking
} from "../src/services/bookingService.js";

const BASE = "http://localhost:5000/api/bookings";
const ID = "507f1f77bcf86cd799439011";
const VEHICLE_ID = "507f1f77bcf86cd799439012";
const TOKEN = "test-token";

const dates = {
    startDate: "2028-01-10",
    endDate: "2028-01-15"
};

function mockResponse(t, body, status = 200) {
    return t.mock.method(
        globalThis,
        "fetch",
        async () => new globalThis.Response(
            JSON.stringify(body),
            {
                status,
                headers: {
                    "Content-Type": "application/json"
                }
            }
        )
    );
}

test("retrieves paginated bookings", async t => {
    const result = {
        success: true,
        data: [],
        pagination: {
            page: 2,
            limit: 10,
            hasNextPage: false
        }
    };

    const fetchMock = mockResponse(t, result);

    assert.deepEqual(
        await getBookings({ page: 2, limit: 10 }, TOKEN),
        result
    );

    const [url, options] = fetchMock.mock.calls[0].arguments;

    assert.equal(url, `${BASE}?page=2&limit=10`);
    assert.equal(options.method, "GET");
    assert.equal(options.headers.Authorization, `Bearer ${TOKEN}`);
    assert.equal(options.headers.Accept, "application/json");
});

test("uses default pagination", async t => {
    const fetchMock = mockResponse(t, {
        success: true,
        data: []
    });

    await getBookings(undefined, TOKEN);

    assert.equal(
        fetchMock.mock.calls[0].arguments[0],
        `${BASE}?page=1&limit=20`
    );
});

test("retrieves booking details", async t => {
    const result = {
        success: true,
        data: { _id: ID }
    };

    const fetchMock = mockResponse(t, result);

    assert.deepEqual(
        await getBookingById(ID, TOKEN),
        result
    );

    assert.equal(
        fetchMock.mock.calls[0].arguments[0],
        `${BASE}/${ID}`
    );
});

test("checks vehicle availability and pricing", async t => {
    const result = {
        success: true,
        data: {
            available: true,
            durationDays: 5,
            dailyRate: 5000,
            estimatedCost: 25000,
            currency: "LKR"
        }
    };

    const fetchMock = mockResponse(t, result);

    assert.deepEqual(
        await checkBookingAvailability({
            vehicleId: VEHICLE_ID,
            ...dates
        }, TOKEN),
        result
    );

    const url = new globalThis.URL(
        fetchMock.mock.calls[0].arguments[0]
    );

    assert.equal(url.pathname, "/api/bookings/availability");
    assert.equal(url.searchParams.get("vehicleId"), VEHICLE_ID);
    assert.equal(url.searchParams.get("startDate"), dates.startDate);
    assert.equal(url.searchParams.get("endDate"), dates.endDate);
});

test("handles unavailable vehicles", async t => {
    const result = {
        success: true,
        data: {
            available: false,
            reason: "Vehicle unavailable"
        }
    };

    mockResponse(t, result);

    assert.deepEqual(
        await checkBookingAvailability({
            vehicleId: VEHICLE_ID,
            ...dates
        }, TOKEN),
        result
    );
});

test("creates a booking using permitted fields only", async t => {
    const fetchMock = mockResponse(t, {
        success: true,
        data: { _id: ID }
    }, 201);

    await createBooking({
        vehicleId: VEHICLE_ID,
        ...dates,
        totalAmount: 1,
        dailyRate: 1,
        status: "Approved",
        customerId: ID
    }, TOKEN);

    const [url, options] = fetchMock.mock.calls[0].arguments;

    assert.equal(url, BASE);
    assert.equal(options.method, "POST");
    assert.equal(options.headers["Content-Type"], "application/json");

    assert.deepEqual(JSON.parse(options.body), {
        vehicleId: VEHICLE_ID,
        ...dates
    });
});

test("updates booking dates without unauthorized fields", async t => {
    const fetchMock = mockResponse(t, {
        success: true
    });

    await updateBookingDates(ID, {
        ...dates,
        totalAmount: 1,
        status: "Approved"
    }, TOKEN);

    const [url, options] = fetchMock.mock.calls[0].arguments;

    assert.equal(url, `${BASE}/${ID}`);
    assert.equal(options.method, "PATCH");
    assert.deepEqual(JSON.parse(options.body), dates);
});

for (const status of ["Approved", "Rejected", "Cancelled"]) {
    test(`updates booking status to ${status}`, async t => {
        const fetchMock = mockResponse(t, {
            success: true
        });

        await updateBookingStatus(ID, status, TOKEN);

        const [url, options] = fetchMock.mock.calls[0].arguments;

        assert.equal(url, `${BASE}/${ID}/status`);
        assert.equal(options.method, "PATCH");
        assert.deepEqual(JSON.parse(options.body), { status });
    });
}

test("cancels a booking", async t => {
    const fetchMock = mockResponse(t, {
        success: true
    });

    await cancelBooking(ID, TOKEN);

    const [url, options] = fetchMock.mock.calls[0].arguments;

    assert.equal(url, `${BASE}/${ID}/status`);
    assert.equal(options.method, "PATCH");

    assert.deepEqual(JSON.parse(options.body), {
        status: "Cancelled"
    });
});

test("deletes an eligible booking", async t => {
    const fetchMock = mockResponse(t, {
        success: true
    });

    await deleteBooking(ID, TOKEN);

    const [url, options] = fetchMock.mock.calls[0].arguments;

    assert.equal(url, `${BASE}/${ID}`);
    assert.equal(options.method, "DELETE");
    assert.equal(options.body, undefined);
});

test("handles successful deletion with HTTP 204", async t => {
    t.mock.method(
        globalThis,
        "fetch",
        async () => new globalThis.Response(null, {
            status: 204
        })
    );

    assert.equal(await deleteBooking(ID, TOKEN), null);
});

test("rejects invalid booking ID without an API request", async t => {
    const fetchMock = mockResponse(t, { success: true });

    await assert.rejects(
        getBookingById("invalid", TOKEN),
        /Invalid booking ID/
    );

    assert.equal(fetchMock.mock.calls.length, 0);
});

test("rejects invalid booking status without an API request", async t => {
    const fetchMock = mockResponse(t, { success: true });

    await assert.rejects(
        updateBookingStatus(ID, "Unknown", TOKEN),
        /Invalid booking status/
    );

    assert.equal(fetchMock.mock.calls.length, 0);
});

for (const token of [undefined, null, "", "   "]) {
    test(`rejects missing authentication: ${String(token)}`, async t => {
        const fetchMock = mockResponse(t, { success: true });

        await assert.rejects(
            getBookings({}, token),
            {
                message: "Authentication required",
                status: 401
            }
        );

        assert.equal(fetchMock.mock.calls.length, 0);
    });
}

for (const status of [400, 401, 403, 404, 409, 503]) {
    test(`preserves HTTP ${status} API errors`, async t => {
        mockResponse(t, {
            success: false,
            message: "Request rejected",
            errors: ["Example validation error"]
        }, status);

        await assert.rejects(
            getBookings({}, TOKEN),
            error => {
                assert.equal(error.status, status);
                assert.equal(error.message, "Request rejected");

                assert.deepEqual(error.errors, [
                    "Example validation error"
                ]);

                return true;
            }
        );
    });
}

test("rejects unsuccessful API response with HTTP 200", async t => {
    mockResponse(t, {
        success: false,
        message: "Operation unsuccessful"
    });

    await assert.rejects(
        getBookings({}, TOKEN),
        /Operation unsuccessful/
    );
});

test("handles malformed JSON responses", async t => {
    t.mock.method(
        globalThis,
        "fetch",
        async () => new globalThis.Response(
            "Invalid JSON",
            { status: 200 }
        )
    );

    await assert.rejects(
        getBookings({}, TOKEN),
        /Booking request failed/
    );
});

test("propagates network errors", async t => {
    t.mock.method(
        globalThis,
        "fetch",
        async () => {
            throw new TypeError("Network failure");
        }
    );

    await assert.rejects(
        getBookings({}, TOKEN),
        /Network failure/
    );
});

test("supports request cancellation signals", async t => {
    const controller = new globalThis.AbortController();

    const fetchMock = mockResponse(t, {
        success: true,
        data: []
    });

    await getBookings({}, TOKEN, controller.signal);

    assert.equal(
        fetchMock.mock.calls[0].arguments[1].signal,
        controller.signal
    );
});
