
import React from "react";

export default function Admin() {
  const stats = [
    { title: "Total Users", value: "0", icon: "👥" },
    { title: "Company Revenue", value: "₦0.00", icon: "💰" },
    { title: "Pending Withdrawals", value: "0", icon: "🏦" },
    { title: "AI Requests", value: "0", icon: "🤖" }
  ];

  const sections = [
    "User Management",
    "Company Earnings",
    "User Rewards",
    "Withdrawal Management",
    "Bank Payout Records",
    "AI System Activity",
    "Platform Settings"
  ];

  return (
    <div className="chat">
      <h2>👑 DivaLiskid AI Admin Dashboard</h2>

      <p>
        Private platform management workspace.
      </p>

      <div className="features">
        {stats.map((stat) => (
          <div className="feature" key={stat.title}>
            <span>{stat.icon}</span>
            <h3>{stat.title}</h3>
            <h2>{stat.value}</h2>
          </div>
        ))}
      </div>

      <h3>Management Centre</h3>

      <div className="features">
        {sections.map((section) => (
          <div className="feature" key={section}>
            <h3>{section}</h3>
            <p>Management tools will be connected here.</p>
          </div>
        ))}
      </div>

      <p className="empty">
        Demo dashboard: figures are placeholders.
        Live financial records require secure backend connections.
      </p>
    </div>
  );
}
