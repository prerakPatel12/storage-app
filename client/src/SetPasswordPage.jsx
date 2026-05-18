import { useState } from "react";
import { BASE_URL } from "./components/DirectoryHeader";
import { useNavigate } from "react-router-dom";
import "./Auth.css";

export default function SetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (password !== confirm) {
      return setError("Passwords do not match.");
    }

    try {
      const response = await fetch(`${BASE_URL}/user/set-password`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();
      if (response.ok) {
        setMessage(data.message);
        setTimeout(() => navigate("/"), 2000);
      } else {
        setError(data.error || "Something went wrong.");
      }
    } catch (err) {
      setError("Network error. Please try again.");
    }
  };

  return (
    <div className="container">
      <h2 className="heading">Set Password</h2>
      <p style={{ textAlign: "center", marginBottom: "16px", color: "#555" }}>
        Set a password so you can also log in with your email and password.
      </p>
      <form className="form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="label">New Password</label>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 4 characters"
            required
            minLength={4}
          />
        </div>
        <div className="form-group">
          <label className="label">Confirm Password</label>
          <input
            className="input"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter password"
            required
          />
          {error && <span className="error-msg">{error}</span>}
          {message && <span style={{ color: "green", fontSize: "13px" }}>{message}</span>}
        </div>
        <button type="submit" className="submit-button">
          Set Password
        </button>
      </form>
    </div>
  );
}
