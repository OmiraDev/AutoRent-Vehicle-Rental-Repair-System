import { useEffect, useState } from "react";
import { getAllMaintenance } from "../../services/maintenanceService";

function MaintenanceSchedule() {
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    let isMounted = true;

    const fetchMaintenance = async () => {
      try {
        const data = await getAllMaintenance();

        if (isMounted) {
          setMaintenanceRecords(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Failed to load maintenance records.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchMaintenance();

    return () => {
      isMounted = false;
    };
  }, []);

  const getStatusStyle = (status) => {
    switch (status) {
      case "Scheduled":
        return {
          backgroundColor: "#fff3cd",
          color: "#856404",
        };

      case "In Progress":
        return {
          backgroundColor: "#cfe2ff",
          color: "#084298",
        };

      case "Completed":
        return {
          backgroundColor: "#d1e7dd",
          color: "#0f5132",
        };

      case "Cancelled":
        return {
          backgroundColor: "#f8d7da",
          color: "#842029",
        };

      default:
        return {};
    }
  };

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString();
  };

  const filteredRecords =
    statusFilter === "All"
      ? maintenanceRecords
      : maintenanceRecords.filter(
          (record) => record.status === statusFilter
        );

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Maintenance Schedule</h1>
          <p style={styles.subtitle}>
            View and manage scheduled vehicle maintenance.
          </p>
        </div>
      </div>

      <div style={styles.card}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>Maintenance Records</h2>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            style={styles.filter}
          >
            <option value="All">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {loading && (
          <p style={styles.message}>Loading maintenance records...</p>
        )}

        {!loading && error && (
          <p style={styles.error}>{error}</p>
        )}

        {!loading && !error && filteredRecords.length === 0 && (
          <p style={styles.message}>
            No maintenance records found.
          </p>
        )}

        {!loading && !error && filteredRecords.length > 0 && (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Vehicle ID</th>
                  <th style={styles.th}>Maintenance Type</th>
                  <th style={styles.th}>Start Date</th>
                  <th style={styles.th}>End Date</th>
                  <th style={styles.th}>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record._id}>
                    <td style={styles.td}>
                      {typeof record.vehicleId === "object"
                        ? record.vehicleId?._id || "—"
                        : record.vehicleId || "—"}
                    </td>

                    <td style={styles.td}>{record.type}</td>
                    <td style={styles.td}>{formatDate(record.startDate)}</td>
                    <td style={styles.td}>{formatDate(record.endDate)}</td>

                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.status,
                          ...getStatusStyle(record.status),
                        }}
                      >
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "30px",
    backgroundColor: "#f5f6fa",
    minHeight: "100vh",
    fontFamily: "Arial, sans-serif",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "25px",
  },

  title: {
    fontSize: "28px",
    color: "#1e293b",
    margin: "0 0 8px",
  },

  subtitle: {
    color: "#64748b",
    margin: 0,
  },

  card: {
    backgroundColor: "#ffffff",
    padding: "25px",
    borderRadius: "10px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    marginBottom: "20px",
  },

  sectionTitle: {
    fontSize: "20px",
    color: "#1e293b",
    margin: 0,
  },

  filter: {
    padding: "9px 12px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    color: "#334155",
    backgroundColor: "#ffffff",
  },

  tableWrapper: {
    width: "100%",
    overflowX: "auto",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
  },

  th: {
    padding: "14px",
    backgroundColor: "#f1f5f9",
    color: "#334155",
    borderBottom: "1px solid #e2e8f0",
    fontSize: "14px",
  },

  td: {
    padding: "15px 14px",
    borderBottom: "1px solid #e2e8f0",
    color: "#475569",
    fontSize: "14px",
  },

  status: {
    padding: "6px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "bold",
    display: "inline-block",
  },

  message: {
    padding: "20px",
    textAlign: "center",
    color: "#64748b",
  },

  error: {
    padding: "15px",
    color: "#842029",
    backgroundColor: "#f8d7da",
    borderRadius: "6px",
  },
};

export default MaintenanceSchedule;