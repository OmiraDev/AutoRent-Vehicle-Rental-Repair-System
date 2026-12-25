import {
  createPayment,
  updatePayment,
  deletePayment,
  confirmPayment,
  voidPayment
} from "../services/paymentService.js";

export async function executePaymentAction(
  operation,
  paymentId,
  data,
  token
) {
  if (!token) {
    throw new Error("Authentication required");
  }

  switch (operation) {
    case "Record":
      return createPayment({
        bookingId: data.bookingId,
        amount: data.amount,
        paymentType: data.paymentType,
        method: data.method,
        reference: data.reference
      }, token);

    case "Edit":
      return updatePayment(paymentId, data, token);

    case "Delete":
      return deletePayment(paymentId, token);

    case "Confirm":
      return confirmPayment(paymentId, token);

    case "Void":
      return voidPayment(
        paymentId,
        data.voidReason,
        token
      );

    default:
      throw new Error("Invalid payment operation");
  }
}