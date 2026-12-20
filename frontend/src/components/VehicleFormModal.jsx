import { useEffect, useState } from "react";

const INITIAL_FORM = {
  registrationNumber: "",
  brand: "",
  model: "",
  year: new Date().getFullYear(),
  type: "Hatchback",
  transmission: "Automatic",
  dailyRate: "",
  mileage: "",
  status: "Available",
  imageUrl: "",
};

export default function VehicleFormModal({ isOpen, initialData, onClose, onSubmit, submitting }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialData) {
      setForm({
        registrationNumber: initialData.registrationNumber || "",
        brand: initialData.brand || "",
        model: initialData.model || "",
        year: initialData.year || new Date().getFullYear(),
        type: initialData.type || "Hatchback",
        transmission: initialData.transmission || "Automatic",
        dailyRate: initialData.dailyRate ?? "",
        mileage: initialData.mileage ?? "",
        status: initialData.status || "Available",
        imageUrl: initialData.imageUrl || "",
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setError("");
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const payload = {
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      brand: form.brand.trim(),
      model: form.model.trim(),
      year: Number(form.year),
      type: form.type,
      transmission: form.transmission,
      dailyRate: Number(form.dailyRate),
      mileage: Number(form.mileage),
      status: form.status,
      imageUrl: form.imageUrl.trim(),
    };

    if (!payload.registrationNumber || !payload.brand || !payload.model) {
      setError("Registration number, brand, and model are required.");
      return;
    }
    if (Number.isNaN(payload.dailyRate) || payload.dailyRate <= 0) {
      setError("Daily rate must be greater than 0.");
      return;
    }
    if (Number.isNaN(payload.mileage) || payload.mileage < 0) {
      setError("Mileage cannot be negative.");
      return;
    }

    try {
      await onSubmit(payload);
    } catch (err) {
      const details = Array.isArray(err.errors) ? err.errors.join(", ") : "";
      setError(details ? `${err.message}: ${details}` : err.message || "Failed to save vehicle.");
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#fff",
          color: "#111827",
          borderRadius: "10px",
          width: "100%",
          maxWidth: "560px",
          padding: "24px",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <h2 style={{ marginTop: 0 }}>
          {initialData ? "Edit Vehicle" : "Add New Vehicle"}
        </h2>

        {error && (
          <div style={{ background: "#fee2e2", color: "#991b1b", padding: "10px 12px", borderRadius: "6px", marginBottom: "12px" }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "12px" }}>
          <label>
            Registration Number
            <input
              name="registrationNumber"
              value={form.registrationNumber}
              onChange={handleChange}
              placeholder="WP-CAA-1234"
              required
              style={{ width: "100%", padding: "8px", marginTop: "4px" }}
            />
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <label>
              Brand
              <input
                name="brand"
                value={form.brand}
                onChange={handleChange}
                placeholder="Toyota"
                required
                style={{ width: "100%", padding: "8px", marginTop: "4px" }}
              />
            </label>
            <label>
              Model
              <input
                name="model"
                value={form.model}
                onChange={handleChange}
                placeholder="Aqua"
                required
                style={{ width: "100%", padding: "8px", marginTop: "4px" }}
              />
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
            <label>
              Year
              <input
                type="number"
                name="year"
                value={form.year}
                onChange={handleChange}
                min="1980"
                max="2030"
                required
                style={{ width: "100%", padding: "8px", marginTop: "4px" }}
              />
            </label>
            <label>
              Type
              <select name="type" value={form.type} onChange={handleChange} style={{ width: "100%", padding: "8px", marginTop: "4px" }}>
                <option value="Hatchback">Hatchback</option>
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="Van">Van</option>
                <option value="Truck">Truck</option>
              </select>
            </label>
            <label>
              Transmission
              <select name="transmission" value={form.transmission} onChange={handleChange} style={{ width: "100%", padding: "8px", marginTop: "4px" }}>
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
              </select>
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
            <label>
              Daily Rate (LKR)
              <input
                type="number"
                name="dailyRate"
                value={form.dailyRate}
                onChange={handleChange}
                min="1"
                required
                style={{ width: "100%", padding: "8px", marginTop: "4px" }}
              />
            </label>
            <label>
              Mileage (km)
              <input
                type="number"
                name="mileage"
                value={form.mileage}
                onChange={handleChange}
                min="0"
                required
                style={{ width: "100%", padding: "8px", marginTop: "4px" }}
              />
            </label>
            <label>
              Status
              <select name="status" value={form.status} onChange={handleChange} style={{ width: "100%", padding: "8px", marginTop: "4px" }}>
                <option value="Available">Available</option>
                <option value="Rented">Rented</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </label>
          </div>

          <label>
            Image URL (optional)
            <input
              name="imageUrl"
              value={form.imageUrl}
              onChange={handleChange}
              placeholder="https://..."
              style={{ width: "100%", padding: "8px", marginTop: "4px" }}
            />
          </label>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "8px" }}>
            <button type="button" onClick={onClose} disabled={submitting} style={{ padding: "8px 14px" }}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} style={{ padding: "8px 16px" }}>
              {submitting ? "Saving..." : initialData ? "Update Vehicle" : "Add Vehicle"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
