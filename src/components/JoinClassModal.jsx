import { useState } from "react";
import axios from "axios";

export default function JoinClassModal({ isOpen, onClose, onJoined }) {
  const [classCode, setClassCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleJoin = async () => {
    if (!classCode.trim()) return;

    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(
        "http://localhost:5000/api/classes/join",
        { classCode },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      onJoined(res.data.class); // update student dashboard
      onClose(); // close modal
    } catch (err) {
      setError(err.response?.data?.message || "Failed to join class");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 w-96">
        <h2 className="text-xl font-bold mb-4">Join Class</h2>
        <input
          type="text"
          placeholder="Enter Class Code"
          className="w-full border rounded px-3 py-2 mb-4"
          value={classCode}
          onChange={(e) => setClassCode(e.target.value.toUpperCase())}
        />
        {error && <p className="text-red-500 mb-2">{error}</p>}
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded border hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleJoin}
            className="px-4 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-700"
            disabled={loading}
          >
            {loading ? "Joining..." : "Join"}
          </button>
        </div>
      </div>
    </div>
  );
}
