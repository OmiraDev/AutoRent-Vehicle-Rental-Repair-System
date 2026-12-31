function paymentAmountError(amount) {
    return !Number.isSafeInteger(amount) || amount <= 0
        ? "Invalid payment amount"
        : null;
}

function paymentUpdateError(changes) {
    const fields = Object.keys(changes || {});
    const allowed = ["amount", "method", "paymentType", "reference"];

    if (!fields.length ||
        fields.some(field => !allowed.includes(field))) {
        return "Invalid update fields";
    }

    return fields.includes("amount")
        ? paymentAmountError(changes.amount)
        : null;
}

function paymentVoidReasonError(reason) {
    if (typeof reason !== "string" ||
        reason.trim().length < 5 ||
        reason.trim().length > 500) {
        return "Provide a valid void reason";
    }

    return null;
}

module.exports = {
    paymentAmountError,
    paymentUpdateError,
    paymentVoidReasonError
};
