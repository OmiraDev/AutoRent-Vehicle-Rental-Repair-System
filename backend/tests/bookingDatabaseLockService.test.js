jest.mock("mongoose", () => ({
    connection: {
        readyState: 1,
        db: {
            collection: jest.fn()
        }
    }
}));

const mongoose = require("mongoose");

const {
    withDatabaseBookingLock,
    BookingLockBusyError
} = require("../services/bookingDatabaseLockService");

const vehicleId = "507f1f77bcf86cd799439012";

describe("Booking Database Lock Service", () => {
    let locks;
    let operation;
    let collection;

    beforeEach(() => {
        jest.resetAllMocks();

        locks = {
            insertOne: jest.fn().mockResolvedValue({
                acknowledged: true
            }),

            deleteOne: jest.fn().mockResolvedValue({
                deletedCount: 1
            })
        };

        collection = jest.fn().mockReturnValue(locks);

        mongoose.connection.readyState = 1;
        mongoose.connection.db = {
            collection
        };

        operation = jest.fn().mockResolvedValue("completed");
    });

    test("acquires and releases a database vehicle lock", async () => {
        const result = await withDatabaseBookingLock(
            vehicleId,
            operation
        );

        expect(result).toBe("completed");

        expect(collection).toHaveBeenCalledWith(
            "booking_vehicle_locks"
        );

        expect(locks.insertOne).toHaveBeenCalledTimes(1);
        expect(operation).toHaveBeenCalledTimes(1);
        expect(locks.deleteOne).toHaveBeenCalledTimes(1);

        const inserted = locks.insertOne.mock.calls[0][0];

        expect(inserted._id).toBe(vehicleId);
        expect(inserted.owner).toEqual(expect.any(String));
        expect(inserted.createdAt).toBeInstanceOf(Date);

        expect(locks.deleteOne).toHaveBeenCalledWith(
            {
                _id: vehicleId,
                owner: inserted.owner
            },
            {
                writeConcern: {
                    w: "majority",
                    j: true
                }
            }
        );
    });

    test("normalizes uppercase vehicle IDs", async () => {
        await withDatabaseBookingLock(
            vehicleId.toUpperCase(),
            operation
        );

        expect(
            locks.insertOne.mock.calls[0][0]._id
        ).toBe(vehicleId);
    });

    test("does not execute operation before acquiring lock", async () => {
        locks.insertOne.mockImplementation(async () => {
            expect(operation).not.toHaveBeenCalled();
        });

        await withDatabaseBookingLock(
            vehicleId,
            operation
        );

        expect(operation).toHaveBeenCalledTimes(1);
    });

    test("retries when another process owns the lock", async () => {
        locks.insertOne.mockRejectedValueOnce({
            code: 11000
        });

        await withDatabaseBookingLock(
            vehicleId,
            operation,
            {
                waitMs: 1000,
                retryMs: 1
            }
        );

        expect(locks.insertOne).toHaveBeenCalledTimes(2);
        expect(operation).toHaveBeenCalledTimes(1);
    });

    test("rejects a busy lock without executing operation", async () => {
        locks.insertOne.mockRejectedValue({
            code: 11000
        });

        await expect(
            withDatabaseBookingLock(
                vehicleId,
                operation,
                { waitMs: 0 }
            )
        ).rejects.toBeInstanceOf(BookingLockBusyError);

        expect(operation).not.toHaveBeenCalled();
        expect(locks.deleteOne).not.toHaveBeenCalled();
    });

    test("releases lock when operation fails", async () => {
        operation.mockRejectedValue(
            new Error("Operation failed")
        );

        await expect(
            withDatabaseBookingLock(vehicleId, operation)
        ).rejects.toThrow("Operation failed");

        expect(locks.deleteOne).toHaveBeenCalledTimes(1);
    });

    test("rejects unexpected database acquisition failure", async () => {
        locks.insertOne.mockRejectedValue(
            new Error("Database unavailable")
        );

        await expect(
            withDatabaseBookingLock(vehicleId, operation)
        ).rejects.toThrow("Database unavailable");

        expect(operation).not.toHaveBeenCalled();
        expect(locks.deleteOne).not.toHaveBeenCalled();
    });

    test("rejects when lock ownership is lost", async () => {
        locks.deleteOne.mockResolvedValue({
            deletedCount: 0
        });

        await expect(
            withDatabaseBookingLock(vehicleId, operation)
        ).rejects.toThrow(
            "Booking database lock ownership lost"
        );
    });

    test("reports lock release failure", async () => {
        locks.deleteOne.mockRejectedValue(
            new Error("Lock release failed")
        );

        await expect(
            withDatabaseBookingLock(vehicleId, operation)
        ).rejects.toThrow("Lock release failed");
    });

    test("rejects invalid vehicle ID", async () => {
        await expect(
            withDatabaseBookingLock("invalid-id", operation)
        ).rejects.toThrow("Invalid vehicle lock ID");

        expect(locks.insertOne).not.toHaveBeenCalled();
    });

    test("rejects invalid operation", async () => {
        await expect(
            withDatabaseBookingLock(vehicleId, null)
        ).rejects.toThrow(
            "Booking lock operation must be a function"
        );
    });

    test.each([
        { waitMs: -1 },
        { waitMs: 1.5 },
        { retryMs: 0 },
        { retryMs: -1 }
    ])("rejects invalid timing configuration %#", async options => {
        await expect(
            withDatabaseBookingLock(
                vehicleId,
                operation,
                options
            )
        ).rejects.toThrow("Invalid database lock timing");

        expect(operation).not.toHaveBeenCalled();
    });

    test("fails safely when MongoDB is disconnected", async () => {
        mongoose.connection.readyState = 0;

        await expect(
            withDatabaseBookingLock(vehicleId, operation)
        ).rejects.toThrow(
            "MongoDB connection required for booking lock"
        );

        expect(operation).not.toHaveBeenCalled();
        expect(locks.insertOne).not.toHaveBeenCalled();
    });

    test("rejects missing database connection", async () => {
        mongoose.connection.db = undefined;

        await expect(
            withDatabaseBookingLock(vehicleId, operation)
        ).rejects.toThrow(
            "MongoDB connection required for booking lock"
        );

        expect(operation).not.toHaveBeenCalled();
    });
});
