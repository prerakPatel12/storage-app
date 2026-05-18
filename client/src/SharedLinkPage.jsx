import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { BASE_URL } from "./components/DirectoryHeader";

export default function SharedLinkPage() {
  const { linkToken } = useParams();
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchLinkInfo() {
      try {
        const res = await fetch(`${BASE_URL}/share/link/${linkToken}`);
        const data = await res.json();
        if (res.ok) {
          setInfo(data);
        } else {
          setError(data.error || "Invalid or expired link.");
        }
      } catch {
        setError("Could not load shared resource.");
      }
    }
    fetchLinkInfo();
  }, [linkToken]);

  if (error) {
    return (
      <div style={containerStyle}>
        <h2>Invalid Link</h2>
        <p style={{ color: "red" }}>{error}</p>
      </div>
    );
  }

  if (!info) {
    return <div style={containerStyle}>Loading...</div>;
  }

  
  const resourceLink =
    info.resourceType === "directory"
      ? `/directory/${info.resourceId}`
      : `${BASE_URL}/file/${info.resourceId}`;

  return (
    <div style={containerStyle}>
      <h2>Shared {info.resourceType}</h2>
      <p>
        You have been given <strong>{info.permission}</strong> access to this{" "}
        {info.resourceType}.
      </p>
      {info.permission === "viewer" && (
        <p style={{ color: "#555" }}>You can view this resource but not edit or delete it.</p>
      )}
      {info.permission === "editor" && (
        <p style={{ color: "#555" }}>You can view, edit, and delete this resource.</p>
      )}
      <a href={resourceLink} style={linkStyle}>
        Open {info.resourceType} →
      </a>
    </div>
  );
}

const containerStyle = {
  maxWidth: "500px",
  margin: "80px auto",
  fontFamily: "Arial, sans-serif",
  textAlign: "center",
  padding: "24px",
  border: "1px solid #ddd",
  borderRadius: "8px",
};

const linkStyle = {
  display: "inline-block",
  marginTop: "20px",
  padding: "10px 20px",
  backgroundColor: "#007bff",
  color: "white",
  borderRadius: "4px",
  textDecoration: "none",
};
