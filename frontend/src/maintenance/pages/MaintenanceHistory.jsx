import { useState } from "react";

function MaintenanceHistory() {
  const [maintenanceRecords] = useState([
    {
      id: 1,
      vehicleId: "VH001",
      type: "Oil Change",
      description: "Engine oil and filter replacement",
      completedDate: "2026-12-20",
      cost: 8500,
      status: "Completed",
    },
    {
      id: 2,
      vehicleId: "VH002",
      type: "Engine Repair",
      description: "Engine overheating inspection and repair",
      completedDate: "2026-12-18",
      cost: 25000,
      status: "Completed",
    },
    {
      id: 3,
      vehicleId: "VH003",
      type: "Brake Inspection",
      description: "Brake pad inspection and replacement",
      completedDate: "2026-12-15",
      cost: 12000,
      status: "Completed",
    },
  ]);

  const getStatusStyle = (status) => ({
    backgroundColor:
      status === "Completed"
        ? "#dcfce7"
        : status === "In Progress"
        ? "#dbeafe"
        : status === "Cancelled"
        ? "#fee2e2"
        : "#fef3c7",

    color:
      status === "Completed"
        ? "#166534"
        : status === "In Progress"
        ? "#1e40af"
        : status === "Cancelled"
        ? "#991b1b"
        : "#92400e",

    padding: "6px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
  });

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Maintenance History</h2>
          <p style={styles.subtitle}>
            View previous vehicle repairs and maintenance records.
          </p>
        </div>
      </div>

      <div style={styles.summary}>
        <div style={styles.summaryCard}>
          <h3>{maintenanceRecords.length}</h3>
          <p>Total Records</p>
        </div>

        <div style={styles.summaryCard}>
          <h3>
            Rs.{" "}
            {maintenanceRecords
              .reduce((total, record) => total + record.cost, 0)
              .toLocaleString()}
          </h3>
          <p>Total Maintenance Cost</p>
        </div>
      </div>

      <div style={styles.tableContainer}>
        <h3 style={styles.sectionTitle}>
          Previous Maintenance Records
        </h3>

        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Vehicle ID</th>
              <th style={styles.th}>Maintenance Type</th>
              <th style={styles.th}>Description</th>
              <th style={styles.th}>Completed Date</th>
              <th style={styles.th}>Cost (Rs.)</th>
              <th style={styles.th}>Status</th>
            </tr>
          </thead>

          <tbody>
            {maintenanceRecords.map((record) => (
              <tr key={record.id}>
                <td style={styles.td}>{record.vehicleId}</td>
                <td style={styles.td}>{record.type}</td>
                <td style={styles.td}>{record.description}</td>
                <td style={styles.td}>{record.completedDate}</td>
                <td style={styles.td}>
                  {record.cost.toLocaleString()}
                </td>
                <td style={styles.td}>
                  <span style={getStatusStyle(record.status)}>
                    {record.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <p style={styles.note}>
          Note: Sample maintenance records are displayed for UI development.
        </p>
      </div>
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
    marginBottom: "25px",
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

  summary: {
    display: "flex",
    gap: "20px",
    marginBottom: "25px",
    flexWrap: "wrap",
  },

  summaryCard: {
    backgroundColor: "#ffffff",
    padding: "20px",
    borderRadius: "10px",
    minWidth: "180px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
  },

  tableContainer: {
    backgroundColor: "#ffffff",
    padding: "25px",
    borderRadius: "10px",
    overflowX: "auto",
  },

  sectionTitle: {
    color: "#1e293b",
    marginBottom: "20px",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
  },

  th: {
    padding: "14px",
    backgroundColor: "#f1f5f9",
    color: "#475569",
    fontSize: "13px",
    borderBottom: "1px solid #e2e8f0",
  },

  td: {
    padding: "14px",
    color: "#334155",
    fontSize: "13px",
    borderBottom: "1px solid #e2e8f0",
  },

  note: {
    marginTop: "20px",
    color: "#94a3b8",
    fontSize: "12px",
  },
};

export default MaintenanceHistory;
