import React, { useState } from "react";

function AddMaintenance({ onBack }) {
  const [formData, setFormData] = useState({
    vehicleId: "",
    type: "",
    description: "",
    startDate: "",
    endDate: "",
    cost: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (new Date(formData.endDate) < new Date(formData.startDate)) {
      alert("End date cannot be before start date!");
      return;
    }

    console.log("Maintenance Details:", formData);
    alert("Maintenance record added successfully!");

    setFormData({
      vehicleId: "",
      type: "",
      description: "",
      startDate: "",
      endDate: "",
      cost: "",
    });

    if (onBack) {
      onBack();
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
        <label>Vehicle ID</label>
        <input
          style={inputStyle}
          name="vehicleId"
          value={formData.vehicleId}
          onChange={handleChange}
          placeholder="Enter vehicle ID"
          required
        />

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
          placeholder="Enter repair cost"
          required
        />

        <button
          type="submit"
          style={{
            marginTop: "10px",
            padding: "12px 22px",
            background: "#2563eb",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "15px",
          }}
        >
          Add Maintenance
        </button>
      </form>
    </div>
  );
}

export default AddMaintenance;