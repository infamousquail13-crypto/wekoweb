import { useState } from "react";

export default function ClassworkModal({ type, onClose, onSubmit }) {
  const [form, setForm] = useState({
    title: "",
    instructions: "",
    dueDate: "",
    points: "",
  });
  const [files, setFiles] = useState([]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setFiles(Array.from(e.target.files)); // store files in state
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // 🔹 Build FormData
    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      formData.append(key, value);
    });
    files.forEach((file) => {
      formData.append("attachments", file); // matches backend field name
    });

    onSubmit(formData); // pass FormData to parent
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-20">
      <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-lg">
        {/* Modal Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">New {type}</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-black text-xl font-bold"
          >
            ✕
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="Title (Required)"
            className="w-full border p-2 rounded"
            required
          />
          <textarea
            name="instructions"
            value={form.instructions}
            onChange={handleChange}
            placeholder="Instructions (Optional)"
            className="w-full border p-2 rounded"
          />
          <input
            type="date"
            name="dueDate"
            value={form.dueDate}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />
          <input
            type="number"
            name="points"
            value={form.points}
            onChange={handleChange}
            placeholder="Points"
            className="w-full border p-2 rounded"
          />

          {/* File Upload */}
          <input
            type="file"
            name="attachments"
            multiple
            onChange={handleFileChange}
            className="w-full p-2 border rounded"
          />

          {/* Preview selected files */}
          {files.length > 0 && (
            <div className="text-sm text-gray-600">
              <p className="font-medium">Selected files:</p>
              <ul className="list-disc list-inside">
                {files.map((file, idx) => (
                  <li key={idx}>{file.name}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="bg-gray-300 px-4 py-2 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-green-600 text-white px-4 py-2 rounded"
            >
              Submit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
