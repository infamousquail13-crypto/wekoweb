// src/pages/teacher/ClassList.jsx
import { useState } from "react";

export default function ClassList() {
  const [classes, setClasses] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [className, setClassName] = useState("");

  const addClass = () => {
    if (!className.trim()) return;
    setClasses([...classes, { id: Date.now(), name: className }]);
    setClassName(""); // clear input
    setShowModal(false); // close modal
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-semibold">My Classes</h2>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Add Class
        </button>
      </div>

      {/* Class Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
        {classes.map((cls) => (
          <div key={cls.id} className="bg-white shadow rounded p-4">
            <h3 className="text-lg font-medium">{cls.name}</h3>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white p-6 rounded shadow w-80"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-4">Add New Class</h3>
            <input
              type="text"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="Class Name"
              className="w-full border rounded px-2 py-1 mb-3"
            />
            <div className="flex justify-end space-x-2">
              <button
                className="px-3 py-1 bg-gray-300 rounded"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button
                className="px-3 py-1 bg-blue-600 text-white rounded"
                onClick={addClass}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
