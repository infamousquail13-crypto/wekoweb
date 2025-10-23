import { useState } from "react";
import { FaBars } from "react-icons/fa";
import { Plus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Topbar({ onMenuClick, onAddClassClick }) {
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const toggleDropdown = () => setDropdownOpen((prev) => !prev);

  const initials =
    user?.fullName
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";

  return (
    <header className="bg-white shadow-md px-6 py-4 flex items-center justify-between relative h-20">
      <div className="flex items-center gap-4">
        {/* Sidebar Menu Button */}
        <button className="p-3 rounded hover:bg-gray-100" onClick={onMenuClick}>
          <FaBars size={28} />
        </button>
        

        {/* 🔹 Wekolab clickable text (using Link) */}
        <Link
  to="/dashboard"
  className="flex items-center gap-2 cursor-pointer"
>
  <img
    src="/logo.jpg"
    alt="Wekolab Logo"
    className="w-10 h-10 object-contain"
  />
  <span className="text-2xl font-extrabold text-gray-800 hover:underline">
    Wekolab
  </span>
</Link>

      </div>

      <div className="flex items-center gap-4">
        {onAddClassClick && (
          <button
            onClick={onAddClassClick}
            className="p-3 rounded hover:bg-gray-100"
            title="Add Class"
          >
            <Plus size={28} />
          </button>
        )}

        <span className="text-lg font-semibold">
          {user?.fullName || "Loading..."}
        </span>

        <div className="relative">
          <button
            onClick={toggleDropdown}
            className="flex items-center space-x-3 focus:outline-none"
          >
            {user?.profileImage ? (
              <img
                src={`http://localhost:5000${user.profileImage}`}
                alt="Profile"
                className="w-12 h-12 rounded-full object-cover border"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-lg">
                {initials}
              </div>
            )}
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-44 bg-white border rounded shadow-md py-2 z-50">
              <button
                onClick={() => {
                  setDropdownOpen(false);
                  navigate("/settings");
                }}
                className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
              >
                Profile
              </button>
              <button
                onClick={() => {
                  setDropdownOpen(false);
                  logout();
                }}
                className="block w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-gray-100"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Topbar;
