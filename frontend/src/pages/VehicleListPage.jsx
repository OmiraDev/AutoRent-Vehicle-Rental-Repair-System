import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import VehicleFormModal from "../components/VehicleFormModal";
import {
  createVehicle,
  deleteVehicle,
  getVehicles,
  updateVehicle,
} from "../services/vehicleService";

export default function VehicleListPage() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const [filters, setFilters] = useState({
    search: "",
    transmission: "",
    type: "",
    status: "",
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getVehicles(filters);
        if (active) {
          setVehicles(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to load vehicles.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [filters, reloadTick]);

  function handleFilterChange(e) {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function openAddModal() {
    setEditingVehicle(null);
    setModalOpen(true);
  }

  function openEditModal(vehicle) {
    setEditingVehicle(vehicle);
    setModalOpen(true);
  }

  async function handleFormSubmit(payload) {
    setSubmitting(true);
    try {
      if (editingVehicle?._id) {
        await updateVehicle(editingVehicle._id, payload);
      } else {
        await createVehicle(payload);
      }
      setModalOpen(false);
      setEditingVehicle(null);
      setReloadTick((t) => t + 1);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(vehicle) {
    const ok = window.confirm(
      `Delete ${vehicle.brand} ${vehicle.model} (${vehicle.registrationNumber})?`
    );
    if (!ok) return;
    try {
      await deleteVehicle(vehicle._id);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setError(err.message || "Failed to delete vehicle.");
    }
  }

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "24px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Vehicle Fleet</h1>
          <p style={{ margin: "4px 0 0", color: "#6b7280" }}>
            Search, filter, and manage AutoRent vehicles.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          style={{ padding: "10px 16px", cursor: "pointer" }}
        >
          + Add Vehicle
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr 1fr 1fr",
          gap: "10px",
          margin: "20px 0",
        }}
      >
        <input
          name="search"
          value={filters.search}
          onChange={handleFilterChange}
          placeholder="Search brand, model, or registration..."
          style={{ padding: "8px 12px" }}
        />
        <select
          name="transmission"
          value={filters.transmission}
          onChange={handleFilterChange}
          style={{ padding: "8px" }}
        >
          <option value="">All Transmissions</option>
          <option value="Automatic">Automatic</option>
          <option value="Manual">Manual</option>
        </select>
        <select
          name="type"
          value={filters.type}
          onChange={handleFilterChange}
          style={{ padding: "8px" }}
        >
          <option value="">All Types</option>
          <option value="Hatchback">Hatchback</option>
          <option value="Sedan">Sedan</option>
          <option value="SUV">SUV</option>
          <option value="Van">Van</option>
          <option value="Truck">Truck</option>
        </select>
        <select
          name="status"
          value={filters.status}
          onChange={handleFilterChange}
          style={{ padding: "8px" }}
        >
          <option value="">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Rented">Rented</option>
          <option value="Maintenance">Maintenance</option>
        </select>
      </div>

      {error && (
        <div
          style={{
            background: "#fee2e2",
            color: "#991b1b",
            padding: "12px",
            borderRadius: "8px",
            marginBottom: "16px",
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <p>Loading vehicles...</p>
      ) : vehicles.length === 0 ? (
        <p>No vehicles match the current filters.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e5e7eb", textAlign: "left" }}>
                <th style={{ padding: "10px" }}>Vehicle</th>
                <th style={{ padding: "10px" }}>Reg. No.</th>
                <th style={{ padding: "10px" }}>Type / Gear</th>
                <th style={{ padding: "10px" }}>Rate / Day</th>
                <th style={{ padding: "10px" }}>Mileage</th>
                <th style={{ padding: "10px" }}>Status</th>
                <th style={{ padding: "10px" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v._id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <td style={{ padding: "10px" }}>
                    <Link to={`/vehicles/${v._id}`}>
                      <strong>
                        {v.brand} {v.model}
                      </strong>{" "}
                      ({v.year})
                    </Link>
                  </td>
                  <td style={{ padding: "10px" }}>{v.registrationNumber}</td>
                  <td style={{ padding: "10px" }}>
                    {v.type} · {v.transmission}
                  </td>
                  <td style={{ padding: "10px" }}>
                    LKR {Number(v.dailyRate).toLocaleString()}
                  </td>
                  <td style={{ padding: "10px" }}>
                    {Number(v.mileage).toLocaleString()} km
                  </td>
                  <td style={{ padding: "10px" }}>{v.status}</td>
                  <td style={{ padding: "10px", display: "flex", gap: "8px" }}>
                    <button type="button" onClick={() => openEditModal(v)}>
                      Edit
                    </button>
                    <button type="button" onClick={() => handleDelete(v)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <VehicleFormModal
        key={modalOpen ? editingVehicle?._id || "new" : "closed"}
        isOpen={modalOpen}
        initialData={editingVehicle}
        onClose={() => {
          setModalOpen(false);
          setEditingVehicle(null);
        }}
        onSubmit={handleFormSubmit}
        submitting={submitting}
      />
    </div>
  );
}
