import { useState } from "react";
import { useParams, useHistory } from "react-router-dom";
import axios from "axios";

export default function ClassworkForm() {
  const { classId } = useParams();
  const history = useHistory();

  const [classworkType, setClassworkType] = useState("assignment");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [points, setPoints] = useState(0);
  const [dueDate, setDueDate] = useState(""); // format: "YYYY-MM-DD"
  const [manualTime, setManualTime] = useState(""); // typed time
  const [selectedTime, setSelectedTime] = useState(""); // dropdown time
  const [file, setFile] = useState(null);

  // Generate time options (every 15 min)
  const timeOptions = [];
  for (let h = 1; h <= 12; h++) {
    for (let m = 0; m < 60; m += 15) {
      const hh = h.toString().padStart(2, "0");
      const mm = m.toString().padStart(2, "0");
      timeOptions.push(`${hh}:${mm} AM`);
      timeOptions.push(`${hh}:${mm} PM`);
    }
  }

  const handleFileChange = (e) => setFile(e.target.files[0]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Determine final time
    const dueTime = manualTime || selectedTime;
    if (!dueDate || !dueTime) {
      return alert("Please provide both due date and time.");
    }

    // Combine date + time
    let combinedDueDate;
    try {
      combinedDueDate = new Date(`${dueDate} ${dueTime}`);
      if (isNaN(combinedDueDate.getTime())) {
        throw new Error("Invalid date/time format");
      }
    } catch (err) {
      return alert("Invalid date or time format. Example: 03:30 PM");
    }

    const formData = new FormData();
    formData.append("classId", classId);
    formData.append("classworkType", classworkType);
    formData.append("title", title);
    formData.append("instructions", details);
    formData.append("points", points);
    formData.append("dueDate", combinedDueDate.toISOString());
    if (file) formData.append("file", file);

    try {
      const token = localStorage.getItem("token");
      await axios.post(`http://localhost:5000/api/classwork/add`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      history.push(`/class/${classId}`);
    } catch (err) {
      console.error("Error adding classwork:", err);
      alert("Failed to add classwork. Please try again.");
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-4">Create New Classwork</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block mb-1 font-semibold">Classwork Type</label>
          <select
            value={classworkType}
            onChange={(e) => setClassworkType(e.target.value)}
            required
            className="w-full border rounded px-2 py-1"
          >
            <option value="assignment">Assignment</option>
            <option value="quiz">Quiz</option>
            <option value="question">Exam</option>
          </select>
        </div>

        <div>
          <label className="block mb-1 font-semibold">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full border rounded px-2 py-1"
          />
        </div>

        <div>
          <label className="block mb-1 font-semibold">Details</label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full border rounded px-2 py-1"
          />
        </div>

        <div>
          <label className="block mb-1 font-semibold">Points</label>
          <input
            type="number"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            className="w-full border rounded px-2 py-1"
          />
        </div>

        <div>
          <label className="block mb-1 font-semibold">Due12 Date</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
            className="w-full border rounded px-2 py-1"
          />
        </div>

        <div>
          <label className="block mb-1 font-semibold">Due Time (Type or Select)</label>
          <div className="flex gap-2 items-center">
            <input
              type="text"
              placeholder="hh:mm AM/PM"
              value={manualTime}
              onChange={(e) => setManualTime(e.target.value)}
              className="border px-2 py-1 rounded w-36"
            />
            <select
              value={selectedTime}
              onChange={(e) => setSelectedTime(e.target.value)}
              className="border px-2 py-1 rounded w-36"
            >
              <option value="">Select time</option>
              {timeOptions.map((t, idx) => (
                <option key={idx} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block mb-1 font-semibold">Attach File</label>
          <input type="file" onChange={handleFileChange} />
        </div>

        <button
          type="submit"
          className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
        >
          Publish
        </button>
      </form>
    </div>
  );
}
