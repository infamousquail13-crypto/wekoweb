import { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [userState, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileTimestamp, setProfileTimestamp] = useState(Date.now());

  // ✅ Force update profile image - this will trigger re-renders
  const refreshProfileImage = useCallback(() => {
    setProfileTimestamp(Date.now());
  }, []);

  // ✅ Function to update user state AND localStorage with cache-busting
  const setUser = useCallback((userData) => {
    if (userData) {
      // ✅ Remove any existing timestamp from URL before storing
      if (userData.profileImage) {
        userData.profileImage = userData.profileImage.split('?')[0];
      }
      
      setUserState(userData);
      localStorage.setItem("user", JSON.stringify(userData));
      refreshProfileImage(); // ✅ Force timestamp update
      console.log("✅ User updated, new timestamp:", Date.now());
    } else {
      setUserState(null);
      localStorage.removeItem("user");
    }
  }, [refreshProfileImage]);

  // ✅ Fetch fresh user data from server
  const fetchUser = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return null;
    }

    try {
      const res = await axios.get("http://localhost:5000/api/users/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      const userData = res.data.user || res.data;
      
      // ✅ Clean URL before storing
      if (userData.profileImage) {
        userData.profileImage = userData.profileImage.split('?')[0];
      }
      
      setUserState(userData);
      localStorage.setItem("user", JSON.stringify(userData));
      refreshProfileImage(); // ✅ Force timestamp update
      
      return userData;
    } catch (err) {
      console.error("Error fetching user:", err);
      if (err.response?.status === 401) {
        logout();
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [refreshProfileImage]);

  // ✅ Load user from localStorage first, then fetch fresh data
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed.profileImage) {
          parsed.profileImage = parsed.profileImage.split('?')[0];
        }
        setUserState(parsed);
      } catch (e) {
        console.error("Error parsing stored user:", e);
      }
    }
    
    // Then fetch fresh data from server
    fetchUser();
  }, [fetchUser]);

  const login = (token, user) => {
    localStorage.setItem("token", token);
    setUser(user);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUserState(null);
    window.location.href = "/login";
  };

  return (
    <AuthContext.Provider
      value={{
        user: userState,
        setUser,
        login,
        logout,
        loading,
        fetchUser,
        profileTimestamp,
        refreshProfileImage
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
