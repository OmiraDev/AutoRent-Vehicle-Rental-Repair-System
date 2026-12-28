const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const MAINTENANCE_URL = `${API_BASE}/maintenance`;

async function handleResponse(res) {
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        const message = data.message || `Request failed (${res.status})`;
        const error = new Error(message);
        error.status = res.status;
        error.errors = data.errors;
        throw error;
    }

    return data;
}

// Get all maintenance records
export async function getAllMaintenance() {
    const res = await fetch(MAINTENANCE_URL);
    return handleResponse(res);
}

// Get maintenance by ID
export async function getMaintenanceById(id) {
    const res = await fetch(`${MAINTENANCE_URL}/${id}`);
    return handleResponse(res);
}

// Create maintenance
export async function createMaintenance(payload) {
    const res = await fetch(MAINTENANCE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    return handleResponse(res);
}

// Update maintenance
export async function updateMaintenance(id, payload) {
    const res = await fetch(`${MAINTENANCE_URL}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    return handleResponse(res);
}

// Delete maintenance
export async function deleteMaintenance(id) {
    const res = await fetch(`${MAINTENANCE_URL}/${id}`, {
        method: "DELETE",
    });

    return handleResponse(res);
}

// Start maintenance
export async function startMaintenance(id) {
    const res = await fetch(`${MAINTENANCE_URL}/${id}/start`, {
        method: "PATCH",
    });

    return handleResponse(res);
}

// Complete maintenance
export async function completeMaintenance(id) {
    const res = await fetch(`${MAINTENANCE_URL}/${id}/complete`, {
        method: "PATCH",
    });

    return handleResponse(res);
}

// Cancel maintenance
export async function cancelMaintenance(id) {
    const res = await fetch(`${MAINTENANCE_URL}/${id}/cancel`, {
        method: "PATCH",
    });

    return handleResponse(res);
}