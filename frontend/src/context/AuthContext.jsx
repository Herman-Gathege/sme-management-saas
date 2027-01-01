//frontend/src/context/AuthContext.jsx

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { getMe } from "../api/auth";
import { getTokenMeta, isTokenExpired } from "../utils/jwt";
import { clearAuthStorage } from "../utils/auth";
import { logoutUser } from "../api/auth";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [branchId, setBranchId] = useState(null);
  const [deviceId, setDeviceId] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = () => {
    clearAuthStorage();
    setUser(null);
    setOrganization(null);
    setBranchId(null);
    setDeviceId(null);
  };

  const logout = () => {
    const refresh = localStorage.getItem("refresh");
    if (refresh) {
      // Best-effort server-side revocation; never block the local logout.
      logoutUser(refresh).catch(() => {});
    }
    clearSession();
    window.location.href = "/login";
  };

  const refreshAuth = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token || isTokenExpired(token)) {
      clearSession();
      return null;
    }
    const meta = getTokenMeta(token);
    if (meta) {
      setUser((prev) => prev || {
        role: meta.role,
        organization_id: meta.organizationId,
        id: meta.userId,
        email: null,
        full_name: null,
      });
    }
    try {
      const me = await getMe();
      setUser(me.user);
      setOrganization(me.organization);
      setBranchId(me.user?.branch_id || null);
      setDeviceId(me.device?.id || me.user?.device_id || null);
      return me.user;
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) {
        clearSession();
        return null;
      }
      return null; // transient — keep JWT-derived user
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token || isTokenExpired(token)) {
      clearSession();
      setLoading(false);
      return;
    }

    const init = async () => {
      const meta = getTokenMeta(token);
      if (meta) {
        setUser({
          role: meta.role,
          organization_id: meta.organizationId,
          id: meta.userId,
          email: null,
          full_name: null,
        });
      }

      try {
        const me = await getMe();
        setUser(me.user);
        setOrganization(me.organization);
        setBranchId(me.user?.branch_id || null);
        setDeviceId(me.device?.id || me.user?.device_id || null);
      } catch (err) {
        const status = err && err.status;
        if (status === 401 || status === 403) {
          clearSession();
        } else {
          console.warn("getMe failed (non-auth):", err);
        }
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        branchId,
        deviceId,
        loading,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
