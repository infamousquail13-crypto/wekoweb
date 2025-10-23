// src/components/InviteModal.jsx
import React, { useState } from "react";
import { sendInvitation } from "../api/invitation";

export default function InviteModal({ show, onClose, classId, userRole, onInviteSent }) {
  const [inviteEmail, setInviteEmail] = useState("");
  const [message, setMessage] = useState(null);

  if (!show) return null;

  const handleSendInvite = async () => {
    if (!inviteEmail.trim()) {
      setMessage({ text: "Please enter an email.", type: "error" });
      return;
    }
  
    try {
      console.log("Sending invite with:", { classId, email: inviteEmail, role: userRole });
      const response = await sendInvitation({ classId, email: inviteEmail, role: userRole });
      console.log("Server response:", response.data);
  
      setMessage({ text: response.data.message || "Invitation sent successfully!", type: "success" });
  
      // Keep modal open for a bit so user can see success message
      setTimeout(() => {
        setInviteEmail("");
        if (onInviteSent) onInviteSent();
        onClose();
      }, 1500);
    } catch (err) {
      console.error("Error sending invite:", err.response ? err.response.data : err.message);
      setMessage({
        text: err.response?.data?.message || "Failed to send invitation.",
        type: "error",
      });
    }
  };
  

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-white p-6 rounded-xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold mb-4">Invite {userRole}</h3>
        <input
          type="email"
          value={inviteEmail}
          onChange={(e) => setInviteEmail(e.target.value)}
          placeholder={`Enter ${userRole}'s email`}
          className="w-full border rounded p-2 mb-4"
        />
        {message && (
          <p className={`mb-2 ${message.type === "success" ? "text-green-600" : "text-red-600"}`}>
            {message.text}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded">
            Cancel
          </button>
          <button
            onClick={handleSendInvite}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Send Invite
          </button>
        </div>
      </div>
    </div>
  );
}
