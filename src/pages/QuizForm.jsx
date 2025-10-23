// QuizForm.jsx - Updated with success notification
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from '../api/axios';

const QuizForm = () => {
  const { classId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({ show: false, message: '', type: '' });
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'quiz', // 'quiz' or 'exam'
    duration: 30,
    dueDate: '',
    totalPoints: 100,
    questions: []
  });

  const [currentQuestion, setCurrentQuestion] = useState({
    question: '',
    type: 'multiple-choice',
    options: ['', '', '', ''],
    correctAnswer: '',
    points: 1
  });

  // Show notification
  const showNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: '' });
    }, 5000);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleQuestionChange = (e) => {
    setCurrentQuestion({
      ...currentQuestion,
      [e.target.name]: e.target.value
    });
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...currentQuestion.options];
    newOptions[index] = value;
    setCurrentQuestion({
      ...currentQuestion,
      options: newOptions
    });
  };

  const addQuestion = () => {
    if (!currentQuestion.question.trim()) {
      showNotification('Please enter a question', 'error');
      return;
    }

    if (currentQuestion.type === 'multiple-choice') {
      const filledOptions = currentQuestion.options.filter(opt => opt.trim());
      if (filledOptions.length < 2) {
        showNotification('Please provide at least 2 options', 'error');
        return;
      }
      if (!currentQuestion.correctAnswer) {
        showNotification('Please select the correct answer', 'error');
        return;
      }
    }

    setFormData({
      ...formData,
      questions: [...formData.questions, currentQuestion]
    });

    // Reset current question
    setCurrentQuestion({
      question: '',
      type: 'multiple-choice',
      options: ['', '', '', ''],
      correctAnswer: '',
      points: 1
    });

    showNotification('Question added successfully', 'success');
  };

  const removeQuestion = (index) => {
    const newQuestions = formData.questions.filter((_, i) => i !== index);
    setFormData({
      ...formData,
      questions: newQuestions
    });
    showNotification('Question removed', 'info');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.questions.length === 0) {
      showNotification('Please add at least one question', 'error');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      
      console.log('📤 Sending quiz data:', { ...formData, classId });
      
      const response = await axios.post(
        'http://localhost:5000/api/quiz/create',  // Full URL
        {
          ...formData,
          classId
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      
      console.log('📥 Server response:', response.data);

      if (response.data.success) {
        showNotification(
          response.data.message || `${formData.type === 'exam' ? 'Exam' : 'Quiz'} created successfully!`,
          'success'
        );
        
        // Navigate after a short delay to show the success message
        setTimeout(() => {
          navigate(`/class/${classId}/classwork`);
        }, 2000);
      }
    } catch (error) {
      console.error('Error creating quiz:', error);
      showNotification(
        error.response?.data?.message || 'Failed to create quiz. Please try again.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="quiz-form-container">
      {/* Notification Toast */}
      {notification.show && (
        <div className={`notification toast-${notification.type}`}>
          <span>{notification.message}</span>
          <button onClick={() => setNotification({ show: false, message: '', type: '' })}>
            ×
          </button>
        </div>
      )}

      <div className="form-header">
        <h2>Create {formData.type === 'exam' ? 'Exam' : 'Quiz'}</h2>
        <button 
          className="back-btn"
          onClick={() => navigate(`/class/${classId}/classwork`)}
        >
          Back to Classwork
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-section">
          <h3>Basic Information</h3>
          
          <div className="form-group">
            <label>Type:</label>
            <select
              name="type"
              value={formData.type}
              onChange={handleChange}
              required
            >
              <option value="quiz">Quiz</option>
              <option value="exam">Exam</option>
            </select>
          </div>

          <div className="form-group">
            <label>Title:</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Midterm Exam"
              required
            />
          </div>

          <div className="form-group">
            <label>Description:</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the quiz/exam..."
              rows="3"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Duration (minutes):</label>
              <input
                type="number"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                min="1"
                required
              />
            </div>

            <div className="form-group">
              <label>Due Date:</label>
              <input
                type="datetime-local"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Total Points:</label>
              <input
                type="number"
                name="totalPoints"
                value={formData.totalPoints}
                onChange={handleChange}
                min="1"
                required
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Questions ({formData.questions.length})</h3>
          
          {/* Display added questions */}
          {formData.questions.map((q, index) => (
            <div key={index} className="question-preview">
              <div className="question-header">
                <span>Q{index + 1}: {q.question}</span>
                <div>
                  <span className="points-badge">{q.points} pts</span>
                  <button
                    type="button"
                    onClick={() => removeQuestion(index)}
                    className="remove-btn"
                  >
                    Remove
                  </button>
                </div>
              </div>
              {q.type === 'multiple-choice' && (
                <div className="options-preview">
                  {q.options.filter(opt => opt.trim()).map((opt, i) => (
                    <div key={i} className={opt === q.correctAnswer ? 'correct-answer' : ''}>
                      {opt} {opt === q.correctAnswer && '✓'}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Add new question */}
          <div className="add-question-form">
            <h4>Add New Question</h4>
            
            <div className="form-group">
              <label>Question Type:</label>
              <select
                name="type"
                value={currentQuestion.type}
                onChange={handleQuestionChange}
              >
                <option value="multiple-choice">Multiple Choice</option>
                <option value="true-false">True/False</option>
                <option value="short-answer">Short Answer</option>
              </select>
            </div>

            <div className="form-group">
              <label>Question:</label>
              <textarea
                name="question"
                value={currentQuestion.question}
                onChange={handleQuestionChange}
                placeholder="Enter your question..."
                rows="2"
              />
            </div>

            {currentQuestion.type === 'multiple-choice' && (
              <div className="form-group">
                <label>Options:</label>
                {currentQuestion.options.map((option, index) => (
                  <input
                    key={index}
                    type="text"
                    value={option}
                    onChange={(e) => handleOptionChange(index, e.target.value)}
                    placeholder={`Option ${index + 1}`}
                  />
                ))}
                
                <label>Correct Answer:</label>
                <select
                  name="correctAnswer"
                  value={currentQuestion.correctAnswer}
                  onChange={handleQuestionChange}
                >
                  <option value="">Select correct answer</option>
                  {currentQuestion.options
                    .filter(opt => opt.trim())
                    .map((opt, index) => (
                      <option key={index} value={opt}>
                        {opt}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {currentQuestion.type === 'true-false' && (
              <div className="form-group">
                <label>Correct Answer:</label>
                <select
                  name="correctAnswer"
                  value={currentQuestion.correctAnswer}
                  onChange={handleQuestionChange}
                >
                  <option value="">Select answer</option>
                  <option value="true">True</option>
                  <option value="false">False</option>
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Points:</label>
              <input
                type="number"
                name="points"
                value={currentQuestion.points}
                onChange={handleQuestionChange}
                min="1"
              />
            </div>

            <button
              type="button"
              onClick={addQuestion}
              className="add-question-btn"
            >
              Add Question
            </button>
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            onClick={() => navigate(`/class/${classId}/classwork`)}
            className="cancel-btn"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="submit-btn"
            disabled={loading || formData.questions.length === 0}
          >
            {loading ? 'Creating...' : `Create ${formData.type === 'exam' ? 'Exam' : 'Quiz'}`}
          </button>
        </div>
      </form>
    </div>
  );
};

export default QuizForm;