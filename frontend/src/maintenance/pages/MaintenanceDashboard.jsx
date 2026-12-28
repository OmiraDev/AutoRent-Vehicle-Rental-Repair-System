import { useEffect, useState } from "react";
import AddMaintenance from "./AddMaintenance";
import EditMaintenance from "./EditMaintenance";
import { getAllMaintenance } from "../../services/maintenanceService";

const MaintenanceDashboard = () => {
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const fetchMaintenance = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAllMaintenance();
      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Failed to load maintenance records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    const loadMaintenance = async () => {
      try {
        const data = await getAllMaintenance();

        if (!ignore) {
          setRecords(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load maintenance records");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadMaintenance();

    return () => {
      ignore = true;
    };
  }, []);

  const stats = [
    {
      title: "Total Repairs",
      value: records.length,
      icon: "🔧",
    },
    {
      title: "Scheduled",
      value: records.filter((r) => r.status === "Scheduled").length,
      icon: "📅",
    },
    {
      title: "In Progress",
      value: records.filter((r) => r.status === "In Progress").length,
      icon: "⚙️",
    },
    {
      title: "Completed",
      value: records.filter((r) => r.status === "Completed").length,
      icon: "✅",
    },
  ];

  const filteredRecords = records.filter((record) => {
    const vehicle = String(
      record.vehicleId?.registrationNumber ||
      record.vehicleId?._id ||
      record.vehicleId ||
      ""
    );

    const matchesSearch =
      vehicle.toLowerCase().includes(search.toLowerCase()) ||
      record.type?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || record.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString();
  };

  const formatCost = (cost) => {
    return Number(cost || 0).toLocaleString("en-LK");
  };

  if (showForm) {
    return (
      <AddMaintenance
        onBack={() => {
          setShowForm(false);
          fetchMaintenance();
        }}
      />
    );
  }

  if (editingRecord) {
    return (
      <EditMaintenance
        maintenanceRecord={editingRecord}
        onBack={() => setEditingRecord(null)}
        onUpdate={async () => {
          setEditingRecord(null);
          await fetchMaintenance();
        }}
      />
    );
  }

  return (
    <div style={{ padding: "30px", background: "#f5f7fb", minHeight: "100vh" }}>
      <h1 style={{ color: "#172554" }}>
        Repair & Maintenance Dashboard
      </h1>

      <p style={{ color: "#64748b" }}>
        Monitor and manage all vehicle maintenance activities.
      </p>

      <button
        onClick={() => setShowForm(true)}
        style={{
          background: "#2563eb",
          color: "white",
          padding: "12px 22px",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          marginTop: "15px",
          fontSize: "15px",
        }}
      >
        + Add Maintenance
      </button>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "20px",
          marginTop: "30px",
        }}
      >
        {stats.map((item) => (
          <div
            key={item.title}
            style={{
              background: "white",
              padding: "25px",
              borderRadius: "12px",
              boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
            }}
          >
            <h2>
              {item.icon} {item.value}
            </h2>
            <p style={{ color: "#64748b" }}>{item.title}</p>
          </div>
        ))}
      </div>

      <div
        style={{
          background: "white",
          padding: "25px",
          borderRadius: "12px",
          marginTop: "35px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
        }}
      >
        <h2 style={{ color: "#172554" }}>Maintenance Records</h2>

        <div
          style={{
            display: "flex",
            gap: "12px",
            marginTop: "20px",
            marginBottom: "20px",
            flexWrap: "wrap",
          }}
        >
          <input
            type="text"
            placeholder="Search vehicle ID or maintenance type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              padding: "10px",
              border: "1px solid #cbd5e1",
              borderRadius: "6px",
              flex: "1",
              minWidth: "200px",
            }}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: "10px",
              border: "1px solid #cbd5e1",
              borderRadius: "6px",
            }}
          >
            <option value="All">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <button
            onClick={fetchMaintenance}
            style={{
              padding: "10px 16px",
              background: "#e2e8f0",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p>Loading maintenance records...</p>
        ) : error ? (
          <p style={{ color: "red" }}>{error}</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
              }}
            >
              <thead>
                <tr style={{ background: "#eef2ff" }}>
                  <th style={{ padding: "15px" }}>Vehicle ID</th>
                  <th>Maintenance Type</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Cost (LKR)</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan="7"
                      style={{ padding: "20px", textAlign: "center" }}
                    >
                      No maintenance records found.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((record) => (
                    <tr
                      key={record._id}
                      style={{ borderBottom: "1px solid #e2e8f0" }}
                    >
                      <td style={{ padding: "15px" }}>
                        {record.vehicleId?.registrationNumber ||
                          record.vehicleId?._id ||
                          record.vehicleId}
                      </td>

                      <td>{record.type}</td>
                      <td>{formatDate(record.startDate)}</td>
                      <td>{formatDate(record.endDate)}</td>
                      <td>{formatCost(record.cost)}</td>
                      <td>{record.status}</td>

                      <td>
                        <button
                          onClick={() => setEditingRecord(record)}
                          disabled={
                            record.status === "Completed" ||
                            record.status === "Cancelled"
                          }
                          style={{
                            padding: "7px 13px",
                            background:
                              record.status === "Completed" ||
                              record.status === "Cancelled"
                                ? "#cbd5e1"
                                : "#2563eb",
                            color: "white",
                            border: "none",
                            borderRadius: "5px",
                            cursor:
                              record.status === "Completed" ||
                              record.status === "Cancelled"
                                ? "not-allowed"
                                : "pointer",
                          }}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default MaintenanceDashboard;