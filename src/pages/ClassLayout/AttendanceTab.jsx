import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import API from "../../api/axios";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { FiDownload, FiCalendar, FiTrendingUp, FiAward, FiClock } from "react-icons/fi";

export default function AttendanceTab({ classId, archived = false }) {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(false);
  const [myAttendance, setMyAttendance] = useState([]);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [allAttendanceData, setAllAttendanceData] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'present', 'late', 'absent'
  const [searchQuery, setSearchQuery] = useState('');

  const isTeacher = user?.role === 'teacher';

  useEffect(() => {
    if (isTeacher) {
      fetchStudents();
      fetchAttendanceForDate(selectedDate);
    } else {
      fetchMyAttendance();
    }
  }, [classId, selectedDate]);

  const fetchStudents = async () => {
    try {
      const res = await API.get(`/classes/${classId}/people`);
      setStudents(res.data.students || []);
    } catch (err) {
      console.error("Error fetching students:", err);
    }
  };

  const fetchAttendanceForDate = async (date) => {
    try {
      const res = await API.get(`/attendance/${classId}/date/${date}`);
      const attendanceMap = {};
      res.data.records.forEach(record => {
        attendanceMap[record.student] = record.status;
      });
      setAttendance(attendanceMap);
    } catch (err) {
      console.error("Error fetching attendance:", err);
    }
  };

  const fetchMyAttendance = async () => {
    try {
      const res = await API.get(`/attendance/${classId}/my-attendance`);
      setMyAttendance(res.data.records || []);
    } catch (err) {
      console.error("Error fetching my attendance:", err);
    }
  };

  const fetchAllAttendance = async () => {
    try {
      const res = await API.get(`/attendance/${classId}/range`, {
        params: { start: dateRange.start, end: dateRange.end }
      });
      setAllAttendanceData(res.data.records || []);
    } catch (err) {
      console.error("Error fetching all attendance:", err);
    }
  };

  const handleStatusChange = (studentId, status) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleSaveAttendance = async () => {
    setLoading(true);
    try {
      const records = Object.entries(attendance).map(([studentId, status]) => ({
        student: studentId,
        status: status || 'absent'
      }));

      console.log("📤 Saving attendance for", records.length, "students");

      const response = await API.post(`/attendance/${classId}/record`, {
        date: selectedDate,
        records
      });

      alert(`✅ Attendance saved for ${records.length} student(s)!`);
      fetchAttendanceForDate(selectedDate);
    } catch (err) {
      console.error("❌ Error saving attendance:", err);
      alert(err.response?.data?.message || "Failed to save attendance");
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    const total = myAttendance.length;
    const present = myAttendance.filter(r => r.status === 'present').length;
    const late = myAttendance.filter(r => r.status === 'late').length;
    const absent = myAttendance.filter(r => r.status === 'absent').length;
    const percentage = total > 0 ? ((present + late) / total * 100).toFixed(1) : 0;
    
    return { total, present, late, absent, percentage };
  };

  const stats = calculateStats();

  // ✅ Filter and search attendance records
  const filteredAttendance = myAttendance.filter(record => {
    const matchesStatus = filterStatus === 'all' || record.status === filterStatus;
    const matchesSearch = searchQuery === '' || 
      new Date(record.date).toLocaleDateString().toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // ✅ Get attendance streak
  const getStreak = () => {
    let streak = 0;
    const sortedRecords = [...myAttendance].sort((a, b) => 
      new Date(b.date) - new Date(a.date)
    );
    
    for (const record of sortedRecords) {
      if (record.status === 'present' || record.status === 'late') {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  };

  // ✅ Get monthly breakdown
  const getMonthlyBreakdown = () => {
    const months = {};
    myAttendance.forEach(record => {
      const month = new Date(record.date).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short' 
      });
      if (!months[month]) {
        months[month] = { present: 0, late: 0, absent: 0, total: 0 };
      }
      months[month][record.status]++;
      months[month].total++;
    });
    return Object.entries(months).slice(-3); // Last 3 months
  };

  const exportToCSV = async () => {
    await fetchAllAttendance();
    
    let csvContent = "data:text/csv;charset=utf-8,";
    
    if (isTeacher) {
      csvContent += "Student Name,Present,Late,Absent,Total,Attendance %\n";
      
      students.forEach(student => {
        const studentRecords = allAttendanceData.filter(r => r.student === student._id);
        const present = studentRecords.filter(r => r.status === 'present').length;
        const late = studentRecords.filter(r => r.status === 'late').length;
        const absent = studentRecords.filter(r => r.status === 'absent').length;
        const total = studentRecords.length;
        const percentage = total > 0 ? ((present + late) / total * 100).toFixed(1) : 0;

        csvContent += `${student.fullName},${present},${late},${absent},${total},${percentage}%\n`;
      });
    } else {
      csvContent += "Date,Status\n";
      myAttendance.forEach(record => {
        csvContent += `${new Date(record.date).toLocaleDateString()},${record.status}\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `attendance-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      {/* Archive Warning */}
      {archived && (
        <div className="mb-4 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded-lg">
          <p className="text-yellow-800 font-medium flex items-center gap-2">
            <span>⚠️</span>
            This class is archived. Attendance tracking is disabled.
          </p>
        </div>
      )}

      {!archived ? (
        isTeacher ? (
          // ✅ Teacher View
          <div className="max-w-4xl mx-auto p-4">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-gray-800">Attendance</h2>
                <div className="flex gap-2 items-center">
                  <FiCalendar className="text-indigo-500" size={20} />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                  <button
                    onClick={exportToCSV}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                  >
                    <FiDownload size={16} />
                    Export
                  </button>
                </div>
              </div>

              <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100">
                <p className="text-sm text-blue-800 flex items-center gap-2">
                  <span className="text-lg">💡</span>
                  <span><strong>Tip:</strong> Click status buttons to mark attendance quickly.</span>
                </p>
              </div>

              {students.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                  <p className="text-gray-500">No students enrolled yet.</p>
                </div>
              ) : (
                <>
                  {/* Status Summary */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-green-700 font-medium">Present</span>
                        <span className="text-2xl font-bold text-green-600">
                          {Object.values(attendance).filter(s => s === 'present').length}
                        </span>
                      </div>
                    </div>
                    <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-r-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-yellow-700 font-medium">Late</span>
                        <span className="text-2xl font-bold text-yellow-600">
                          {Object.values(attendance).filter(s => s === 'late').length}
                        </span>
                      </div>
                    </div>
                    <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-red-700 font-medium">Absent</span>
                        <span className="text-2xl font-bold text-red-600">
                          {Object.values(attendance).filter(s => s === 'absent').length}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Student List */}
                  <div className="space-y-2 mb-6 max-h-96 overflow-y-auto">
                    {students.map((student, index) => (
                      <div 
                        key={student._id} 
                        className="flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg transition"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-gray-500 font-mono text-sm w-8 text-center bg-white px-2 py-1 rounded">
                            {index + 1}
                          </span>
                          <img
                            src={student.profileImage ? `http://localhost:5000${student.profileImage}` : "/default-avatar.png"}
                            alt={student.fullName}
                            className="w-10 h-10 rounded-full object-cover border-2 border-white shadow"
                          />
                          <span className="font-semibold text-gray-800">{student.fullName}</span>
                        </div>
                        
                        <div className="flex gap-2">
                          {['present', 'late', 'absent'].map((status) => (
                            <button
                              key={status}
                              onClick={() => handleStatusChange(student._id, status)}
                              className={`px-4 py-2 rounded-lg transition-all font-medium ${
                                attendance[student._id] === status
                                  ? status === 'present' 
                                    ? 'bg-green-500 text-white shadow-lg scale-105'
                                    : status === 'late'
                                    ? 'bg-yellow-500 text-white shadow-lg scale-105'
                                    : 'bg-red-500 text-white shadow-lg scale-105'
                                  : 'bg-white border-2 text-gray-700 hover:border-gray-400'
                              }`}
                            >
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <button
                      onClick={() => setAttendance({})}
                      className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
                    >
                      Clear All
                    </button>
                    <button
                      onClick={handleSaveAttendance}
                      disabled={loading || Object.keys(attendance).length === 0}
                      className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed font-medium shadow-lg"
                    >
                      {loading ? "Saving..." : `💾 Save Attendance (${Object.keys(attendance).length} marked)`}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          // ✅ Student View - Enhanced
          <div className="max-w-5xl mx-auto p-4">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-gray-800">My Attendance</h2>
                <button
                  onClick={exportToCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
                >
                  <FiDownload size={16} />
                  Export
                </button>
              </div>

              {/* Enhanced Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-5 rounded-xl shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm opacity-90">Total Days</p>
                    <FiCalendar size={24} className="opacity-80" />
                  </div>
                  <p className="text-4xl font-bold">{stats.total}</p>
                </div>
                
                <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-5 rounded-xl shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm opacity-90">Present</p>
                    <span className="text-2xl">✓</span>
                  </div>
                  <p className="text-4xl font-bold">{stats.present}</p>
                </div>
                
                <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white p-5 rounded-xl shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm opacity-90">Late</p>
                    <FiClock size={24} className="opacity-80" />
                  </div>
                  <p className="text-4xl font-bold">{stats.late}</p>
                </div>
                
                <div className="bg-gradient-to-br from-red-500 to-red-600 text-white p-5 rounded-xl shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm opacity-90">Absent</p>
                    <span className="text-2xl">✗</span>
                  </div>
                  <p className="text-4xl font-bold">{stats.absent}</p>
                </div>
              </div>

              {/* Attendance Rate & Streak */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm opacity-90">Attendance Rate</p>
                    <FiTrendingUp size={24} />
                  </div>
                  <p className="text-5xl font-bold mb-2">{stats.percentage}%</p>
                  <div className="mt-3 bg-white bg-opacity-20 rounded-full h-3">
                    <div 
                      className="bg-white h-3 rounded-full transition-all duration-500"
                      style={{ width: `${stats.percentage}%` }}
                    ></div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-orange-500 to-pink-600 text-white p-6 rounded-xl shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm opacity-90">Current Streak</p>
                    <FiAward size={24} />
                  </div>
                  <p className="text-5xl font-bold mb-2">{getStreak()}</p>
                  <p className="text-sm opacity-90">consecutive days</p>
                </div>
              </div>

              {/* Monthly Breakdown */}
              {getMonthlyBreakdown().length > 0 && (
                <div className="mb-6 p-5 bg-gray-50 rounded-xl border border-gray-200">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <FiCalendar className="text-indigo-600" />
                    Monthly Breakdown
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {getMonthlyBreakdown().map(([month, data]) => {
                      const rate = ((data.present + data.late) / data.total * 100).toFixed(1);
                      return (
                        <div key={month} className="bg-white p-4 rounded-lg border">
                          <p className="font-semibold text-gray-800 mb-2">{month}</p>
                          <div className="text-sm space-y-1">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Present:</span>
                              <span className="font-medium text-green-600">{data.present}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Late:</span>
                              <span className="font-medium text-yellow-600">{data.late}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Absent:</span>
                              <span className="font-medium text-red-600">{data.absent}</span>
                            </div>
                            <div className="flex justify-between pt-2 border-t">
                              <span className="font-medium text-gray-700">Rate:</span>
                              <span className="font-bold text-indigo-600">{rate}%</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Filters and Search */}
              <div className="flex flex-wrap gap-3 mb-4">
                <div className="flex-1 min-w-[200px]">
                  <input
                    type="text"
                    placeholder="🔍 Search by date..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">All Status</option>
                  <option value="present">✓ Present Only</option>
                  <option value="late">⏰ Late Only</option>
                  <option value="absent">✗ Absent Only</option>
                </select>
              </div>

              {/* Attendance History */}
              <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
                <FiCalendar className="text-indigo-600" />
                Attendance History ({filteredAttendance.length})
              </h3>
              
              {filteredAttendance.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                  <p className="text-gray-500">
                    {searchQuery || filterStatus !== 'all' 
                      ? 'No records match your filter' 
                      : 'No attendance records yet'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {filteredAttendance.map((record, index) => {
                    const date = new Date(record.date);
                    const isToday = date.toDateString() === new Date().toDateString();
                    
                    return (
                      <div 
                        key={index} 
                        className={`flex items-center justify-between p-4 border-2 rounded-lg hover:shadow-md transition ${
                          isToday ? 'border-indigo-300 bg-indigo-50' : 'border-gray-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <span className="text-gray-500 font-mono text-sm w-8 text-center bg-gray-100 px-2 py-1 rounded">
                            {index + 1}
                          </span>
                          <div>
                            <p className="font-semibold text-gray-900">
                              {date.toLocaleDateString('en-US', { 
                                weekday: 'short', 
                                year: 'numeric', 
                                month: 'short', 
                                day: 'numeric' 
                              })}
                            </p>
                            {isToday && (
                              <span className="text-xs text-indigo-600 font-medium">Today</span>
                            )}
                          </div>
                        </div>
                        
                        <span className={`px-5 py-2 rounded-full text-sm font-bold ${
                          record.status === 'present' 
                            ? 'bg-green-100 text-green-700 border-2 border-green-300' 
                            : record.status === 'late'
                            ? 'bg-yellow-100 text-yellow-700 border-2 border-yellow-300'
                            : 'bg-red-100 text-red-700 border-2 border-red-300'
                        }`}>
                          {record.status === 'present' ? '✓ Present' : 
                           record.status === 'late' ? '⏰ Late' : 
                           '✗ Absent'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )
      ) : (
        // Archived View (read-only)
        <div className="max-w-4xl mx-auto p-4">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">
              Attendance Records (Archived)
            </h2>
            <p className="text-gray-600 mb-6">
              This class is archived. You can view past attendance records but cannot make changes.
            </p>

            {!isTeacher && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg text-center border-2 border-blue-200">
                  <p className="text-sm text-gray-600 mb-1">Total</p>
                  <p className="text-3xl font-bold text-blue-600">{stats.total}</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg text-center border-2 border-green-200">
                  <p className="text-sm text-gray-600 mb-1">Present</p>
                  <p className="text-3xl font-bold text-green-600">{stats.present}</p>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg text-center border-2 border-yellow-200">
                  <p className="text-sm text-gray-600 mb-1">Late</p>
                  <p className="text-3xl font-bold text-yellow-600">{stats.late}</p>
                </div>
                <div className="bg-red-50 p-4 rounded-lg text-center border-2 border-red-200">
                  <p className="text-sm text-gray-600 mb-1">Absent</p>
                  <p className="text-3xl font-bold text-red-600">{stats.absent}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}