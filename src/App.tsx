import { Navigate, Route, Routes } from "react-router-dom";
import { AuthGuard } from "./auth";
import Login from "./pages/login";
import Register from "./pages/register";
import Home from "./pages/home";
import { FocusPage } from "./pages/focus";
import LoginVerifyCode from "./pages/login-verify-code";
import LoginStepUp from "./pages/login-step-up";
import ForgotPassword from "./pages/forgot-password";
import ChangePassword from "./pages/change-password";
import AdminAuthManagement from "./pages/admin-auth-management";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="/login" element={<Login />}></Route>
      <Route path="/login/verificacao" element={<LoginVerifyCode />}></Route>
      <Route path="/login/step-up" element={<LoginStepUp />}></Route>

      <Route path="/registrar" element={<Register />}></Route>
      <Route path="/esqueci-senha" element={<ForgotPassword />}></Route>
      <Route
        path="/alterar-senha"
        element={
          <AuthGuard>
            <ChangePassword />
          </AuthGuard>
        }
      ></Route>

      <Route
        path="/home"
        element={
          <AuthGuard>
            <Home />
          </AuthGuard>
        }
      ></Route>

      <Route path="/focus" element={<Navigate to="/focus/tasks" replace />}></Route>

      <Route
        path="/focus/:view"
        element={
          <AuthGuard>
            <FocusPage />
          </AuthGuard>
        }
      ></Route>

      <Route
        path="/admin/auth"
        element={
          <AuthGuard allowedRoles={["ROLE_GLOBAL_ADMIN", "ROLE_ADMIN"]} fallbackPath="/focus/tasks">
            <AdminAuthManagement />
          </AuthGuard>
        }
      ></Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
