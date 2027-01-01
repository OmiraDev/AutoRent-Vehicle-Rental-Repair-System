import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import StatusBadge from "../components/StatusBadge";
import VehicleFormModal from "../components/VehicleFormModal";
import { listVehicles, createVehicle, updateVehicle, deleteVehicle } from "../services/vehicleService";

export default function VehiclesPage({ onNavigate }) {
  const [vehicles, setVehicles] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadVehicles() {
    setLoading(true);
    setError("");
    try {
      const rows = await listVehicles({ search, status: statusFilter });
      setVehicles(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(err.message || "Failed to load vehicles");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    listVehicles({ search, status: statusFilter })
      .then((rows) => {
        if (!active) return;
        setVehicles(Array.isArray(rows) ? rows : []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load vehicles");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, statusFilter]);

  function openAdd() {
    setEditingVehicle(null);
    setModalOpen(true);
  }

  function openEdit(vehicle) {
    setEditingVehicle(vehicle);
    setModalOpen(true);
  }

  function closeModal() {
    if (submitting) return;
    setModalOpen(false);
    setEditingVehicle(null);
  }

  async function handleFormSubmit(payload) {
    setSubmitting(true);
    setError("");
    try {
      if (editingVehicle?._id) {
        const updated = await updateVehicle(editingVehicle._id, payload);
        setVehicles((prev) => prev.map((v) => (v._id === editingVehicle._id ? updated : v)));
      } else {
        const created = await createVehicle(payload);
        setVehicles((prev) => [created, ...prev]);
      }
      setModalOpen(false);
      setEditingVehicle(null);
    } catch (err) {
      setError(err.message || "Failed to save vehicle");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(vehicle) {
    const id = typeof vehicle === "string" ? vehicle : vehicle?._id;
    if (!id) return;
    const label = vehicle?.registrationNumber ? ` ${vehicle.registrationNumber}` : "";
    if (!window.confirm(`Are you sure you want to delete vehicle${label}?`)) return;
    try {
      await deleteVehicle(id);
      setVehicles((prev) => prev.filter((v) => v._id !== id));
    } catch (err) {
      setError(err.message || "Failed to delete vehicle");
    }
  }

  return (
    <DashboardLayout
      title="Vehicles"
      subtitle="Fleet inventory & availability"
      activeKey="vehicles"
      onNavigate={onNavigate}
      actions={<button type="button" onClick={openAdd} className="px-3.5 py-1.5 bg-slate-900 text-white rounded text-sm font-medium">Add Vehicle</button>}
    >
      <div className="bg-white border border-slate-200 rounded-lg p-4 mb-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-2">
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && loadVehicles()} placeholder="Search reg no, brand, model..." aria-label="Search vehicles" className="px-3 py-1.5 border border-slate-300 rounded text-sm" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status" className="px-3 py-1.5 border border-slate-300 rounded text-sm">
            <option value="">All statuses</option>
            <option value="Available">Available</option>
            <option value="Rented">Rented</option>
            <option value="Maintenance">Maintenance</option>
          </select>
          <button type="button" onClick={loadVehicles} className="px-3 py-1.5 bg-slate-900 text-white rounded text-sm">Search</button>
        </div>
      </div>
      {error && <div role="alert" className="mb-4 p-3 rounded bg-rose-50 text-rose-700 border border-rose-200 text-sm">{error}</div>}
      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-2.5 px-3">Reg No</th>
              <th className="py-2.5 px-3">Vehicle</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 px-3">Rate / Day</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" className="py-6 text-center text-slate-500">Loading vehicles...</td></tr>
            ) : vehicles.length === 0 ? (
              <tr><td colSpan="6" className="py-6 text-center text-slate-500">No vehicles found.</td></tr>
            ) : vehicles.map((v) => (
              <tr key={v._id || v.registrationNumber} className="border-b border-slate-100">
                <td className="py-2.5 px-3 font-medium">{v.registrationNumber}</td>
                <td className="py-2.5 px-3">{v.year} {v.brand} {v.model}</td>
                <td className="py-2.5 px-3">{v.type}</td>
                <td className="py-2.5 px-3">{v.dailyRate}</td>
                <td className="py-2.5 px-3"><StatusBadge status={v.status} /></td>
                <td className="py-2.5 px-3 text-right space-x-3">
                  <button type="button" onClick={() => openEdit(v)} className="text-slate-800 hover:underline text-xs font-medium">Edit</button>
                  <button type="button" onClick={() => handleDelete(v)} className="text-rose-600 hover:underline text-xs font-medium">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <VehicleFormModal open={modalOpen} initialVehicle={editingVehicle} onClose={closeModal} onSubmit={handleFormSubmit} submitting={submitting} />
    </DashboardLayout>
  );
}
