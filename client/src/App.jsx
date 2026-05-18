import { createBrowserRouter, RouterProvider } from "react-router-dom";
import DirectoryView from "./DirectoryView";
import Register from "./Register";
import "./App.css";
import Login from "./Login";
import UsersPage from "./UsersPage";
import SetPasswordPage from "./SetPasswordPage";
import SharedLinkPage from "./SharedLinkPage";
import DriveView from "./DriveView";
import StorageDashboard from "./pages/StorageDashboard";

const router = createBrowserRouter([
  {
    path: "/",
    element: <DirectoryView />,
  },
  {
    path: "/register",
    element: <Register />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/users",
    element: <UsersPage />,
  },
  {
    path: "/directory/:dirId",
    element: <DirectoryView />,
  },
  {
    path: "/set-password",
    element: <SetPasswordPage />,
  },
  {
    path: "/shared/:linkToken",
    element: <SharedLinkPage />,
  },
  
  {
    path: "/drive",
    element: <DriveView />,
  },
  
  {
    path: "/dashboard",
    element: <StorageDashboard />,
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
