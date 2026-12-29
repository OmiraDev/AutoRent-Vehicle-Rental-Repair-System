import { useState } from "react";
import FormField from "./FormField";

const INITIAL = {
  registrationNumber: "",
  brand: "",
  model: "",
  year: new Date().getFullYear(),
  type: "Sedan",
  transmission: "Automatic",
  dailyRate: "",
  mileage: "0",
  imageUrl: "",
  status: "Available",
};

function buildInitialForm(initialVehicle) {
  if (!initialVehicle) return INITIAL;
  return {
    ...INITIAL,
    ...initialVehicle,
    year: initialVehicle.year ?? INITIAL.year,
    dailyRate: initialVehicle.dailyRate ?? "",
    mileage: initialVehicle.mileage ?? "0",
  };
}

function VehicleFormModalBody({ initialVehicle, onClose, onSubmit, submitting = false }) {
  const [form, setForm] = useState(() => buildInitialForm(initialVehicle));
  const [errors, setErrors] = useState({});

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function validate() {
    const next = {};
    if (!String(form.registrationNumber).trim()) next.registrationNumber = "Registration number is required";
    if (!String(form.brand).trim()) next.brand = "Brand is required";
    if (!String(form.model).trim()) next.model = "Model is required";
    const yr = Number(form.year);
    if (!Number.isInteger(yr) || yr < 1990 || yr > 2030) next.year = "Year must be between 1990 and 2030";
    const rate = Number(form.dailyRate);
    if (Number.isNaN(rate) || rate < 1) next.dailyRate = "Daily rate must be at least 1";
    const miles = Number(form.mileage);
    if (Number.isNaN(miles) || miles < 0) next.mileage = "Mileage cannot be negative";
    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length) return setErrors(nextErrors);
    await onSubmit({
      ...form,
      registrationNumber: String(form.registrationNumber).trim().toUpperCase(),
      brand: String(form.brand).trim(),
      model: String(form.model).trim(),
      year: Number(form.year),
      dailyRate: Number(form.dailyRate),
      mileage: Number(form.mileage),
      imageUrl: String(form.imageUrl || "").trim(),
    });
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="vehicle-modal-title" className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 id="vehicle-modal-title" className="text-lg font-semibold">{initialVehicle ? "Edit Vehicle" : "Add Vehicle"}</h2>
          <button type="button" onClick={onClose} aria-label="Close modal" className="text-slate-500 hover:text-slate-800 text-sm">Close</button>
        </div>
        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField id="reg-no" label="Registration No" required error={errors.registrationNumber}>
            <input id="reg-no" value={form.registrationNumber} onChange={(e) => setField("registrationNumber", e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded text-sm uppercase" />
          </FormField>
          <FormField id="brand" label="Brand" required error={errors.brand}>
            <input id="brand" value={form.brand} onChange={(e) => setField("brand", e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded text-sm" />
          </FormField>
          <FormField id="model" label="Model" required error={errors.model}>
            <input id="model" value={form.model} onChange={(e) => setField("model", e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded text-sm" />
          </FormField>
          <FormField id="year" label="Year" required error={errors.year}>
            <input id="year" type="number" value={form.year} onChange={(e) => setField("year", e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded text-sm" />
          </FormField>
          <FormField id="type" label="Type" required>
            <select id="type" value={form.type} onChange={(e) => setField("type", e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded text-sm">
              {["Sedan", "SUV", "Hatchback", "Van", "Truck"].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </FormField>
          <FormField id="transmission" label="Transmission" required>
            <select id="transmission" value={form.transmission} onChange={(e) => setField("transmission", e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded text-sm">
              {["Automatic", "Manual"].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </FormField>
          <FormField id="daily-rate" label="Daily Rate" required error={errors.dailyRate}>
            <input id="daily-rate" type="number" min="1" value={form.dailyRate} onChange={(e) => setField("dailyRate", e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded text-sm" />
          </FormField>
          <FormField id="mileage" label="Mileage" required error={errors.mileage}>
            <input id="mileage" type="number" min="0" value={form.mileage} onChange={(e) => setField("mileage", e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded text-sm" />
          </FormField>
          <FormField id="status" label="Status">
            <select id="status" value={form.status} onChange={(e) => setField("status", e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded text-sm">
              {["Available", "Rented", "Maintenance"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </FormField>
          <FormField id="image-url" label="Image URL">
            <input id="image-url" type="url" value={form.imageUrl} onChange={(e) => setField("imageUrl", e.target.value)} className="px-3 py-1.5 border border-slate-300 rounded text-sm" />
          </FormField>
          <div className="sm:col-span-2 flex justify-end gap-2 mt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 border border-slate-300 rounded text-sm">Cancel</button>
            <button type="submit" disabled={submitting} className="px-4 py-1.5 bg-slate-900 text-white rounded text-sm disabled:opacity-50">{submitting ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function VehicleFormModal({ open, initialVehicle, onClose, onSubmit, submitting = false }) {
  if (!open) return null;
  const modalKey = initialVehicle?._id ?? initialVehicle?.id ?? "new";
  return (
    <VehicleFormModalBody
      key={modalKey}
      initialVehicle={initialVehicle}
      onClose={onClose}
      onSubmit={onSubmit}
      submitting={submitting}
    />
  );
}
