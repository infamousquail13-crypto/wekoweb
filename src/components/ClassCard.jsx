// src/components/ClassCard.jsx
import { useState, useEffect, useRef } from "react";
import { MoreVertical, Users, BookOpen, Calendar, Archive, Edit, Trash2, LogOut, ArchiveRestore } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ClassCard({ 
  cls, 
  onArchive, 
  onUnarchive,
  onEdit, 
  onRequestDelete, 
  onLeave,
  onClick = () => {}, // ✅ Add default empty function
  archived = false 
}) {
  const { user } = useAuth(); 
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  const teacherName = cls.teacherName || "Teacher";
  const initials = teacherName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ✅ Fallback gradient colors
  const colors = [
    "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)", 
    "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
    "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
    "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
    "linear-gradient(135deg, #30cfd0 0%, #330867 100%)",
    "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
    "linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)",
  ];

  const colorIndex = cls._id ? parseInt(cls._id.slice(-1), 16) % colors.length : 0;
  const defaultGradient = colors[colorIndex];

  const handleMenuClick = (e) => {
    e.stopPropagation();
    setMenuOpen(!menuOpen);
  };

  const handleActionClick = (e, action) => {
    e.stopPropagation();
    setMenuOpen(false);
    action();
  };

  // ✅ Get background style - use actual image or fallback to gradient
  const getBackgroundStyle = () => {
    if (cls.backgroundImage) {
      return {
        backgroundImage: `url(http://localhost:5000${cls.backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      };
    }
    return {
      background: defaultGradient
    };
  };

  return (
    <div
      onClick={onClick}
      className={`bg-white border-2 rounded-xl shadow-md hover:shadow-xl transition-all cursor-pointer overflow-hidden ${
        archived ? 'border-yellow-400 opacity-90' : 'border-gray-200'
      }`}
    >
      {/* ✅ Archived Badge */}
      {archived && (
        <div className="bg-yellow-400 text-yellow-900 text-center py-1 text-sm font-bold">
          📦 ARCHIVED - READ ONLY
        </div>
      )}

      {/* Header with actual background or gradient */}
      <div 
        className="h-32 relative"
        style={getBackgroundStyle()}
      >
        <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
        
        {/* Menu Button */}
        <div className="absolute top-3 right-3" ref={menuRef}>
          <button
            onClick={handleMenuClick}
            className="p-2 rounded-full bg-white bg-opacity-20 hover:bg-opacity-30 text-white transition-all"
          >
            <MoreVertical size={20} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
              {/* Teacher Options */}
              {user?.role === "teacher" && (
                <>
                  <button
                    onClick={(e) => handleActionClick(e, () => onEdit(cls))}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-left hover:bg-gray-50 text-gray-700 transition"
                  >
                    <Edit size={16} />
                    <span className="font-medium">Edit</span>
                  </button>

                  {!archived ? (
                    <button
                      onClick={(e) => handleActionClick(e, () => onArchive(cls._id))}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-left hover:bg-yellow-50 text-yellow-700 transition"
                    >
                      <Archive size={16} />
                      <span className="font-medium">Archive</span>
                    </button>
                  ) : (
                    <button
                      onClick={(e) => handleActionClick(e, () => onUnarchive(cls._id))}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-left hover:bg-blue-50 text-blue-700 transition"
                    >
                      <ArchiveRestore size={16} />
                      <span className="font-medium">Unarchive</span>
                    </button>
                  )}

                  <button
                    onClick={(e) => handleActionClick(e, () => onRequestDelete(cls._id, cls.name))}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-left hover:bg-red-50 text-red-700 transition border-t"
                  >
                    <Trash2 size={16} />
                    <span className="font-medium">Delete</span>
                  </button>
                </>
              )}

              {/* Student Option */}
              {user?.role === "student" && (
                <button
                  onClick={(e) => handleActionClick(e, () => onLeave(cls._id, cls.name))}
                  className="flex items-center gap-3 w-full px-4 py-2.5 text-left hover:bg-orange-50 text-orange-700 transition"
                >
                  <LogOut size={16} />
                  <span className="font-medium">Leave Class</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Archived Badge */}
        {archived && (
          <div className="absolute top-3 left-3">
            <span className="px-3 py-1 bg-yellow-400 text-yellow-900 rounded-full text-xs font-bold shadow-md">
              📦 Archived
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5">
        <h3 className="text-xl font-bold text-gray-800 mb-1 truncate group-hover:text-indigo-600 transition">
          {cls.name || cls.className}
        </h3>
        
        {/* Teacher info with profile image */}
        <div className="flex items-center gap-2 mb-3">
          <img
            src={cls.teacher?.profileImage 
              ? `http://localhost:5000${cls.teacher.profileImage}` 
              : "/default-avatar.png"}
            alt={cls.teacher?.fullName || "Teacher"}
            className="w-6 h-6 rounded-full object-cover border border-gray-200"
          />
          <p className="text-sm text-gray-500 truncate">
            {cls.teacher?.fullName || "Teacher"}
          </p>
        </div>

        {/* Info Grid */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <BookOpen size={16} className="text-blue-500" />
            <span className="font-medium">{cls.subject || "No Subject"}</span>
          </div>
          
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-1.5">
              <Users size={14} className="text-green-500" />
              <span>Section {cls.section}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={14} className="text-purple-500" />
              <span>Room {cls.room}</span>
            </div>
          </div>
        </div>

        {/* Class Code */}
        <div className="mt-4 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Class Code</span>
            <span className="text-sm font-bold text-indigo-600 tracking-wider bg-indigo-50 px-3 py-1 rounded-full">
              {cls.classCode}
            </span>
          </div>
        </div>
      </div>

      {/* Hover Effect Border */}
      <div className="absolute inset-0 border-2 border-transparent group-hover:border-indigo-400 rounded-2xl transition-all pointer-events-none"></div>
    </div>
  );
}
