import React, { useState } from 'react';
import { GraduationCap, BookOpen, UserCircle, LogIn, UserPlus, X, FileText, Hash, User, CheckCircle, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = 'http://localhost:8080';

const ExamSystemHome = () => {
  const navigate = useNavigate()
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showLecturerAuth, setShowLecturerAuth] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorFields, setErrorFields] = useState([]);
  const [successMessage, setSuccessMessage] = useState('');

  console.log("error field:", errorFields)

  const [studentData, setStudentData] = useState({
    number_student: '',
    full_name: '',
    code_exam: ''
  });

  const [lecturerData, setLecturerData] = useState({
    email: '',
    password: '',
    username: ''
  });

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setErrorFields([]);

    try {
      const response = await fetch(`${API_BASE_URL}/exam/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(studentData)
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.ErrorField) {
          setErrorFields(data.ErrorField);
        }
        setError(data.error || 'Failed to start exam');
        setLoading(false);
        return;
      }

      // Success - navigate to exam
      setShowStudentModal(false);
      navigate("/exam", {
        state: { examData: data },
      });
    } catch (err) {
      setError('Network error. Please check your connection.');
      setLoading(false);
    }
  };

  const handleLecturerSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setErrorFields([]);
    setSuccessMessage('');

    try {
      const endpoint = authMode === 'login' ? '/login' : '/signup';
      const payload = authMode === 'login' 
        ? { email: lecturerData.email, password: lecturerData.password }
        : lecturerData;

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.ErrorField) {
          setErrorFields(data.ErrorField);
        }
        setError(data.error || `Failed to ${authMode}`);
        setLoading(false);
        return;
      }

      if (authMode === 'signup') {
        setSuccessMessage(`Account successfully created! Welcome ${data.username || lecturerData.username}. You can now login to access the lecturer dashboard.`);
        setTimeout(() => {
          setAuthMode('login');
          setSuccessMessage('');
          setLecturerData({ email: lecturerData.email, password: '', username: '' });
        }, 3000);
      } else {
        // Login successful - navigate to exam or dashboard
        setSuccessMessage('Login successful! Redirecting to dashboard...');
        navigate('/dashboard')
      }
      
      setLoading(false);
    } catch (err) {
      setError('Network error. Please check your connection.');
      setLoading(false);
    }
  };

  const renderErrorFields = () => {
    if (errorFields.length === 0) return null;

    return (
      <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 mb-4">
        <div className="flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="font-semibold text-red-800 mb-2">Please fix the following errors:</p>
            <ul className="space-y-1">
              {errorFields.map((fieldError, index) => (
                <li key={index} className="text-sm text-red-700">
                  {Object.entries(fieldError).map(([field, message]) => (
                    <div key={field}>• <span className="font-semibold">{field}:</span> {message}</div>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white">
      <header className="bg-gradient-to-r from-purple-600 to-purple-800 text-white py-6 px-4 shadow-lg">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <GraduationCap size={40} />
            <div>
              <h1 className="text-3xl font-bold">ExamPro</h1>
              <p className="text-purple-200 text-sm">Online Examination System</p>
            </div>
          </div>
          <button
            onClick={() => {
              setShowLecturerAuth(true);
              setAuthMode('login');
              setError(null);
              setErrorFields([]);
              setSuccessMessage('');
            }}
            className="flex items-center gap-2 bg-white text-purple-600 px-6 py-2 rounded-full font-semibold hover:bg-purple-50 transition-all duration-300 shadow-md hover:shadow-xl"
          >
            <UserCircle size={20} />
            Lecturer Portal
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h2 className="text-5xl font-bold text-gray-800 mb-4">
            Welcome to <span className="text-purple-600">ExamPro</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            A modern and secure platform for conducting online examinations with ease
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-16">
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border-2 border-purple-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="bg-purple-600 p-4 rounded-2xl">
                <BookOpen size={32} className="text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">Student</h3>
            </div>
            <p className="text-gray-600 mb-6 text-lg">
              Ready to take your exam? Enter your details and exam code to begin.
            </p>
            <button
              onClick={() => {
                setShowStudentModal(true);
                setError(null);
                setErrorFields([]);
              }}
              className="w-full bg-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-purple-700 transition-all duration-300 shadow-md hover:shadow-xl flex items-center justify-center gap-2"
            >
              <FileText size={20} />
              Start Exam
            </button>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 border-2 border-purple-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="bg-purple-600 p-4 rounded-2xl">
                <GraduationCap size={32} className="text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">Lecturer</h3>
            </div>
            <p className="text-gray-600 mb-6 text-lg">
              Create, manage, and monitor exams. Access your lecturer dashboard.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => {
                  setShowLecturerAuth(true);
                  setAuthMode('login');
                  setError(null);
                  setErrorFields([]);
                  setSuccessMessage('');
                }}
                className="bg-purple-600 text-white py-4 rounded-xl font-semibold hover:bg-purple-700 transition-all duration-300 shadow-md hover:shadow-xl flex items-center justify-center gap-2"
              >
                <LogIn size={18} />
                Login
              </button>
              <button
                onClick={() => {
                  setShowLecturerAuth(true);
                  setAuthMode('signup');
                  setError(null);
                  setErrorFields([]);
                  setSuccessMessage('');
                }}
                className="bg-white text-purple-600 py-4 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-300 shadow-md hover:shadow-xl border-2 border-purple-600 flex items-center justify-center gap-2"
              >
                <UserPlus size={18} />
                Sign Up
              </button>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="text-center p-6">
            <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="text-purple-600" size={28} />
            </div>
            <h4 className="font-semibold text-gray-800 mb-2">Easy to Use</h4>
            <p className="text-gray-600 text-sm">Intuitive interface for seamless exam experience</p>
          </div>
          <div className="text-center p-6">
            <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="text-purple-600" size={28} />
            </div>
            <h4 className="font-semibold text-gray-800 mb-2">Secure System</h4>
            <p className="text-gray-600 text-sm">Advanced security measures to protect exam integrity</p>
          </div>
          <div className="text-center p-6">
            <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="text-purple-600" size={28} />
            </div>
            <h4 className="font-semibold text-gray-800 mb-2">Real-time Results</h4>
            <p className="text-gray-600 text-sm">Instant grading and result processing</p>
          </div>
        </div>
      </main>

      {/* Student Modal */}
      {showStudentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 relative">
            <button
              onClick={() => setShowStudentModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>
            
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-purple-100 p-3 rounded-xl">
                <BookOpen className="text-purple-600" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">Start Your Exam</h3>
            </div>

            {error && !errorFields.length && (
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                  <p className="text-red-800 font-semibold">{error}</p>
                </div>
              </div>
            )}

            {renderErrorFields()}
            
            <form onSubmit={handleStudentSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <Hash size={16} className="text-purple-600" />
                  Student Number
                </label>
                <input
                  type="text"
                  value={studentData.number_student}
                  onChange={(e) => setStudentData({...studentData, number_student: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors"
                  placeholder="Enter your student number"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <User size={16} className="text-purple-600" />
                  Full Name
                </label>
                <input
                  type="text"
                  value={studentData.full_name}
                  onChange={(e) => setStudentData({...studentData, full_name: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors"
                  placeholder="Enter your full name"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <FileText size={16} className="text-purple-600" />
                  Exam Code
                </label>
                <input
                  type="text"
                  value={studentData.code_exam}
                  onChange={(e) => setStudentData({...studentData, code_exam: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors"
                  placeholder="Enter exam code"
                  required
                />
              </div>
              
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-purple-700 transition-all duration-300 shadow-md hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Starting Exam...' : 'Begin Exam'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Lecturer Auth Modal */}
      {showLecturerAuth && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8 relative">
            <button
              onClick={() => setShowLecturerAuth(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>
            
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-purple-100 p-3 rounded-xl">
                <GraduationCap className="text-purple-600" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">
                Lecturer {authMode === 'login' ? 'Login' : 'Sign Up'}
              </h3>
            </div>

            {successMessage && (
              <div className="bg-green-50 border-2 border-green-200 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <p className="text-green-800 font-semibold">{successMessage}</p>
                </div>
              </div>
            )}

            {error && !errorFields.length && (
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                  <p className="text-red-800 font-semibold">{error}</p>
                </div>
              </div>
            )}

            {renderErrorFields()}
            
            <form onSubmit={handleLecturerSubmit} className="space-y-5">
              {authMode === 'signup' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Lecturer
                  </label>
                  <input
                    type="text"
                    value={lecturerData.username}
                    onChange={(e) => setLecturerData({...lecturerData, username: e.target.value})}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors"
                    placeholder="Enter your username"
                    required
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={lecturerData.email}
                  onChange={(e) => setLecturerData({...lecturerData, email: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors"
                  placeholder="Enter your email"
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={lecturerData.password}
                  onChange={(e) => setLecturerData({...lecturerData, password: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors"
                  placeholder="Enter your password"
                  required
                />
              </div>
              
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-purple-700 transition-all duration-300 shadow-md hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Processing...' : (authMode === 'login' ? 'Login' : 'Sign Up')}
              </button>
              
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'signup' : 'login');
                    setError(null);
                    setErrorFields([]);
                    setSuccessMessage('');
                  }}
                  className="text-purple-600 hover:text-purple-700 font-semibold text-sm"
                >
                  {authMode === 'login' 
                    ? "Don't have an account? Sign Up" 
                    : "Already have an account? Login"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamSystemHome;