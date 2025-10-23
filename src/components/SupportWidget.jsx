// src/components/SupportWidget.jsx
import { useState } from "react";
import { FiMessageCircle, FiX, FiSend, FiPaperclip } from "react-icons/fi";
import API from "../api/axios";

export default function SupportWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    subject: "",
    description: "",
    category: "technical",
    priority: "medium"
  });
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!formData.subject || !formData.description) {
      alert("Please fill in all required fields");
      return;
    }

    setSubmitting(true);

    try {
      const data = new FormData();
      data.append("subject", formData.subject);
      data.append("description", formData.description);
      data.append("category", formData.category);
      data.append("priority", formData.priority);

      files.forEach(file => {
        data.append("attachments", file);
      });

      await API.post("/support", data, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setSuccess(true);
      setFormData({
        subject: "",
        description: "",
        category: "technical",
        priority: "medium"
      });
      setFiles([]);

      setTimeout(() => {
        setSuccess(false);
        setIsOpen(false);
      }, 3000);
    } catch (err) {
      console.error("Error submitting ticket:", err);
      alert("Failed to submit ticket");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (e) => {
    setFiles(Array.from(e.target.files));
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 transition-all z-50 flex items-center justify-center hover:scale-110"
        title="Contact Support"
      >
        {isOpen ? <FiX size={24} /> : <FiMessageCircle size={24} />}
      </button>

      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 bg-white rounded-lg shadow-2xl z-50 max-h-[600px] flex flex-col overflow-hidden">
          <div className="bg-indigo-600 text-white p-4 rounded-t-lg">
            <h3 className="font-bold text-lg">Contact Wekolab Support</h3>
            <p className="text-sm text-indigo-100">We're here to help!</p>
          </div>

          {success ? (
            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FiSend size={32} className="text-green-600" />
              </div>
              <h4 className="font-bold text-lg mb-2">Ticket Submitted!</h4>
              <p className="text-gray-600 text-sm">
                We'll get back to you within 24 hours.
              </p>
            </div>
          ) : (
            <div className="p-4 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Brief description of your issue"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="technical">Technical Issue</option>
                  <option value="recovery">Data Recovery</option>
                  <option value="bug">Bug Report</option>
                  <option value="feature">Feature Request</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Describe your issue in detail..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Attachments (Optional)
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                  <input
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                    accept="image/*,.pdf,.doc,.docx"
                  />
                  <label
                    htmlFor="file-upload"
                    className="cursor-pointer flex flex-col items-center"
                  >
                    <FiPaperclip size={24} className="text-gray-400 mb-2" />
                    <span className="text-sm text-gray-600">
                      Click to upload files
                    </span>
                    <span className="text-xs text-gray-400 mt-1">
                      Max 5 files, 10MB each
                    </span>
                  </label>
                </div>
                {files.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {files.map((file, idx) => (
                      <div key={idx} className="text-xs text-gray-600 flex items-center gap-2">
                        <FiPaperclip size={12} />
                        {file.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed font-medium flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Submitting...
                  </>
                ) : (
                  <>
                    <FiSend />
                    Submit Ticket
                  </>
                )}
              </button>

              <p className="text-xs text-gray-500 text-center">
                Response time: Usually within 24 hours
              </p>
            </div>
          )}
        </div>
      )}
    </>
  );
}