import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import VehicleFormModal from "../components/VehicleFormModal";
import {
  deleteVehicle,
  getVehicleById,
  updateVehicle,
} from "../services/vehicleService";

export default function VehicleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getVehicleById(id);
        if (active) setVehicle(res.data ?? res);
      } catch (err) {
        if (active) setError(err.message || "Failed to load vehicle.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleUpdate(payload) {
    setSubmitting(true);
    try {
      const res = await updateVehicle(id, payload);
      setVehicle(res.data || payload);
      setEditOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    const ok = window.confirm("Delete this vehicle permanently?");
    if (!ok) return;
    try {
      await deleteVehicle(id);
      navigate("/vehicles");
    } catch (err) {
      setError(err.message || "Failed to delete vehicle.");
    }
  }

  if (loading) {
    return <div style={{ padding: "24px" }}>Loading vehicle...</div>;
  }

  if (error && !vehicle) {
    return (
      <div style={{ padding: "24px" }}>
        <p style={{ color: "#991b1b" }}>{error}</p>
        <Link to="/vehicles">Back to Fleet</Link>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div style={{ padding: "24px" }}>
        <p>Vehicle not found.</p>
        <Link to="/vehicles">Back to Fleet</Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "24px" }}>
      <div style={{ marginBottom: "16px" }}>
        <Link to="/vehicles">← Back to Vehicle Fleet</Link>
      </div>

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
          <h1 style={{ margin: 0 }}>
            {vehicle.brand} {vehicle.model} ({vehicle.year})
          </h1>
          <p style={{ margin: "4px 0 0", color: "#6b7280" }}>
            Reg: {vehicle.registrationNumber} · Status: {vehicle.status}
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button" onClick={() => setEditOpen(true)}>
            Edit
          </button>
          <button type="button" onClick={handleDelete} disabled={submitting}>
            Delete
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: "#fee2e2",
            color: "#991b1b",
            padding: "12px",
            borderRadius: "8px",
            marginTop: "16px",
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          marginTop: "20px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "12px",
        }}
      >
        <div>
          <strong>Type:</strong> {vehicle.type}
        </div>
        <div>
          <strong>Transmission:</strong> {vehicle.transmission}
        </div>
        <div>
          <strong>Daily Rate:</strong> LKR{" "}
          {Number(vehicle.dailyRate).toLocaleString()}
        </div>
        <div>
          <strong>Mileage:</strong> {Number(vehicle.mileage).toLocaleString()} km
        </div>
      </div>

      <VehicleFormModal
        key={editOpen ? vehicle._id || "edit" : "closed"}
        isOpen={editOpen}
        initialData={vehicle}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
        submitting={submitting}
      />
    </div>
  );
}
