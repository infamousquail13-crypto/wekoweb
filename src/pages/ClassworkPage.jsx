import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ClassworkModal from "../components/ClassworkModal";
import axios from "axios";

export default function ClassworkPage() {
  const [showDropdown, setShowDropdown] = useState(false);
  const [modalType, setModalType] = useState(null);
  const [classworkList, setClassworkList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState({ show: false, message: '', type: '' });
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'assignment', 'quiz', 'exam', 'material'
  
  const navigate = useNavigate();
  const { classId } = useParams();

  useEffect(() => {
    fetchClasswork();
  }, [classId]);

  const showNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: '' });
    }, 5000);
  };

  const fetchClasswork = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:5000/api/classwork/class/${classId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('📚 Fetched classwork:', response.data);
      setClassworkList(response.data);
    } catch (error) {
      console.error('Error fetching classwork:', error);
      showNotification('Failed to load classwork', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (type) => {
    setShowDropdown(false);

    if (type === "Quiz") {
      navigate(`/class/${classId}/quiz/new`);
    } else if (type === "Exam") {
      navigate(`/class/${classId}/exam/new`);
    } else {
      setModalType(type);
    }
  };

  const handleSubmit = async (formData) => {
    try {
      const token = localStorage.getItem('token');
      
      formData.append('classId', classId);
      formData.append('classworkType', modalType.toLowerCase());

      const response = await axios.post('http://localhost:5000/api/classwork/add', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      console.log('✅ Classwork created:', response.data);
      showNotification(`${modalType} created successfully!`, 'success');
      setModalType(null);
      fetchClasswork();
    } catch (error) {
      console.error('❌ Error creating classwork:', error);
      showNotification('Failed to create classwork', 'error');
    }
  };

  const handleDelete = async (classworkId) => {
    if (!window.confirm('Are you sure you want to delete this classwork?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/classwork/${classworkId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      showNotification('Classwork deleted successfully', 'success');
      fetchClasswork();
    } catch (error) {
      console.error('Error deleting classwork:', error);
      showNotification('Failed to delete classwork', 'error');
    }
  };

  // Filter classwork based on active tab
  const filteredClasswork = activeTab === 'all' 
    ? classworkList 
    : classworkList.filter(item => item.classworkType === activeTab);

  // Count by type
  const counts = {
    all: classworkList.length,
    assignment: classworkList.filter(item => item.classworkType === 'assignment').length,
    quiz: classworkList.filter(item => item.classworkType === 'quiz').length,
    exam: classworkList.filter(item => item.classworkType === 'exam').length,
    material: classworkList.filter(item => item.classworkType === 'material').length,
  };

  const getClassworkIcon = (type) => {
    const icons = {
      assignment: '📝',
      quiz: '❓',
      exam: '📋',
      material: '📚'
    };
    return icons[type] || '📄';
  };

  const formatDate = (date) => {
    if (!date) return 'No due date';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Notification */}
      {notification.show && (
        <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg z-50 ${
          notification.type === 'success' ? 'bg-green-500' : 
          notification.type === 'error' ? 'bg-red-500' : 'bg-blue-500'
        } text-white`}>
          {notification.message}
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Classwork</h1>
        
        {/* Add Classwork Dropdown */}
        <div className="relative">
          <button
            className="bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <span className="text-xl">+</span>
            <span>Create</span>
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-56 bg-white border rounded-lg shadow-xl z-10">
              <button
                className="w-full text-left px-4 py-3 hover:bg-gray-50 transition flex items-center gap-3 border-b"
                onClick={() => handleSelect("Assignment")}
              >
                <span className="text-2xl">📝</span>
                <div>
                  <div className="font-medium">Assignment</div>
                  <div className="text-xs text-gray-500">Regular homework</div>
                </div>
              </button>
              <button
                className="w-full text-left px-4 py-3 hover:bg-gray-50 transition flex items-center gap-3 border-b"
                onClick={() => handleSelect("Quiz")}
              >
                <span className="text-2xl">❓</span>
                <div>
                  <div className="font-medium">Quiz</div>
                  <div className="text-xs text-gray-500">Short assessment</div>
                </div>
              </button>
              <button
                className="w-full text-left px-4 py-3 hover:bg-gray-50 transition flex items-center gap-3 border-b"
                onClick={() => handleSelect("Exam")}
              >
                <span className="text-2xl">📋</span>
                <div>
                  <div className="font-medium">Exam</div>
                  <div className="text-xs text-gray-500">Major assessment</div>
                </div>
              </button>
              <button
                className="w-full text-left px-4 py-3 hover:bg-gray-50 transition flex items-center gap-3"
                onClick={() => handleSelect("Material")}
              >
                <span className="text-2xl">📚</span>
                <div>
                  <div className="font-medium">Material</div>
                  <div className="text-xs text-gray-500">Reading material</div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-t-lg transition ${
            activeTab === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All ({counts.all})
        </button>
        <button
          onClick={() => setActiveTab('assignment')}
          className={`px-4 py-2 rounded-t-lg transition flex items-center gap-2 ${
            activeTab === 'assignment'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <span>📝</span>
          <span>Assignments ({counts.assignment})</span>
        </button>
        <button
          onClick={() => setActiveTab('quiz')}
          className={`px-4 py-2 rounded-t-lg transition flex items-center gap-2 ${
            activeTab === 'quiz'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <span>❓</span>
          <span>Quizzes ({counts.quiz})</span>
        </button>
        <button
          onClick={() => setActiveTab('exam')}
          className={`px-4 py-2 rounded-t-lg transition flex items-center gap-2 ${
            activeTab === 'exam'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <span>📋</span>
          <span>Exams ({counts.exam})</span>
        </button>
        <button
          onClick={() => setActiveTab('material')}
          className={`px-4 py-2 rounded-t-lg transition flex items-center gap-2 ${
            activeTab === 'material'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <span>📚</span>
          <span>Materials ({counts.material})</span>
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading classwork...</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredClasswork.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <div className="text-6xl mb-4">
            {activeTab === 'all' ? '📚' : getClassworkIcon(activeTab)}
          </div>
          <p className="text-xl text-gray-500 mb-2">
            No {activeTab === 'all' ? 'classwork' : `${activeTab}s`} yet
          </p>
          <p className="text-gray-400">
            Click "Create" to add your first {activeTab === 'all' ? 'classwork' : activeTab}
          </p>
        </div>
      )}

      {/* Classwork List */}
      {!loading && filteredClasswork.length > 0 && (
        <div className="space-y-3">
          {filteredClasswork.map((item) => (
            <div
              key={item._id}
              className="bg-white border-l-4 rounded-lg p-5 hover:shadow-md transition cursor-pointer"
              style={{
                borderLeftColor: 
                  item.classworkType === 'assignment' ? '#3b82f6' :
                  item.classworkType === 'quiz' ? '#10b981' :
                  item.classworkType === 'exam' ? '#ef4444' :
                  '#8b5cf6'
              }}
              onClick={() => navigate(`/class/${classId}/classwork/${item._id}`)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-4 flex-1">
                  {/* Icon */}
                  <div className="text-4xl">
                    {getClassworkIcon(item.classworkType)}
                  </div>

                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-lg">{item.title}</h3>
                      <span className={`px-2 py-0.5 text-xs rounded-full ${
                        item.classworkType === 'assignment' ? 'bg-blue-100 text-blue-700' :
                        item.classworkType === 'quiz' ? 'bg-green-100 text-green-700' :
                        item.classworkType === 'exam' ? 'bg-red-100 text-red-700' :
                        'bg-purple-100 text-purple-700'
                      }`}>
                        {item.classworkType}
                      </span>
                    </div>
                    
                    {item.instructions && (
                      <p className="text-gray-600 text-sm line-clamp-2 mb-2">
                        {item.instructions}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      {item.points > 0 && (
                        <span className="flex items-center gap-1">
                          <span>📊</span>
                          <span>{item.points} points</span>
                        </span>
                      )}
                      {item.dueDate && (
                        <span className="flex items-center gap-1">
                          <span>📅</span>
                          <span>Due: {formatDate(item.dueDate)}</span>
                        </span>
                      )}
                      {item.createdBy && (
                        <span className="flex items-center gap-1">
                          <span>👤</span>
                          <span>{item.createdBy.fullName || 'Teacher'}</span>
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <span>✍️</span>
                        <span>{item.submissions?.length || 0} submissions</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Delete Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(item._id);
                  }}
                  className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded transition"
                  title="Delete classwork"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalType && (
        <ClassworkModal
          type={modalType}
          onClose={() => setModalType(null)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}