import { useEffect, useState } from "react";
import { BASE_URL } from "./components/DirectoryHeader";
import { useNavigate } from "react-router-dom";
import "./UsersPage.css";

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [userName, setUserName] = useState("Guest User");
  const [userEmail, setUserEmail] = useState("");
  const [userRole, setUserRole] = useState("User");
  const navigate = useNavigate();

  
  const [deletedUsers, setDeletedUsers] = useState([]);
  const [showDeleted, setShowDeleted] = useState(false);

  console.log(users);

  
  const logoutUser = async (user) => {
    const { id, email } = user;
    const logoutConfirmed = confirm(`You are about to logout ${email}`);
    if (!logoutConfirmed) return;
    try {
      const response = await fetch(`${BASE_URL}/users/${id}/logout`, {
        method: "POST",
        credentials: "include",
      });
      if (response.ok) {
        console.log("Logged out successfully");
        fetchUsers();
      } else {
        console.error("Logout failed");
      }
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  
  const deleteUser = async (user) => {
    const { id, email } = user;
    const logoutConfirmed = confirm(`You are about to delete ${email}`);
    if (!logoutConfirmed) return;
    try {
      const response = await fetch(`${BASE_URL}/users/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (response.ok) {
        console.log("User deleted successfully");
        fetchUsers();
      } else {
        console.error("Delete failed");
      }
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  
  const hardDeleteUser = async (user) => {
    const { id } = user;
    
    const confirmed = confirm(
      "Are you sure you want to permanently delete this user? This action cannot be undone."
    );
    if (!confirmed) return;
    try {
      const response = await fetch(`${BASE_URL}/users/${id}/hard`, {
        method: "DELETE",
        credentials: "include",
      });
      if (response.ok) {
        console.log("User hard deleted");
        fetchUsers();
      } else {
        console.error("Hard delete failed");
      }
    } catch (err) {
      console.error("Hard delete error:", err);
    }
  };

  
  const fetchDeletedUsers = async () => {
    try {
      const response = await fetch(`${BASE_URL}/users/deleted`, {
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        setDeletedUsers(data);
      }
    } catch (err) {
      console.error("Error fetching deleted users:", err);
    }
  };

  
  const recoverUser = async (user) => {
    const { id, email } = user;
    const confirmed = confirm(`Recover user: ${email}?`);
    if (!confirmed) return;
    try {
      const response = await fetch(`${BASE_URL}/users/${id}/recover`, {
        method: "POST",
        credentials: "include",
      });
      if (response.ok) {
        fetchDeletedUsers();
        fetchUsers();
      }
    } catch (err) {
      console.error("Recover error:", err);
    }
  };

  
  const changeRole = async (user, newRole) => {
    const { id, email } = user;
    const confirmed = confirm(`Change ${email}'s role to ${newRole}?`);
    if (!confirmed) return;
    try {
      const response = await fetch(`${BASE_URL}/users/${id}/role`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
      if (response.ok) {
        fetchUsers();
      } else {
        const data = await response.json();
        alert(data.error || "Failed to change role");
      }
    } catch (err) {
      console.error("Change role error:", err);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchUser();
  }, []);

  
  useEffect(() => {
    if (showDeleted && userRole === "Owner") {
      fetchDeletedUsers();
    }
  }, [showDeleted, userRole]);

  
  async function fetchUsers() {
    try {
      const response = await fetch(`${BASE_URL}/users`, {
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        setUsers(data);
        console.log(data);
      } else if (response.status === 403) {
        navigate("/");
      } else if (response.status === 401) {
        navigate("/login");
      } else {
        
        console.error("Error fetching users data", response.status);
      }
    } catch (err) {
      console.error("Error fetching user info:", err);
    }
  }

  
  async function fetchUser() {
    try {
      const response = await fetch(`${BASE_URL}/user`, {
        credentials: "include",
      });
      if (response.ok) {
        const data = await response.json();
        
        setUserName(data.name);
        setUserEmail(data.email);
        setUserRole(data.role);
      } else if (response.status === 401) {
        navigate("/login");
      } else {
        
        console.error("Error fetching user info:", response.status);
      }
    } catch (err) {
      console.error("Error fetching user info:", err);
    }
  }

  
  const assignableRoles =
    userRole === "Owner" || userRole === "Admin"
      ? ["Admin", "Manager", "User"]
      : ["Manager", "User"];

  
  const canChangeRoles = ["Owner", "Admin", "Manager"].includes(userRole);

  return (
    <div className="users-container">
      <h1 className="title">All Users</h1>
      <p>
        <b>{userName}</b>: <i>({userRole})</i>
      </p>

      <table className="user-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Status</th>
            <th>Logout</th>
            {}
            {canChangeRoles && <th>Role</th>}
            {}
            {(userRole === "Admin" || userRole === "Owner") && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>{user.name}</td>
              <td>{user.email}</td>
              <td>{user.isLoggedIn ? "Logged In" : "Logged Out"}</td>

              {}
              <td>
                <button
                  className="logout-button"
                  onClick={() => logoutUser(user)}
                  disabled={!user.isLoggedIn}
                >
                  Logout
                </button>
              </td>

              {}
              {canChangeRoles && (
                <td>
                  {userEmail !== user.email ? (
                    <select
                      defaultValue={user.role || "User"}
                      onChange={(e) => changeRole(user, e.target.value)}
                      className="role-select"
                    >
                      {assignableRoles.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span>{user.role || "User"}</span>
                  )}
                </td>
              )}

              {}
              {(userRole === "Admin" || userRole === "Owner") && (
                <td className="actions-cell">
                  {}
                  <button
                    className="logout-button delete-button"
                    onClick={() => deleteUser(user)}
                    disabled={userEmail === user.email}
                  >
                    Soft Delete
                  </button>

                  {}
                  <button
                    className="logout-button hard-delete-button"
                    onClick={() => hardDeleteUser(user)}
                    disabled={userEmail === user.email}
                  >
                    Hard Delete
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {}
      {userRole === "Owner" && (
        <div className="deleted-section">
          <button
            className="logout-button"
            onClick={() => setShowDeleted((prev) => !prev)}
            style={{ marginTop: "24px" }}
          >
            {showDeleted ? "Hide Deleted Users" : "Show Deleted Users"}
          </button>

          {showDeleted && (
            <>
              <h2 style={{ marginTop: "16px" }}>Deleted Users</h2>
              {deletedUsers.length === 0 ? (
                <p>No deleted users found.</p>
              ) : (
                <table className="user-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      {}
                      <th>Recover</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deletedUsers.map((user) => (
                      <tr key={user.id}>
                        <td>{user.name}</td>
                        <td>{user.email}</td>
                        <td>{user.role}</td>
                        <td>
                          <button
                            className="logout-button recover-button"
                            onClick={() => recoverUser(user)}
                          >
                            Recover
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
