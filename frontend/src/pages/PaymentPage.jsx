import { getPaymentDashboard, getPaymentReceipt } from "../services/paymentService.js";
import { useCallback, useEffect, useState } from "react";
import Payments from "../payments/Payments.jsx";
import { executePaymentAction } from "../payments/paymentActions.js";

function PaymentWorkspace({
  token,
  role,
  loadPaymentData
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const loadReceipt = useCallback(
    (bookingId) => getPaymentReceipt(bookingId, token),
    [token]
  );

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const result = await loadPaymentData(token);

        if (!Array.isArray(result?.bookings) ||
            !Array.isArray(result?.records)) {
          throw new Error("Invalid payment data received.");
        }

        if (active) {
          setData(result);
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to load payments."
          );
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [token, loadPaymentData, retry]);

  async function handlePaymentAction(
    operation,
    paymentId,
    payload
  ) {
    if (!["Admin", "Staff"].includes(role)) {
      throw new Error("Access denied.");
    }

    if (operation === "Delete" && role !== "Admin") {
      throw new Error("Admin access required.");
    }

    await executePaymentAction(
      operation,
      paymentId,
      payload,
      token
    );

    try {
      const updated = await loadPaymentData(token);

      if (!Array.isArray(updated?.bookings) ||
          !Array.isArray(updated?.records)) {
        throw new Error("Invalid payment data.");
      }

      setData(updated);
    } catch {
      setError(
        "Payment saved. Reload to see the latest records."
      );
    }
  }

  if (error) {
    return (
      <section className="ar-pay">
        <p role="alert">{error}</p>

        <button
          type="button"
          className="btn primary"
          onClick={() => {
            setError("");
            setData(null);
            setRetry((value) => value + 1);
          }}
        >
          Reload payments
        </button>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="ar-pay">
        <p role="status">Loading payments...</p>
      </section>
    );
  }

  return (
    <Payments
      role={role}
      bookings={data.bookings}
      records={data.records}
      onAction={handlePaymentAction}
      loadReceipt={loadReceipt}
    />
  );
}

export default function PaymentPage({
  token,
  role,
  loadPaymentData = getPaymentDashboard
}) {
  if (!token) {
    return (
      <section className="ar-pay">
        <p role="alert">
          Please sign in to access payments.
        </p>
      </section>
    );
  }

  if (!["Admin", "Staff", "Customer"].includes(role)) {
    return <p role="alert">Access denied.</p>;
  }

  if (typeof loadPaymentData !== "function") {
    return (
      <p role="alert">
        Payment data service is unavailable.
      </p>
    );
  }

  return (
    <PaymentWorkspace
      key={token + role}
      token={token}
      role={role}
      loadPaymentData={loadPaymentData}
    />
  );
}