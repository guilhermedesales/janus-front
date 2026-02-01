import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/login";
import Register from "./pages/register";
import Home from "./pages/home";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      
      <Route
        path="/login"
        element={<Login />}
      ></Route>

      <Route
        path="/registrar"
        element={<Register />}
      ></Route>

      <Route
        path="/home"
        element={<Home />}
      ></Route>
      
    </Routes>
  );
}

export default App;