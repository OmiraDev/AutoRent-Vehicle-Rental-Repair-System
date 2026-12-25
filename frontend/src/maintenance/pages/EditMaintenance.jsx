import { useState } from "react";

function EditMaintenance({ onBack, maintenanceRecord, onUpdate }) {
  const [formData, setFormData] = useState({
    vehicleId: maintenanceRecord?.vehicleId || "VH001",
    type: maintenanceRecord?.type || "Oil Change",
    description: maintenanceRecord?.description || "",
    startDate: maintenanceRecord?.startDate || "2026-12-25",
    endDate: maintenanceRecord?.endDate || "2026-12-26",
    cost: maintenanceRecord?.cost || "",
    status: maintenanceRecord?.status || "Scheduled",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (new Date(formData.endDate) < new Date(formData.startDate)) {
      alert("End date cannot be before start date.");
      return;
    }

    if (Number(formData.cost) < 0 || formData.cost === "") {
      alert("Please enter a valid maintenance cost.");
      return;
    }

    if (onUpdate) {
      onUpdate(formData);
    } else {
      console.log("Updated Maintenance Details:", formData);
      alert("Maintenance details updated successfully!");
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
              name="vehicleId"
              value={formData.vehicleId}
              onChange={handleChange}
              required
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
            <label style={styles.label}>Status</label>
            <select
              style={styles.input}
              name="status"
              value={formData.status}
              onChange={handleChange}
              required
            >
              <option value="Scheduled">Scheduled</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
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

        <div style={styles.actions}>
          <button type="button" style={styles.cancelButton} onClick={onBack}>
            Cancel
          </button>

          <button type="submit" style={styles.updateButton}>
            Update Maintenance
          </button>
        </div>
      </form>

      <p style={styles.note}>
        Note: This form currently uses sample data and is not connected to the
        database.
      </p>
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
  note: {
    marginTop: "18px",
    color: "#94a3b8",
    fontSize: "12px",
  },
};

export default EditMaintenance;