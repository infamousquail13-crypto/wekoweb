import { useState, useEffect } from "react";
import InviteModal from "../../components/InviteModal";
import { fetchPeople } from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { useRefresh } from "../../context/RefreshContext";
import API from "../../api/axios";

export default function PeopleTab({ classId, cls, user, onMessageUser, archived = false }) {
  const { refreshTriggers } = useRefresh();
  const [people, setPeople] = useState({ teacher: null, teachers: [], students: [] });
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteRole, setInviteRole] = useState("teacher");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(null);

  const getPeople = async () => {
    try {
      const res = await fetchPeople(classId);
      setPeople(res.data);
    } catch (err) {
      console.error("Error fetching people:", err);
    }
  };

  useEffect(() => {
    getPeople();
  }, [classId, refreshTriggers[`people-${classId}`]]);

  // Check if current user is main teacher
  const isMainTeacher = user && people.teacher?._id === user._id;
  
  // Check if current user can manage (main teacher or co-teacher)
  const canManage = user && (
    people.teacher?._id === user._id ||
    people.teachers?.some(t => t._id === user._id)
  );

  const handleRemove = async (userId, role) => {
    try {
      await API.post(`/classes/${classId}/remove-member`, { userId, role });
      setShowRemoveConfirm(null);
      setOpenMenuId(null);
      getPeople(); // Refresh the list
    } catch (err) {
      console.error("Error removing member:", err);
      alert(err.response?.data?.message || "Failed to remove member");
    }
  };

  const toggleMenu = (id) => {
    setOpenMenuId(openMenuId === id ? null : id);
  };

  return (
    <div>
      {/* ✅ Archive Warning */}
      {archived && (
        <div className="mb-4 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded">
          <p className="text-yellow-800 font-medium">
            ⚠️ This class is archived. You cannot message or modify members.
          </p>
        </div>
      )}

      {/* Teacher Section */}
      <div className="flex justify-between items-center mb-2">
        <h3 className="font-bold text-lg">Teachers</h3>
        {canManage && (
          <button
            onClick={() => {
              setInviteRole("teacher");
              setShowInviteModal(true);
            }}
            className="px-3 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition text-sm"
          >
            + Invite Teacher
          </button>
        )}
      </div>

      {/* Main teacher */}
      <div className="border-b mb-4 pb-4">
        <div className="flex items-center gap-3 p-2 rounded hover:bg-gray-50">
          <img
            src={people.teacher?.profileImage ? `http://localhost:5000${people.teacher.profileImage}` : "/default-avatar.png"}
            alt={people.teacher?.fullName || "Teacher"}
            className="w-12 h-12 rounded-full object-cover"
          />
          <div className="flex-1">
            <p className="font-medium">{people.teacher?.fullName || "Unknown Teacher"}</p>
            <p className="text-xs text-gray-500">Main Teacher</p>
          </div>
        </div>

        {/* Co-teachers */}
        {people.teachers && people.teachers.length > 0 && (
          <div className="mt-2 space-y-1">
            {people.teachers.map(coTeacher => (
              <div key={coTeacher._id} className="flex items-center gap-3 p-2 rounded hover:bg-gray-50 relative">
                <img
                  src={coTeacher.profileImage ? `http://localhost:5000${coTeacher.profileImage}` : "/default-avatar.png"}
                  alt={coTeacher.fullName || "Co-Teacher"}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div className="flex-1">
                  <p className="font-medium">{coTeacher.fullName || "Unnamed Co-Teacher"}</p>
                  <p className="text-xs text-gray-500">Co-Teacher</p>
                </div>
                
                {/* 3-dot menu - Only main teacher can remove co-teachers */}
                {isMainTeacher && (
                  <div className="relative">
                    <button
                      onClick={() => toggleMenu(`teacher-${coTeacher._id}`)}
                      className="p-2 hover:bg-gray-200 rounded-full transition"
                    >
                      <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                      </svg>
                    </button>
                    
                    {openMenuId === `teacher-${coTeacher._id}` && (
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                        <button
                          onClick={() => {
                            setShowRemoveConfirm({ id: coTeacher._id, name: coTeacher.fullName, role: 'teacher' });
                            setOpenMenuId(null);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-red-50 text-red-600 rounded-t-lg transition"
                        >
                          🗑️ Remove
                        </button>
                        <button
                          onClick={() => {
                            alert("Message feature coming soon!");
                            setOpenMenuId(null);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-gray-50 text-gray-700 rounded-b-lg transition"
                        >
                          💬 Message
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Students Section */}
      <div className="flex justify-between items-center mt-6 mb-2">
        <h3 className="font-bold text-lg">Students ({people.students?.length || 0})</h3>
        {canManage && (
          <button
            onClick={() => {
              setInviteRole("student");
              setShowInviteModal(true);
            }}
            className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition text-sm"
          >
            + Invite Student
          </button>
        )}
      </div>

      {people.students && people.students.length > 0 ? (
        <div className="space-y-1">
          {people.students.map(student => (
            <div key={student._id} className="flex items-center gap-3 p-2 rounded hover:bg-gray-50 relative">
              <img
                src={student.profileImage ? `http://localhost:5000${student.profileImage}` : "/default-avatar.png"}
                alt={student.fullName || "Student"}
                className="w-12 h-12 rounded-full object-cover"
              />
              <div className="flex-1">
                <p className="font-medium">{student.fullName || "Unnamed Student"}</p>
                <p className="text-xs text-gray-500">Student</p>
              </div>
              
              {/* 3-dot menu - Main teacher or co-teachers can remove students */}
              {canManage && (
                <div className="relative">
                  <button
                    onClick={() => toggleMenu(`student-${student._id}`)}
                    className="p-2 hover:bg-gray-200 rounded-full transition"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                    </svg>
                  </button>
                  
                  {openMenuId === `student-${student._id}` && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                      <button
                        onClick={() => {
                          setShowRemoveConfirm({ id: student._id, name: student.fullName, role: 'student' });
                          setOpenMenuId(null);
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-red-50 text-red-600 rounded-t-lg transition"
                      >
                        🗑️ Remove
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-500 text-center py-8">No students yet.</p>
      )}

      {/* Remove Confirmation Modal */}
      {showRemoveConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <h3 className="text-lg font-bold mb-2">Remove Member</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to remove <strong>{showRemoveConfirm.name}</strong> from this class?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowRemoveConfirm(null)}
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded transition"
              >
                Cancel
              </button>
              <button
                onClick={() => handleRemove(showRemoveConfirm.id, showRemoveConfirm.role)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <InviteModal
          show={showInviteModal}
          classId={classId}
          userRole={inviteRole}
          onClose={() => setShowInviteModal(false)}
          onInviteSent={getPeople}
        />
      )}

      {/* Click outside to close menu */}
      {openMenuId && (
        <div 
          className="fixed inset-0 z-0" 
          onClick={() => setOpenMenuId(null)}
        />
      )}
    </div>
  );
}