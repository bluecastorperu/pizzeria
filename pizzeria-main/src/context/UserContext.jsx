import { createContext, useState } from "react";

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [token, setToken] = useState(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState(null);

  const login = async (emailInput, password) => {
    try {
      const response = await fetch("http://localhost:5001/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: emailInput, password }),
      });
      const data = await response.json();
      if (response.ok) {
        setToken(data.token);
        setEmail(data.email);
        setRole(data.role);
        return { success: true };
      } else {
        return { success: false, message: data.message || "Login fallido" };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  const register = async (emailInput, password) => {
    try {
      const response = await fetch("http://localhost:5001/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: emailInput, password }),
      });
      const data = await response.json();
      if (response.ok) {
        setToken(data.token);
        setEmail(data.email);
        setRole("customer");
        return { success: true };
      } else {
        const message = (response.status === 400 || response.status === 409) && typeof data.error === "string"
          ? data.error
          : "No pudimos crear tu cuenta. Inténtalo nuevamente.";
        return { success: false, message };
      }
    } catch {
      return { success: false, message: "No pudimos conectarnos con el servidor. Inténtalo nuevamente." };
    }
  };

  const logout = () => {
    setToken(null);
    setEmail("");
    setRole(null);
  };

  const getProfile = async () => {
    if (!token) return { success: false, message: "No autenticado" };
    try {
      const response = await fetch("http://localhost:5001/api/auth/me", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (response.ok) {
        return { success: true, profile: data };
      } else {
        return {
          success: false,
          message: data.message || "Error al obtener perfil",
        };
      }
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  return (
    <UserContext.Provider
      value={{ token, email, role, login, register, logout, getProfile }}
    >
      {children}
    </UserContext.Provider>
  );
};

export default UserContext;
