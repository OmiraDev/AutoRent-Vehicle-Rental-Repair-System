import { useState } from "react";

function MaintenanceSchedule() {
  const [maintenanceRecords] = useState([
    {
      id: 1,
      vehicleId: "VH001",
      type: "Oil Change",
      startDate: "2026-12-25",
      endDate: "2026-12-25",
      status: "Scheduled",
    },
    {
      id: 2,
      vehicleId: "VH002",
      type: "Engine Repair",
      startDate: "2026-12-23",
      endDate: "2026-12-26",
      status: "In Progress",
    },
    {
      id: 3,
      vehicleId: "VH003",
      type: "Brake Inspection",
      startDate: "2026-12-20",
      endDate: "2026-12-21",
      status: "Completed",
    },
  ]);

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

      default:
        return {};
    }
  };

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
        <h2 style={styles.sectionTitle}>Maintenance Records</h2>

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
              {maintenanceRecords.map((record) => (
                <tr key={record.id}>
                  <td style={styles.td}>{record.vehicleId}</td>
                  <td style={styles.td}>{record.type}</td>
                  <td style={styles.td}>{record.startDate}</td>
                  <td style={styles.td}>{record.endDate}</td>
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

        <p style={styles.note}>
          Note: These are sample maintenance records for UI development.
        </p>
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

  sectionTitle: {
    fontSize: "20px",
    color: "#1e293b",
    marginTop: 0,
    marginBottom: "20px",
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

  note: {
    marginTop: "18px",
    color: "#94a3b8",
    fontSize: "12px",
  },
};

export default MaintenanceSchedule;