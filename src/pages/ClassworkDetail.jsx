import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import DashboardLayout from "./DashboardLayout";
import { useAuth } from "../context/AuthContext";
import {
  ArrowLeft,
  Calendar,
  Award,
  FileText,
  Paperclip,
  Upload,
  CheckCircle,
  Clock,
  Users,
  Download,
} from "lucide-react";

export default function ClassworkDetail() {
  const { classworkId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const classId = location.state?.classId;
  const classworkType = location.state?.classworkType;

  const [classwork, setClasswork] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [mySubmission, setMySubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [gradingSubmission, setGradingSubmission] = useState(null);

  // Submission form state
  const [comment, setComment] = useState("");
  const [files, setFiles] = useState([]);
  const [gradeValue, setGradeValue] = useState('');
  const [feedbackValue, setFeedbackValue] = useState('');

  const isTeacher = user?.role === "teacher";

  useEffect(() => {
    fetchClassworkDetail();
  }, [classworkId]);

  const fetchClassworkDetail = async () => {
    try {
      const token = localStorage.getItem("token");
      
      // 1. Fetch classwork
      const classworkRes = await axios.get(
        `http://localhost:5000/api/classwork/${classworkId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setClasswork(classworkRes.data);
      console.log('✅ Classwork found:', classworkRes.data);

      // 2. If it's a quiz/exam, fetch the Quiz data too
      if (classworkRes.data.classworkType === 'quiz' || classworkRes.data.classworkType === 'exam') {
        try {
          const quizzesRes = await axios.get(
            `http://localhost:5000/api/quizzes/class/${classId}/all`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          
          const matchingQuiz = quizzesRes.data.find(q => 
            q.title === classworkRes.data.title
          );
          
          if (matchingQuiz) {
            setQuiz(matchingQuiz);
            console.log('✅ Found matching quiz:', matchingQuiz._id);
            
            // Redirect to quiz/exam detail page
            navigate(`/class/${classId}/exam/${classworkId}`, { replace: true });
            return;
          }
        } catch (quizErr) {
          console.log('⚠️ Could not find quiz:', quizErr);
        }
      }

      // 3. For regular assignments, fetch submissions
      if (classworkRes.data.classworkType === 'assignment' || classworkRes.data.classworkType === 'material') {
        if (user?.role !== 'teacher') {
          checkMySubmission();
        } else {
          fetchSubmissions();
        }
      }

    } catch (error) {
      console.error("❌ Error fetching classwork:", error);
      if (error.response?.status === 404) {
        console.log('Classwork not found, ID:', classworkId);
      }
    } finally {
      setLoading(false);
    }
  };

  const checkMySubmission = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `http://localhost:5000/api/classwork/${classworkId}/my-submission`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data) {
        setMySubmission(res.data);
      }
    } catch (error) {
      console.log("No submission yet");
    }
  };

  const fetchSubmissions = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `http://localhost:5000/api/classwork/${classworkId}/submissions`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSubmissions(res.data || []);
    } catch (error) {
      console.error("Error fetching submissions:", error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const token = localStorage.getItem("token");
      const formData = new FormData();
      formData.append("comment", comment);
      files.forEach((file) => formData.append("attachments", file));

      await axios.post(
        `http://localhost:5000/api/classwork/${classworkId}/submit`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      alert("Submitted successfully!");
      setComment("");
      setFiles([]);
      checkMySubmission();
    } catch (error) {
      console.error("Submission error:", error);
      alert(error.response?.data?.message || "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnsubmit = async () => {
    if (!confirm("Are you sure you want to unsubmit? This will remove your submission.")) return;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(
        `http://localhost:5000/api/classwork/${classworkId}/unsubmit`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMySubmission(null);
      alert("Unsubmitted successfully! You can now resubmit your work.");
      fetchClassworkDetail(); // Refresh
    } catch (error) {
      alert(error.response?.data?.message || "Failed to unsubmit");
    }
  };

  const handleGradeSubmission = async (e) => {
    e.preventDefault();
    
    if (!gradingSubmission) return;

    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `http://localhost:5000/api/classwork/${classworkId}/submissions/${gradingSubmission._id}/grade`,
        {
          grade: Number(gradeValue),
          feedback: feedbackValue
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert('Graded successfully!');
      setGradingSubmission(null);
      setGradeValue('');
      setFeedbackValue('');
      fetchSubmissions();
    } catch (error) {
      console.error('Grading error:', error);
      alert('Failed to grade submission');
    }
  };

  if (loading) {
    return (
      <DashboardLayout role={user?.role}>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!classwork) {
    return (
      <DashboardLayout role={user?.role}>
        <div className="max-w-4xl mx-auto p-6 text-center">
          <FileText className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Classwork Not Found</h2>
          <button
            onClick={() => navigate(`/class/${classId}`)}
            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Back to Class
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const isPastDue = classwork.dueDate && new Date() > new Date(classwork.dueDate);

  return (
    <DashboardLayout role={user?.role}>
      <div className="max-w-6xl mx-auto p-6">
        {/* Back Button */}
        <button
          onClick={() => navigate(`/class/${classId}`)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6 font-medium"
        >
          <ArrowLeft size={20} />
          Back to Classwork
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header Card */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl shadow-xl p-8 text-white">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-3 bg-white/20 rounded-lg backdrop-blur">
                      <FileText size={28} />
                    </div>
                    <span className="px-4 py-1.5 bg-white/20 backdrop-blur rounded-full text-sm font-semibold uppercase">
                      {classwork.classworkType}
                    </span>
                  </div>
                  <h1 className="text-4xl font-bold mb-3">{classwork.title}</h1>
                  {classwork.instructions && (
                    <p className="text-white/90 text-lg leading-relaxed">
                      {classwork.instructions}
                    </p>
                  )}
                </div>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6">
                <div className="bg-white/10 backdrop-blur rounded-lg p-4">
                  <Award className="w-6 h-6 mb-2" />
                  <p className="text-sm opacity-90">Points</p>
                  <p className="text-2xl font-bold">{classwork.points || 0}</p>
                </div>
                {classwork.dueDate && (
                  <div className="bg-white/10 backdrop-blur rounded-lg p-4">
                    <Calendar className="w-6 h-6 mb-2" />
                    <p className="text-sm opacity-90">Due Date</p>
                    <p className="text-lg font-semibold">
                      {new Date(classwork.dueDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                )}
                {isTeacher && (
                  <div className="bg-white/10 backdrop-blur rounded-lg p-4">
                    <Users className="w-6 h-6 mb-2" />
                    <p className="text-sm opacity-90">Submitted</p>
                    <p className="text-2xl font-bold">{submissions.length}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Attachments */}
            {classwork.attachments && classwork.attachments.length > 0 && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Paperclip size={20} className="text-indigo-600" />
                  <h3 className="text-lg font-bold text-gray-800">
                    Attachments ({classwork.attachments.length})
                  </h3>
                </div>
                <div className="space-y-2">
                  {classwork.attachments.map((attachment, idx) => {
                    const fileName =
                      typeof attachment === "string"
                        ? attachment.split("/").pop()
                        : attachment.originalName || "File";
                    const filePath =
                      typeof attachment === "string"
                        ? attachment
                        : attachment.filePath;
                    const fullUrl = filePath.startsWith("http")
                      ? filePath
                      : `http://localhost:5000${filePath}`;

                    return (
                      <a
                        key={idx}
                        href={fullUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-4 p-4 bg-gray-50 hover:bg-indigo-50 rounded-lg transition group border border-gray-200"
                      >
                        <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-200 transition">
                          <Paperclip size={24} className="text-indigo-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 truncate group-hover:text-indigo-600 transition">
                            {fileName}
                          </p>
                          <p className="text-xs text-gray-500 uppercase">
                            {fileName.split(".").pop()} file
                          </p>
                        </div>
                        <Download
                          size={20}
                          className="text-gray-400 group-hover:text-indigo-600 transition"
                        />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Student Submission Form */}
            {!isTeacher && !mySubmission && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Upload size={22} className="text-indigo-600" />
                  Your Work
                </h3>

                {isPastDue && (
                  <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded">
                    <p className="text-red-700 font-medium">
                      ⚠️ This assignment is past due
                    </p>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Add a comment (optional)
                    </label>
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      rows="4"
                      placeholder="Share your thoughts or questions..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Attach files
                    </label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-indigo-400 transition">
                      <input
                        type="file"
                        multiple
                        onChange={(e) => setFiles(Array.from(e.target.files))}
                        className="hidden"
                        id="file-upload"
                      />
                      <label
                        htmlFor="file-upload"
                        className="cursor-pointer flex flex-col items-center"
                      >
                        <Upload size={40} className="text-gray-400 mb-2" />
                        <p className="text-sm text-gray-600 font-medium">
                          Click to upload or drag and drop
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          PDF, DOC, DOCX, images, etc.
                        </p>
                      </label>
                    </div>
                    {files.length > 0 && (
                      <div className="mt-3">
                        <p className="text-sm font-medium text-gray-700 mb-2">
                          Selected files:
                        </p>
                        <ul className="space-y-1">
                          {files.map((file, idx) => (
                            <li
                              key={idx}
                              className="text-sm text-gray-600 flex items-center gap-2"
                            >
                              <Paperclip size={14} />
                              {file.name}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => navigate(`/class/${classId}`)}
                      className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || (files.length === 0 && !comment.trim())}
                      className="px-6 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition flex items-center gap-2"
                    >
                      {submitting ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          Submitting...
                        </>
                      ) : (
                        <>
                          <CheckCircle size={18} />
                          Turn In
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Student: Already Submitted */}
            {!isTeacher && mySubmission && (
              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle size={24} className="text-green-600" />
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Submitted</h3>
                      <p className="text-sm text-gray-600">
                        {new Date(mySubmission.submittedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  {/* ✅ Show unsubmit button only if not past due */}
                  {!isPastDue && (
                    <button
                      onClick={handleUnsubmit}
                      className="px-4 py-2 text-sm text-red-600 hover:bg-red-50 border border-red-200 rounded-lg font-medium transition"
                    >
                      Unsubmit
                    </button>
                  )}
                </div>

                {mySubmission.comment && (
                  <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-700 mb-1">
                      Your comment:
                    </p>
                    <p className="text-gray-900">{mySubmission.comment}</p>
                  </div>
                )}

                {mySubmission.attachments && mySubmission.attachments.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Your files:
                    </p>
                    <div className="space-y-2">
                      {mySubmission.attachments.map((file, idx) => {
                        const fileName =
                          typeof file === "string" ? file.split("/").pop() : file.originalName;
                        const filePath = typeof file === "string" ? file : file.filePath;
                        const fullUrl = filePath.startsWith("http")
                          ? filePath
                          : `http://localhost:5000${filePath}`;

                        return (
                          <a
                            key={idx}
                            href={fullUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition"
                          >
                            <Paperclip size={18} className="text-gray-600" />
                            <span className="text-sm text-gray-900">{fileName}</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                {mySubmission.grade !== undefined && (
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm font-medium text-blue-900">
                      Grade: {mySubmission.grade} / {classwork.points}
                    </p>
                    {mySubmission.feedback && (
                      <p className="text-sm text-blue-800 mt-2">
                        Feedback: {mySubmission.feedback}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Teacher: View Submissions */}
            {isTeacher && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Users size={22} className="text-indigo-600" />
                  Student Submissions ({submissions.length})
                </h3>

                {submissions.length === 0 ? (
                  <div className="text-center py-12">
                    <Clock size={48} className="text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">No submissions yet</p>
                    <p className="text-gray-400 text-sm mt-1">
                      Students haven't turned in their work
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {submissions.map((sub) => (
                      <div
                        key={sub._id}
                        className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                              <span className="text-indigo-600 font-semibold">
                                {sub.studentId?.fullName?.[0] || "S"}
                              </span>
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">
                                {sub.studentId?.fullName || "Unknown Student"}
                              </p>
                              <p className="text-sm text-gray-500">
                                Submitted: {new Date(sub.submittedAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            {sub.grade !== undefined ? (
                              <div>
                                <p className="text-lg font-bold text-green-600">
                                  {sub.grade} / {classwork.points}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {Math.round((sub.grade / classwork.points) * 100)}%
                                </p>
                              </div>
                            ) : (
                              <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-sm font-medium rounded-full">
                                Not Graded
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Comment */}
                        {sub.comment && (
                          <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                            <p className="text-sm font-medium text-gray-700 mb-1">
                              Student comment:
                            </p>
                            <p className="text-sm text-gray-900">{sub.comment}</p>
                          </div>
                        )}

                        {/* Attachments */}
                        {sub.attachments && sub.attachments.length > 0 && (
                          <div className="mb-3">
                            <p className="text-sm font-medium text-gray-700 mb-2">
                              Attachments:
                            </p>
                            <div className="space-y-1">
                              {sub.attachments.map((file, idx) => {
                                const fileName =
                                  typeof file === "string"
                                    ? file.split("/").pop()
                                    : file.originalName;
                                const filePath =
                                  typeof file === "string" ? file : file.filePath;
                                const fullUrl = filePath.startsWith("http")
                                  ? filePath
                                  : `http://localhost:5000${filePath}`;

                                return (
                                  <a
                                    key={idx}
                                    href={fullUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 hover:underline"
                                  >
                                    <Paperclip size={14} />
                                    {fileName}
                                  </a>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Feedback */}
                        {sub.feedback && (
                          <div className="mb-3 p-3 bg-blue-50 rounded-lg">
                            <p className="text-sm font-medium text-blue-900 mb-1">
                              Your feedback:
                            </p>
                            <p className="text-sm text-blue-800">{sub.feedback}</p>
                          </div>
                        )}

                        {/* Grade Button */}
                        <button
                          onClick={() => {
                            setGradingSubmission(sub);
                            setGradeValue(sub.grade || '');
                            setFeedbackValue(sub.feedback || '');
                          }}
                          className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
                        >
                          {sub.grade !== undefined ? 'Update Grade' : 'Grade Submission'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Status Card */}
            <div
              className={`rounded-xl shadow-md p-5 ${
                mySubmission
                  ? "bg-green-50 border-2 border-green-200"
                  : isPastDue
                  ? "bg-red-50 border-2 border-red-200"
                  : "bg-blue-50 border-2 border-blue-200"
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                {mySubmission ? (
                  <CheckCircle size={24} className="text-green-600" />
                ) : isPastDue ? (
                  <Clock size={24} className="text-red-600" />
                ) : (
                  <Clock size={24} className="text-blue-600" />
                )}
                <h3 className="font-bold text-lg">
                  {mySubmission ? "Turned In" : isPastDue ? "Missing" : "Assigned"}
                </h3>
              </div>
              <p className="text-sm text-gray-700">
                {mySubmission
                  ? "You submitted this assignment"
                  : isPastDue
                  ? "This assignment is past due"
                  : "Complete and turn in your work"}
              </p>
            </div>

            {/* Due Date Card */}
            {classwork.dueDate && (
              <div className="bg-white rounded-xl shadow-md p-5">
                <h3 className="font-semibold mb-3 text-gray-800">Due Date</h3>
                <div className="flex items-center gap-3">
                  <Calendar size={20} className="text-indigo-600" />
                  <div>
                    <p className="font-semibold text-gray-900">
                      {new Date(classwork.dueDate).toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                    <p className="text-sm text-gray-600">
                      {new Date(classwork.dueDate).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grading Modal */}
      {gradingSubmission && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 shadow-xl w-full max-w-md">
            <h3 className="text-xl font-bold mb-4">
              Grade Submission - {gradingSubmission.studentId?.fullName}
            </h3>

            <form onSubmit={handleGradeSubmission} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Grade (out of {classwork.points})
                </label>
                <input
                  type="number"
                  min="0"
                  max={classwork.points}
                  value={gradeValue}
                  onChange={(e) => setGradeValue(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder={`Enter grade (0-${classwork.points})`}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Feedback (optional)
                </label>
                <textarea
                  value={feedbackValue}
                  onChange={(e) => setFeedbackValue(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows="4"
                  placeholder="Provide feedback to the student..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setGradingSubmission(null);
                    setGradeValue('');
                    setFeedbackValue('');
                  }}
                  className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition"
                >
                  Save Grade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
