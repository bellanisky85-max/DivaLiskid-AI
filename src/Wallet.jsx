
import React, { useState } from "react";

export default function Wallet() {
  const [bank, setBank] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");

  return (
    <div className="chat">
      <h2>My Wallet</h2>
      <p>Manage your earnings and withdrawal account.</p>

      <div className="feature">
        <h3>Available balance</h3>
        <h2>₦0.00</h2>
        <small>Demo balance — real payouts are not connected yet.</small>
      </div>

      <h3>Bank withdrawal account</h3>

      <input
        value={bank}
        onChange={(e) => setBank(e.target.value)}
        placeholder="Bank name"
      />

      <input
        value={accountName}
        onChange={(e) => setAccountName(e.target.value)}
        placeholder="Account holder name"
      />

      <input
        value={accountNumber}
        onChange={(e) =>
          setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
        }
        placeholder="10-digit account number"
        inputMode="numeric"
        maxLength={10}
      />

      <button
        disabled={
          !bank.trim() ||
          !accountName.trim() ||
          accountNumber.length !== 10
        }
        onClick={() =>
          alert("Demo only: secure bank account verification is not connected yet.")
        }
      >
        Save bank account
      </button>
    </div>
  );
}
