import { useState } from "react";
import { updateMaintenance } from "../../services/maintenanceService";

function EditMaintenance({ onBack, maintenanceRecord, onUpdate }) {
  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toISOString().split("T")[0];
  };

  const [formData, setFormData] = useState({
    type: maintenanceRecord?.type || "",
    description: maintenanceRecord?.description || "",
    startDate: formatDate(maintenanceRecord?.startDate),
    endDate: formatDate(maintenanceRecord?.endDate),
    cost: maintenanceRecord?.cost ?? "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!maintenanceRecord?._id) {
      setError("Maintenance record ID is missing.");
      return;
    }

    if (!formData.type.trim() || !formData.description.trim()) {
      setError("Please fill in all required fields.");
      return;
    }

    if (
      !formData.startDate ||
      !formData.endDate ||
      new Date(formData.endDate) <= new Date(formData.startDate)
    ) {
      setError("End date must be after start date.");
      return;
    }

    if (
      formData.cost === "" ||
      !Number.isFinite(Number(formData.cost)) ||
      !/^\d+(\.\d{1,2})?$/.test(String(formData.cost)) ||
      Number(formData.cost) < 0
    ) {
      setError("Please enter a valid maintenance cost (up to two decimal places).");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        type: formData.type.trim(),
        description: formData.description.trim(),
        startDate: formData.startDate,
        endDate: formData.endDate,
        cost: Number(formData.cost),
      };

      await updateMaintenance(maintenanceRecord._id, payload);

      alert("Maintenance record updated successfully!");

      if (onUpdate) {
        await onUpdate();
      } else {
        onBack();
      }
    } catch (err) {
      setError(err.message || "Failed to update maintenance record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Edit Maintenance</h2>
          <p style={styles.subtitle}>
            Update existing vehicle maintenance information.
          </p>
        </div>

        <button style={styles.backButton} onClick={onBack}>
          Back to Dashboard
        </button>
      </div>

      <form style={styles.form} onSubmit={handleSubmit}>
        <div style={styles.grid}>
          <div style={styles.field}>
            <label style={styles.label}>Vehicle ID</label>
            <input
              style={styles.input}
              type="text"
              value={
                maintenanceRecord?.vehicleId?.registrationNumber ||
                maintenanceRecord?.vehicleId?._id ||
                maintenanceRecord?.vehicleId ||
                ""
              }
              disabled
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Maintenance Type</label>
            <select
              style={styles.input}
              name="type"
              value={formData.type}
              onChange={handleChange}
              required
            >
              <option value="">Select Maintenance Type</option>
              <option value="Oil Change">Oil Change</option>
              <option value="Engine Repair">Engine Repair</option>
              <option value="Brake Inspection">Brake Inspection</option>
              <option value="General Service">General Service</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Start Date</label>
            <input
              style={styles.input}
              type="date"
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
              required
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>End Date</label>
            <input
              style={styles.input}
              type="date"
              name="endDate"
              min={formData.startDate}
              value={formData.endDate}
              onChange={handleChange}
              required
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Maintenance Cost (Rs.)</label>
            <input
              style={styles.input}
              type="number"
              name="cost"
              min="0"
              step="0.01"
              value={formData.cost}
              onChange={handleChange}
              required
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Current Status</label>
            <input
              style={styles.input}
              type="text"
              value={maintenanceRecord?.status || ""}
              disabled
            />
          </div>

          <div style={{ ...styles.field, gridColumn: "1 / -1" }}>
            <label style={styles.label}>Description</label>
            <textarea
              style={styles.textarea}
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
              required
            />
          </div>
        </div>

        {error && <p style={styles.error}>{error}</p>}

        <div style={styles.actions}>
          <button
            type="button"
            style={styles.cancelButton}
            onClick={onBack}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            style={styles.updateButton}
            disabled={saving}
          >
            {saving ? "Updating..." : "Update Maintenance"}
          </button>
        </div>
      </form>
    </div>
  );
}

const styles = {
  container: {
    padding: "30px",
    backgroundColor: "#f8fafc",
    minHeight: "100vh",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "25px",
    flexWrap: "wrap",
    gap: "15px",
  },
  title: {
    fontSize: "26px",
    color: "#1e293b",
    marginBottom: "8px",
  },
  subtitle: {
    color: "#64748b",
    fontSize: "14px",
  },
  backButton: {
    padding: "10px 16px",
    backgroundColor: "#e2e8f0",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  form: {
    backgroundColor: "#ffffff",
    padding: "25px",
    borderRadius: "10px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "20px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  label: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#334155",
  },
  input: {
    padding: "11px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    fontSize: "14px",
  },
  textarea: {
    padding: "11px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    fontSize: "14px",
    resize: "vertical",
  },
  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "12px",
    marginTop: "25px",
  },
  cancelButton: {
    padding: "11px 18px",
    backgroundColor: "#e2e8f0",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  updateButton: {
    padding: "11px 18px",
    backgroundColor: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  error: {
    color: "#dc2626",
    marginTop: "15px",
  },
};

export default EditMaintenance;