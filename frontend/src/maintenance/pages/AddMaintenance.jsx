import { useEffect, useState } from "react";
import { getVehicles } from "../../services/vehicleService";
import { createMaintenance } from "../../services/maintenanceService";

function AddMaintenance({ onBack }) {
  const [formData, setFormData] = useState({
    vehicleId: "",
    type: "",
    description: "",
    startDate: "",
    endDate: "",
    cost: "",
  });

  const [vehicles, setVehicles] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadVehicles = async () => {
      try {
        const response = await getVehicles();

        if (!ignore) {
          setVehicles(
            Array.isArray(response.data) ? response.data : []
          );
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load vehicles");
        }
      } finally {
        if (!ignore) {
          setLoadingVehicles(false);
        }
      }
    };

    loadVehicles();

    return () => {
      ignore = true;
    };
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (new Date(formData.endDate) <= new Date(formData.startDate)) {
      setError("End date must be after the start date.");
      return;
    }

    if (Number(formData.cost) < 0) {
      setError("Cost cannot be negative.");
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(formData.cost)) {
      setError("Cost can have a maximum of two decimal places.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...formData,
        cost: Number(formData.cost),
      };

      await createMaintenance(payload);

      alert("Maintenance record added successfully!");

      if (onBack) {
        onBack();
      }
    } catch (err) {
      setError(err.message || "Failed to add maintenance record.");
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "11px",
    marginTop: "8px",
    marginBottom: "18px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    boxSizing: "border-box",
    fontSize: "14px",
  };

  return (
    <div
      style={{
        padding: "30px",
        background: "#f4f6f9",
        minHeight: "100vh",
      }}
    >
      <button
        type="button"
        onClick={onBack}
        style={{
          padding: "10px 18px",
          background: "#64748b",
          color: "white",
          border: "none",
          borderRadius: "6px",
          cursor: "pointer",
          marginBottom: "20px",
        }}
      >
        ← Back to Dashboard
      </button>

      <h1 style={{ color: "#172554" }}>Add Maintenance Record</h1>

      <form
        onSubmit={handleSubmit}
        style={{
          background: "white",
          padding: "25px",
          borderRadius: "10px",
          maxWidth: "600px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
        }}
      >
        {error && (
          <p style={{ color: "#dc2626", marginBottom: "18px" }}>
            {error}
          </p>
        )}

        <label>Vehicle</label>
        <select
          style={inputStyle}
          name="vehicleId"
          value={formData.vehicleId}
          onChange={handleChange}
          required
          disabled={loadingVehicles}
        >
          <option value="">
            {loadingVehicles ? "Loading vehicles..." : "Select a vehicle"}
          </option>

          {vehicles.map((vehicle) => (
            <option key={vehicle._id} value={vehicle._id}>
              {vehicle.registrationNumber} - {vehicle.brand}{" "}
              {vehicle.model} ({vehicle.year}) - {vehicle.status}
            </option>
          ))}
        </select>

        {!loadingVehicles && vehicles.length === 0 && (
          <p style={{ color: "#64748b", fontSize: "13px", marginTop: "-12px" }}>
            No vehicles found.
          </p>
        )}

        <label>Maintenance Type</label>
        <input
          style={inputStyle}
          name="type"
          value={formData.type}
          onChange={handleChange}
          placeholder="e.g. Engine Repair"
          required
        />

        <label>Description</label>
        <textarea
          style={inputStyle}
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Enter maintenance details"
          rows="4"
          required
        />

        <label>Start Date</label>
        <input
          style={inputStyle}
          type="date"
          name="startDate"
          value={formData.startDate}
          onChange={handleChange}
          required
        />

        <label>End Date</label>
        <input
          style={inputStyle}
          type="date"
          name="endDate"
          value={formData.endDate}
          onChange={handleChange}
          min={formData.startDate}
          required
        />

        <label>Cost (LKR)</label>
        <input
          style={inputStyle}
          type="number"
          name="cost"
          value={formData.cost}
          onChange={handleChange}
          min="0"
          step="0.01"
          placeholder="Enter repair cost"
          required
        />

        <button
          type="submit"
          disabled={saving || loadingVehicles || vehicles.length === 0}
          style={{
            marginTop: "10px",
            padding: "12px 22px",
            background: saving ? "#94a3b8" : "#2563eb",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: saving ? "not-allowed" : "pointer",
            fontSize: "15px",
          }}
        >
          {saving ? "Saving..." : "Add Maintenance"}
        </button>
      </form>
    </div>
  );
}

export default AddMaintenance;