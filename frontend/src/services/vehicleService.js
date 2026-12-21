const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const VEHICLES_URL = `${API_BASE}/vehicles`;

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

export async function getVehicles(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      query.set(key, value);
    }
  });
  const url = query.toString() ? `${VEHICLES_URL}?${query.toString()}` : VEHICLES_URL;
  const res = await fetch(url);
  return handleResponse(res);
}

export async function getVehicleById(id) {
  const res = await fetch(`${VEHICLES_URL}/${id}`);
  return handleResponse(res);
}

export async function createVehicle(payload) {
  const res = await fetch(VEHICLES_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function updateVehicle(id, payload) {
  const res = await fetch(`${VEHICLES_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function deleteVehicle(id) {
  const res = await fetch(`${VEHICLES_URL}/${id}`, {
    method: "DELETE",
  });
  return handleResponse(res);
}
