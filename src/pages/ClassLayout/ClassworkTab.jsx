import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList,
  FileText,
  ChevronDown,
  ChevronRight,
  Calendar,
  Award,
} from "lucide-react";

export default function ClassworkTab({
  classId,
  isClassTeacher,
  classworkList,
  exams = [],
  showDropdown,
  setShowDropdown,
  setClassworkType,
  setShowClassworkForm,
  menuOpen,
  menusRef,
  openMenuFor,
  handleEditClick,
  handleDeleteClasswork,
  archived = false, // ✅ Add archived prop
}) {
  const navigate = useNavigate();

  const [showAssignments, setShowAssignments] = useState(true);
  const [showExams, setShowExams] = useState(true);

  const classworkTypes = ["assignment", "exam"];

  const assignments = classworkList.filter(
    (cw) => cw.classworkType === 'assignment' || cw.classworkType === 'material'
  );

  const actualExams = exams.length > 0 
    ? exams 
    : classworkList.filter((cw) => cw.classworkType === 'exam' || cw.classworkType === 'quiz');

  return (
    <div className="font-sans">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
          <ClipboardList className="w-8 h-8 text-indigo-600" />
          Classwork
        </h2>

        {/* ✅ Only show create button if not archived */}
        {isClassTeacher && !archived && (
          <div className="relative inline-block">
            <button
              className="bg-indigo-600 text-white px-5 py-2.5 rounded-lg hover:bg-indigo-700 transition shadow-md font-medium"
              onClick={() => setShowDropdown((s) => !s)}
            >
              + Create
            </button>

            {showDropdown && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-xl z-50">
                {classworkTypes.map((type) => (
                  <button
                    key={type}
                    className="block w-full text-left px-4 py-3 hover:bg-indigo-50 capitalize text-gray-700 font-medium transition"
                    onClick={() => {
                      setShowDropdown(false);
                      if (type === "exam") {
                        navigate(`/class/${classId}/exam/new`);
                      } else {
                        setClassworkType(type);
                        setShowClassworkForm(true);
                      }
                    }}
                  >
                    <span className="text-lg mr-2">
                      {type === 'assignment' ? '📝' : '📋'}
                    </span>
                    {type}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ASSIGNMENTS Section */}
      <div className="mb-8">
        <button
          onClick={() => setShowAssignments(!showAssignments)}
          className="flex items-center gap-3 mb-4 font-bold text-2xl w-full text-left text-gray-800 hover:text-indigo-600 transition"
        >
          {showAssignments ? (
            <ChevronDown className="w-6 h-6 text-indigo-600" />
          ) : (
            <ChevronRight className="w-6 h-6 text-gray-400" />
          )}
          <ClipboardList className="w-7 h-7 text-blue-600" />
          <span>Assignments</span>
          <span className="ml-auto text-sm font-medium bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
            {assignments.length}
          </span>
        </button>

        {showAssignments && (
          <div className="space-y-3 pl-10">
            {assignments.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                <ClipboardList className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No assignments yet</p>
                <p className="text-gray-400 text-sm mt-1">Create one to get started</p>
              </div>
            ) : (
              assignments.map((cw) => (
                <div
                  key={cw._id}
                  className="group border-l-4 border-blue-500 bg-white rounded-lg p-5 shadow-sm hover:shadow-lg transition-all cursor-pointer relative"
                  onClick={() =>
                    navigate(`/classwork/${cw._id}`, {
                      state: { classId, classworkType: cw.classworkType }
                    })
                  }
                >
                  {isClassTeacher && !archived && (
                    <div
                      className="absolute top-4 right-4"
                      ref={(el) => (menusRef.current[cw._id] = el)}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openMenuFor(cw._id);
                        }}
                        className="p-2 rounded-full hover:bg-gray-100 opacity-0 group-hover:opacity-100 transition"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                        </svg>
                      </button>

                      {menuOpen === cw._id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-xl p-2 w-40 z-50"
                        >
                          <button
                            onClick={(e) => handleEditClick(e, cw)}
                            className="flex items-center gap-2 text-gray-700 hover:bg-gray-100 w-full text-left px-3 py-2 rounded-md text-sm"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Edit
                          </button>
                          <button
                            onClick={(e) => handleDeleteClasswork(e, cw)}
                            className="flex items-center gap-2 text-red-600 hover:bg-red-50 w-full text-left px-3 py-2 rounded-md text-sm"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <ClipboardList className="w-6 h-6 text-blue-600" />
                    </div>
                    
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-gray-900 mb-1">
                        {cw.title}
                      </h3>
                      {cw.instructions && (
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                          {cw.instructions}
                        </p>
                      )}
                      
                      <div className="flex flex-wrap gap-4 text-sm">
                        <div className="flex items-center gap-1.5 text-gray-700">
                          <Award className="w-4 h-4 text-amber-500" />
                          <span className="font-medium">{cw.points ?? 0} points</span>
                        </div>
                        
                        {cw.dueDate && (
                          <div className="flex items-center gap-1.5 text-red-600">
                            <Calendar className="w-4 h-4" />
                            <span className="font-medium">
                              Due: {new Date(cw.dueDate).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* EXAMS Section (includes quiz and exam) */}
      <div className="mb-8">
        <button
          onClick={() => setShowExams(!showExams)}
          className="flex items-center gap-3 mb-4 font-bold text-2xl w-full text-left text-gray-800 hover:text-indigo-600 transition"
        >
          {showExams ? (
            <ChevronDown className="w-6 h-6 text-indigo-600" />
          ) : (
            <ChevronRight className="w-6 h-6 text-gray-400" />
          )}
          <FileText className="w-7 h-7 text-purple-600" />
          <span>Exams & Quizzes</span>
          <span className="ml-auto text-sm font-medium bg-purple-100 text-purple-700 px-3 py-1 rounded-full">
            {actualExams.length}
          </span>
        </button>

        {showExams && (
          <div className="space-y-3 pl-10">
            {actualExams.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No exams yet</p>
                <p className="text-gray-400 text-sm mt-1">Create one to get started</p>
              </div>
            ) : (
              actualExams.map((exam) => (
                <div
                  key={exam._id}
                  className="group border-l-4 border-purple-500 bg-white rounded-lg p-5 shadow-sm hover:shadow-lg transition-all cursor-pointer relative"
                  onClick={() => navigate(`/classwork/${exam._id}`, {
                    state: { classId, classworkType: exam.classworkType || 'exam' }
                  })}
                >
                  {isClassTeacher && !archived && (
                    <div
                      className="absolute top-4 right-4"
                      ref={(el) => (menusRef.current[exam._id] = el)}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openMenuFor(exam._id);
                        }}
                        className="p-2 rounded-full hover:bg-gray-100 opacity-0 group-hover:opacity-100 transition"
                      >
                        <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                        </svg>
                      </button>

                      {menuOpen === exam._id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-xl p-2 w-40 z-50"
                        >
                          <button
                            onClick={(e) => handleEditClick(e, exam)}
                            className="flex items-center gap-2 text-gray-700 hover:bg-gray-100 w-full text-left px-3 py-2 rounded-md text-sm"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Edit
                          </button>
                          <button
                            onClick={(e) => handleDeleteClasswork(e, exam)}
                            className="flex items-center gap-2 text-red-600 hover:bg-red-50 w-full text-left px-3 py-2 rounded-md text-sm"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <FileText className="w-6 h-6 text-purple-600" />
                    </div>
                    
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-gray-900 mb-1">
                        {exam.title}
                      </h3>
                      {exam.description && (
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                          {exam.description}
                        </p>
                      )}
                      
                      <div className="flex flex-wrap gap-4 text-sm">
                        <div className="flex items-center gap-1.5 text-gray-700">
                          <Award className="w-4 h-4 text-amber-500" />
                          <span className="font-medium">{exam.totalPoints ?? exam.points ?? 0} points</span>
                        </div>
                        
                        {exam.dueDate && (
                          <div className="flex items-center gap-1.5 text-red-600">
                            <Calendar className="w-4 h-4" />
                            <span className="font-medium">
                              Due: {new Date(exam.dueDate).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}