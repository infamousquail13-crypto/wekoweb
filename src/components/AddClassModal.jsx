import { useState } from "react";

function AddClassModal({ isOpen, onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    className: "",
    subject: "",
    section: "",
    room: "",
  });

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
    setFormData({ className: "", subject: "", section: "", room: "" });
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4">
        {/* Header */}
        <div className="flex justify-between items-center border-b px-8 py-5">
          <h2 className="text-3xl font-bold text-gray-800">Add New Class</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800 text-3xl"
          >
            ✖
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div>
            <label className="block text-base font-medium text-gray-700">
              Class Name
            </label>
            <input
              type="text"
              name="className"
              value={formData.className}
              onChange={handleChange}
              required
              className="mt-2 w-full border rounded-lg px-5 py-4 text-xl focus:outline-none focus:ring-4 focus:ring-blue-400"
              placeholder="e.g. Grade 10 - Science"
            />
          </div>

          <div>
            <label className="block text-base font-medium text-gray-700">
              Subject
            </label>
            <input
              type="text"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              required
              className="mt-2 w-full border rounded-lg px-5 py-4 text-xl focus:outline-none focus:ring-4 focus:ring-blue-400"
              placeholder="e.g. Physics"
            />
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-base font-medium text-gray-700">
                Section
              </label>
              <input
                type="text"
                name="section"
                value={formData.section}
                onChange={handleChange}
                required
                className="mt-2 w-full border rounded-lg px-5 py-4 text-xl focus:outline-none focus:ring-4 focus:ring-blue-400"
                placeholder="e.g. A"
              />
            </div>
            <div>
              <label className="block text-base font-medium text-gray-700">
                Room
              </label>
              <input
                type="text"
                name="room"
                value={formData.room}
                onChange={handleChange}
                required
                className="mt-2 w-full border rounded-lg px-5 py-4 text-xl focus:outline-none focus:ring-4 focus:ring-blue-400"
                placeholder="e.g. 101"
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex justify-end space-x-5 pt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-4 rounded-lg border text-lg text-gray-700 bg-gray-100 hover:bg-gray-200 hover:scale-105 transition-transform"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-4 rounded-lg bg-blue-600 text-lg font-semibold text-white hover:bg-blue-700 hover:scale-105 transition-transform"
            >
              Save Class
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddClassModal;
