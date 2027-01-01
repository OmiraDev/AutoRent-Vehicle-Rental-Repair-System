const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const VEHICLES_URL = `${API_BASE}/vehicles`;

function buildHeaders(token) {
  const headers = { "Content-Type": "application/json" };
  const authToken = token || localStorage.getItem("token");
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  return headers;
}

async function parseResponse(res) {
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(payload.message || "Request failed");
    err.status = res.status;
    throw err;
  }
  return payload.data ?? payload;
}

export async function listVehicles(params = {}, token) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") qs.set(k, v);
  });
  const url = qs.toString() ? `${VEHICLES_URL}?${qs.toString()}` : VEHICLES_URL;
  const res = await fetch(url, { headers: buildHeaders(token) });
  return parseResponse(res);
}

export async function getVehicleById(id, token) {
  const res = await fetch(`${VEHICLES_URL}/${id}`, { headers: buildHeaders(token) });
  return parseResponse(res);
}

export async function createVehicle(data, token) {
  const res = await fetch(VEHICLES_URL, { method: "POST", headers: buildHeaders(token), body: JSON.stringify(data) });
  return parseResponse(res);
}

export async function updateVehicle(id, data, token) {
  const res = await fetch(`${VEHICLES_URL}/${id}`, { method: "PATCH", headers: buildHeaders(token), body: JSON.stringify(data) });
  return parseResponse(res);
}

export async function deleteVehicle(id, token) {
  const res = await fetch(`${VEHICLES_URL}/${id}`, { method: "DELETE", headers: buildHeaders(token) });
  if (res.status === 204) return true;
  return parseResponse(res);
}
