import React, { useEffect, useState } from "react";
import { getInvitations, respondToInvitation } from "../api/invitation";
import { useRefresh } from "../context/RefreshContext";

export default function NotificationModal({ show, onClose, onActionComplete }) {
  const { triggerRefresh } = useRefresh();
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (show) {
      fetchInvitations();
      setMessage(null); // Clear previous messages
    }
  }, [show]);

  const fetchInvitations = async () => {
    setLoading(true);
    try {
      const res = await getInvitations();
      setInvitations(res.data || []);
    } catch (err) {
      console.error("❌ Error fetching invites:", err);
      setMessage("Failed to load invitations");
    } finally {
      setLoading(false);
    }
  };

  const handleResponse = async (inviteId, action) => {
    console.log("📤 Frontend sending:", { inviteId, action });
    console.log("📤 Action type:", typeof action, "Value:", `'${action}'`);
  
    try {
      // ✅ Get classId from the invitation before removing it
      const invitation = invitations.find(i => i._id === inviteId);
      const classId = invitation?.class?._id;
  
      const res = await respondToInvitation(inviteId, action);
      console.log("✅ Backend response:", res.data);
  
      // ✅ FIXED: Remove invitation from UI immediately
      setInvitations((prev) => prev.filter((i) => i._id !== inviteId));
  
      // ✅ Show success message
      if (action === "accept") {
        setMessage(`✅ Invitation accepted! You joined "${invitation?.class?.name}"`);
        
        // ✅ Trigger PeopleTab refresh
        if (classId) {
          triggerRefresh(`people-${classId}`);
        }
        
        // ✅ Refresh class list in sidebar/dashboard
        if (onActionComplete) {
          onActionComplete();
        }
      } else if (action === "decline") {
        setMessage(`❌ Invitation declined`);
      }
  
      // ✅ Clear message after 3 seconds
      setTimeout(() => {
        setMessage(null);
      }, 3000);
  
    } catch (err) {
      console.error("❌ Error responding:", err);
      console.error("❌ Error details:", err.response?.data);
      
      // ✅ Show specific error message from backend
      const errorMessage = err.response?.data?.message || "Failed to respond to the invitation.";
      setMessage(`⚠️ ${errorMessage}`);
      
      // ✅ Refetch to ensure UI is in sync
      fetchInvitations();
    }
  };

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-lg w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Invitations</h2>
          {invitations.length > 0 && (
            <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
              {invitations.length}
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : invitations.length === 0 ? (
          <div className="text-center py-8">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
            <p className="text-gray-500 mt-2">No pending invitations</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {invitations.map((inv) => (
              <div
                key={inv._id}
                className="border border-gray-200 p-4 rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">
                      {inv.class?.name || "Unnamed Class"}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      From: <span className="font-medium">{inv.sender?.fullName || "Unknown"}</span>
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Role: <span className="capitalize font-medium text-indigo-600">{inv.role || "N/A"}</span>
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleResponse(inv._id, "accept")}
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition font-medium"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleResponse(inv._id, "decline")}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition font-medium"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {message && (
          <div className={`mt-4 p-3 rounded-lg text-center font-medium ${
            message.includes("✅") 
              ? "bg-green-100 text-green-700" 
              : message.includes("❌")
              ? "bg-red-100 text-red-700"
              : "bg-blue-100 text-blue-700"
          }`}>
            {message}
          </div>
        )}

        <div className="mt-4 text-right">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg transition font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}