// src/pages/DashboardLayout.jsx
import { useState, useEffect } from "react";
import { Menu, Plus, Home, Archive, Settings } from "lucide-react"; // ✅ Add missing imports
import Sidebar from "../components/Sidebar";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import NotificationModal from "../components/NotificationModal";
import SupportWidget from "../components/SupportWidget"; // ✅ Add this

export default function DashboardLayout({ role, children, onAddClassClick, onRefreshClasses }) {
  const { user, fetchUser, profileTimestamp } = useAuth(); // ✅ Get profileTimestamp
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 768);
  const [showNotification, setShowNotification] = useState(false);

  // ✅ Refresh user data periodically to catch profile updates
  useEffect(() => {
    const interval = setInterval(() => {
      fetchUser(); // Refresh user data every 30 seconds
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchUser]);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const sidebarWidth = (() => {
    if (!isDesktop) return mobileOpen ? "w-64" : "w-0";
    if (pinned) return "w-64";
    return hovered ? "w-64" : "w-16";
  })();

  const displayName = user?.fullName || role || "User";
  
  // ✅ Use clean URL + timestamp for cache busting
  const avatarUrl = user?.profileImage
    ? `http://localhost:5000${user.profileImage.split('?')[0]}?t=${profileTimestamp}`
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=random`;

  const menuItems = role === "teacher" 
    ? [
        { label: "Classes", path: "/teacher-dashboard", icon: <Home size={20} /> },
        { label: "Archived Classes", path: "/archive-class", icon: <Archive size={20} /> },
        { label: "Settings", path: "/settings", icon: <Settings size={20} /> },
      ]
    : role === "student"
    ? [
        { label: "Classes", path: "/student-dashboard", icon: <Home size={20} /> },
        { label: "Archived Classes", path: "/student-archived", icon: <Archive size={20} /> }, // ✅ Added for students
        { label: "Settings", path: "/settings", icon: <Settings size={20} /> },
      ]
    : [];

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div
        className={`
          fixed md:static left-0 bg-white shadow-lg z-30
          transition-all duration-300 ease-in-out overflow-hidden
          ${isDesktop ? "top-0 h-screen" : "top-20 h-[calc(100vh-5rem)]"}
          ${sidebarWidth}
        `}
        onMouseEnter={() => {
          if (isDesktop && !pinned) setHovered(true);
        }}
        onMouseLeave={() => {
          if (isDesktop && !pinned) setHovered(false);
        }}
      >
        <div className={`${isDesktop ? "mt-20" : ""} h-full overflow-y-auto`}>
          <Sidebar
            role={role}
            isOpen={mobileOpen || pinned || (isDesktop && hovered)}
          />
        </div>
      </div>

      {mobileOpen && !isDesktop && (
        <div
          className="fixed inset-0 bg-black bg-opacity-40 z-20"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="fixed top-0 left-0 right-0 h-20 bg-white shadow px-6 flex items-center justify-between z-40">
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                if (isDesktop) {
                  setPinned(!pinned);
                } else {
                  setMobileOpen(!mobileOpen);
                }
              }}
              className="p-3 rounded hover:bg-gray-100"
            >
              <Menu size={28} />
            </button>

            <div
              className="flex items-center gap-2 cursor-pointer group"
              onClick={() => {
                if (!user) return;
                navigate(
                  user.role === "teacher"
                    ? "/teacher-dashboard"
                    : user.role === "admin"
                    ? "/admin"
                    : "/student-dashboard"
                );
              }}
            >
              <img
                src="/logo.jpg"
                alt="Wekolab Logo"
                className="w-10 h-10 object-contain group-hover:underline decoration-blue-500 decoration-2"
              />
              <span className="text-3xl font-extrabold text-indigo-600 group-hover:underline decoration-blue-500 decoration-2">
                Wekolab
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Notification Icon */}
            <button
              onClick={() => setShowNotification(true)}
              className="p-3 rounded hover:bg-gray-100 relative"
              title="Notifications"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-7 h-7 text-gray-700"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V8.25a6 6 0 10-12 0v1.5a8.967 8.967 0 01-2.311 6.022c1.754.64 3.56 1.09 5.454 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
                />
              </svg>
            </button>

            {onAddClassClick && (
              <button
                onClick={onAddClassClick}
                className="p-3 rounded hover:bg-gray-100"
                title="Add Class"
              >
                <Plus size={28} />
              </button>
            )}

            <span className="font-semibold text-lg capitalize">
              {displayName}
            </span>

            <img
              src={avatarUrl}
              alt="avatar"
              className="w-12 h-12 rounded-full object-cover border"
            />
          </div>
        </header>

        <NotificationModal
          show={showNotification}
          onClose={() => setShowNotification(false)}
          onActionComplete={() => {
            if (onRefreshClasses) onRefreshClasses();
          }}
        />

        <main className="pt-24 p-6 overflow-y-auto">{children}</main>
      </div>

      {/* ✅ Support Widget - Available on all pages */}
      <SupportWidget />
    </div>
  );
}