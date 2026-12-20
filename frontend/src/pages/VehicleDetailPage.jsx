import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import VehicleFormModal from "../components/VehicleFormModal";
import { deleteVehicle, getVehicleById, updateVehicle } from "../services/vehicleService";

export default function VehicleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function loadVehicle() {
    setLoading(true);
    setError("");
    try {
      const res = await getVehicleById(id);
      setVehicle(res.data || null);
    } catch (err) {
      setError(err.message || "Failed to load vehicle details.");
    } finally {
      setLoading(false);
    }
  }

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
    return () => { active = false; };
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
    return <div style={{ maxWidth: "820px", margin: "0 auto", padding: "24px" }}>Loading vehicle...</div>;
  }

  if (error || !vehicle) {
    return (
      <div style={{ maxWidth: "820px", margin: "0 auto", padding: "24px" }}>
        <p style={{ color: "#991b1b" }}>{error || "Vehicle not found."}</p>
        <Link to="/vehicles">Back to Fleet</Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "820px", margin: "0 auto", padding: "24px" }}>
      <div style={{ marginBottom: "16px" }}>
        <Link to="/vehicles">← Back to Vehicle Fleet</Link>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0 }}>{vehicle.brand} {vehicle.model} ({vehicle.year})</h1>
          <p style={{ margin: "4px 0 0", color: "#6b7280" }}>Registration: {vehicle.registrationNumber}</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button type="button" onClick={() => setEditOpen(true)} style={{ padding: "8px 14px" }}>
            Edit
          </button>
          <button type="button" onClick={handleDelete} style={{ padding: "8px 14px" }}>
            Delete
          </button>
        </div>
      </div>

      {vehicle.imageUrl && (
        <img
          src={vehicle.imageUrl}
          alt={`${vehicle.brand} ${vehicle.model}`}
          style={{ width: "100%", maxHeight: "340px", objectFit: "cover", borderRadius: "10px", marginTop: "16px" }}
        />
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginTop: "20px" }}>
        <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px" }}>
          <div style={{ fontSize: "12px", color: "#6b7280" }}>Type</div>
          <strong>{vehicle.type}</strong>
        </div>
        <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px" }}>
          <div style={{ fontSize: "12px", color: "#6b7280" }}>Transmission</div>
          <strong>{vehicle.transmission}</strong>
        </div>
        <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px" }}>
          <div style={{ fontSize: "12px", color: "#6b7280" }}>Daily Rate</div>
          <strong>LKR {Number(vehicle.dailyRate).toLocaleString()}</strong>
        </div>
        <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px" }}>
          <div style={{ fontSize: "12px", color: "#6b7280" }}>Mileage</div>
          <strong>{Number(vehicle.mileage).toLocaleString()} km</strong>
        </div>
        <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", padding: "12px" }}>
          <div style={{ fontSize: "12px", color: "#6b7280" }}>Status</div>
          <strong>{vehicle.status}</strong>
        </div>
      </div>

      <VehicleFormModal
        isOpen={editOpen}
        initialData={vehicle}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
        submitting={submitting}
      />
    </div>
  );
}
