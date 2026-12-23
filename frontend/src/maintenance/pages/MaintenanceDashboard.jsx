import React, { useState } from "react";
import AddMaintenance from "./AddMaintenance";

const MaintenanceDashboard = () => {
  const [showForm, setShowForm] = useState(false);

  const stats = [
    { title: "Total Repairs", value: 24, icon: "🔧" },
    { title: "Scheduled", value: 8, icon: "📅" },
    { title: "In Progress", value: 6, icon: "⚙️" },
    { title: "Completed", value: 10, icon: "✅" },
  ];

  const records = [
    {
      vehicle: "VH001",
      type: "Engine Repair",
      start: "2026-12-20",
      end: "2026-12-23",
      cost: "25,000",
      status: "In Progress",
    },
    {
      vehicle: "VH002",
      type: "Oil Change",
      start: "2026-12-22",
      end: "2026-12-22",
      cost: "8,500",
      status: "Scheduled",
    },
    {
      vehicle: "VH003",
      type: "Brake Repair",
      start: "2026-12-15",
      end: "2026-12-18",
      cost: "15,000",
      status: "Completed",
    },
  ];

  if (showForm) {
    return <AddMaintenance onBack={() => setShowForm(false)} />;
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
            <h2>{item.icon} {item.value}</h2>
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
        <h2 style={{ color: "#172554" }}>Recent Maintenance Records</h2>

        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              marginTop: "20px",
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
              </tr>
            </thead>

            <tbody>
              {records.map((record) => (
                <tr
                  key={record.vehicle}
                  style={{ borderBottom: "1px solid #e2e8f0" }}
                >
                  <td style={{ padding: "15px" }}>{record.vehicle}</td>
                  <td>{record.type}</td>
                  <td>{record.start}</td>
                  <td>{record.end}</td>
                  <td>{record.cost}</td>
                  <td>{record.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MaintenanceDashboard;