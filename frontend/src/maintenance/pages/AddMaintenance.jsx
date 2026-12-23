import React, { useState } from "react";

function AddMaintenance() {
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

    console.log("Maintenance Details:", formData);
    alert("Maintenance record added successfully!");
  };

  return (
    <div style={{ padding: "30px", background: "#f4f6f9", minHeight: "100vh" }}>
      <h1>Add Maintenance Record</h1>

      <form
        onSubmit={handleSubmit}
        style={{
          background: "white",
          padding: "25px",
          borderRadius: "10px",
          maxWidth: "600px",
        }}
      >
        <label>Vehicle ID</label>
        <input name="vehicleId" value={formData.vehicleId} onChange={handleChange} required />

        <label>Maintenance Type</label>
        <input name="type" value={formData.type} onChange={handleChange} required />

        <label>Description</label>
        <textarea name="description" value={formData.description} onChange={handleChange} required />

        <label>Start Date</label>
        <input type="date" name="startDate" value={formData.startDate} onChange={handleChange} required />

        <label>End Date</label>
        <input type="date" name="endDate" value={formData.endDate} onChange={handleChange} required />

        <label>Cost (LKR)</label>
        <input type="number" name="cost" value={formData.cost} onChange={handleChange} min="0" required />

        <button type="submit" style={{ marginTop: "20px", padding: "10px 20px" }}>
          Add Maintenance
        </button>
      </form>
    </div>
  );
}

export default AddMaintenance;