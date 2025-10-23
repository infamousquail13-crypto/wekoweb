// src/components/Sidebar.jsx
import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  BookOpen,
  Archive,
  LogOut,
  Settings,
  Users,
  ChevronDown,
  Shield, // ✅ Add this for admin icon
} from "lucide-react";
import { useAuth } from "../context/AuthContext"; // ✅ Add this
import axios from "axios";

export default function Sidebar({ role, isOpen }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth(); // ✅ Add this

  const [classes, setClasses] = useState([]);
  const [openClasses, setOpenClasses] = useState(false);

  const token = localStorage.getItem("token");

  useEffect(() => {
    if (role === "teacher" || role === "student") {
      fetchClasses();
    }
  }, [role]);

  const fetchClasses = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/classes/my-classes", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setClasses(res.data.filter((c) => !c.archived));
    } catch (err) {
      console.error("Error fetching classes:", err);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const isActive = (path) => location.pathname === path;
  const isClassPath = location.pathname.startsWith("/class/");

  return (
    <div
      className="h-full flex flex-col p-2"
      style={{ width: "64px" }}
      onMouseEnter={(e) => {
        if (!isOpen) e.currentTarget.style.width = "220px";
      }}
      onMouseLeave={(e) => {
        if (!isOpen) e.currentTarget.style.width = "64px";
      }}
    >
      <ul className="space-y-2 mt-6">
        {/* Home */}
        <li>
          <Link
            to={
              user?.role === "admin" 
                ? "/admin"
                : role === "teacher" 
                ? "/teacher-dashboard" 
                : "/student-dashboard"
            }
            className={`flex items-center gap-3 p-3 rounded transition-all ${
              isActive(
                user?.role === "admin"
                  ? "/admin"
                  : role === "teacher"
                  ? "/teacher-dashboard"
                  : "/student-dashboard"
              )
                ? "bg-gray-300 font-bold"
                : "hover:bg-gray-200"
            }`}
          >
            <Home size={24} />
            <span
              className={`whitespace-nowrap font-semibold text-[16px] transition-opacity duration-200 ${
                isOpen ? "opacity-100" : "opacity-0"
              }`}
            >
              Home
            </span>
          </Link>
        </li>

        {/* ✅ Admin Dashboard - Only show for admins */}
        {user?.role === "admin" && (
          <li>
            <Link
              to="/admin"
              className={`flex items-center gap-3 p-3 rounded transition-all ${
                isActive("/admin")
                  ? "bg-purple-100 text-purple-700 font-bold"
                  : "hover:bg-gray-200"
              }`}
            >
              <Shield size={24} />
              <span
                className={`whitespace-nowrap font-semibold text-[16px] transition-opacity duration-200 ${
                  isOpen ? "opacity-100" : "opacity-0"
                }`}
              >
                Admin Panel
              </span>
            </Link>
          </li>
        )}

        {/* Classes - Hide for admin */}
        {user?.role !== "admin" && (
          <li>
            <button
              onClick={() => setOpenClasses(!openClasses)}
              className={`flex items-center justify-between w-full p-3 rounded transition-all ${
                isClassPath
                  ? "border-l-4 border-indigo-600 bg-gray-100 font-bold"
                  : "hover:bg-gray-200"
              }`}
            >
              <div className="flex items-center gap-3">
                <BookOpen size={24} />
                <span
                  className={`whitespace-nowrap font-semibold text-[16px] transition-opacity duration-200 ${
                    isOpen ? "opacity-100" : "opacity-0"
                  }`}
                >
                  Classes
                </span>
              </div>
              {isOpen && (
                <ChevronDown
                  size={20}
                  className={`transition-transform ${openClasses ? "rotate-180" : ""}`}
                />
              )}
            </button>

            {isOpen && openClasses && (
              <ul className="ml-10 mt-1 space-y-1">
                {classes.length > 0 ? (
                  classes.map((cls) => (
                    <li key={cls._id}>
                      <Link
                        to={`/class/${cls._id}`}
                        className={`block px-2 py-1 rounded text-sm truncate ${
                          location.pathname === `/class/${cls._id}`
                            ? "bg-indigo-100 text-indigo-700 font-semibold"
                            : "hover:bg-gray-200"
                        }`}
                      >
                        {cls.name}
                      </Link>
                    </li>
                  ))
                ) : (
                  <li className="px-2 py-1 text-sm text-gray-500 italic">
                    No classes
                  </li>
                )}
              </ul>
            )}
          </li>
        )}

        {/* Archive Class - Teacher only */}
        {role === "teacher" && user?.role !== "admin" && (
          <li>
            <Link
              to="/archive-class"
              className={`flex items-center gap-3 p-3 rounded transition-all ${
                isActive("/archive-class")
                  ? "bg-gray-300 font-bold"
                  : "hover:bg-gray-200"
              }`}
            >
              <Archive size={24} />
              <span
                className={`whitespace-nowrap font-semibold text-[16px] transition-opacity duration-200 ${
                  isOpen ? "opacity-100" : "opacity-0"
                }`}
              >
                Archive Class
              </span>
            </Link>
          </li>
        )}

        {/* Join Class - Student only */}
        {user.role === "student" && (
          <li>
            <Link
              to="/archive-class"
              className={`flex items-center gap-3 p-3 rounded transition-all ${
                isActive("/archived-classes")
                  ? "bg-gray-300 font-bold"
                  : "hover:bg-gray-200"
              }`}
            >
              <Archive size={24} />
              <span
                className={`whitespace-nowrap font-semibold text-[16px] transition-opacity duration-200 ${
                  isOpen ? "opacity-100" : "opacity-0"
                }`}
              >
                Archived Class
              </span>
            </Link>
          </li>
        )}


        {/* Settings */}
        <li>
          <Link
            to="/settings"
            className={`flex items-center gap-3 p-3 rounded transition-all ${
              isActive("/settings") ? "bg-gray-300 font-bold" : "hover:bg-gray-200"
            }`}
          >
            <Settings size={24} />
            <span
              className={`whitespace-nowrap font-semibold text-[16px] transition-opacity duration-200 ${
                isOpen ? "opacity-100" : "opacity-0"
              }`}
            >
              Settings
            </span>
          </Link>
        </li>

        {/* Logout */}
        <li>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full text-left p-3 text-red-500 hover:bg-gray-200 rounded transition-all"
          >
            <LogOut size={24} />
            <span
              className={`whitespace-nowrap font-semibold text-[16px] transition-opacity duration-200 ${
                isOpen ? "opacity-100" : "opacity-0"
              }`}
            >
              Logout
            </span>
          </button>
        </li>
      </ul>
    </div>
  );
}