import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  Plus, 
  Eye, 
  FileText, 
  Users, 
  CheckCircle, 
  XCircle, 
  ClipboardCheck,
  X,
  Trash2,
  Code,
  Calendar,
  Clock,
  Award,
  LogOut,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:8080';

export default function LecturerDashboard() {
  const [exams, setExams] = useState([]);
  const [showCreateExam, setShowCreateExam] = useState(false);
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [expandedExam, setExpandedExam] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errorFields, setErrorFields] = useState([]);
  const [successMessage, setSuccessMessage] = useState('');
  
  const [newExam, setNewExam] = useState({
    title: '',
    start_at: '',
    end_at: '',
    duration: '',
    questions: []
  });

  const [newQuestion, setNewQuestion] = useState({
    question_text: '',
    options: [
      { choice_text: '', is_correct: false },
      { choice_text: '', is_correct: false },
      { choice_text: '', is_correct: false },
      { choice_text: '', is_correct: false }
    ]
  });

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/lecturer/exams`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || 'Failed to fetch exams');
        setLoading(false);
        return;
      }

      // Transform API data to match component expectations
      const transformedExams = (result.data || []).map(exam => ({
        id_exam: exam.IDExam,
        title: exam.Title,
        code_exam: exam.CodeExam,
        start_at: exam.StartAt,
        end_at: exam.EndAt,
        duration_minutes: exam.DurationMinutes,
        total_questions: exam.TotalQuestions,
        questions: (exam.Questions || []).map(q => ({
          id_question: q.IDQuestion,
          question_text: q.QuestionText,
          choices: (q.Choices || []).map(c => ({
            id_choice: c.IDChoice,
            choice_text: c.ChoiceText,
            is_correct: c.IsCorrect
          }))
        })),
        grades: (exam.Grades || []).map(g => ({
          id_grade: g.IDGrade,
          grade: g.Grade,
          student: g.Student ? {
            name: g.Student.Name,
            number_student: g.Student.NumberStudent
          } : null
        }))
      }));

      setExams(transformedExams);
      setLoading(false);
    } catch (err) {
      setError('Network error. Please check your connection.');
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/lecturer/logout`, {
        method: 'GET',
        credentials: 'include'
      });
      window.location.href = '/';
    } catch (err) {
      console.error('Logout error:', err);
      window.location.href = '/';
    }
  };

  const handleCreateExam = async () => {
    setLoading(true);
    setError(null);
    setErrorFields([]);
    setSuccessMessage('');

    // Validate at least one correct answer per question
    const invalidQuestions = newExam.questions.filter(q => 
      !q.options.some(opt => opt.is_correct)
    );

    if (invalidQuestions.length > 0) {
      setError('Each question must have at least one correct answer');
      setLoading(false);
      return;
    }

    // Remove temporary id from questions before sending
    const questionsPayload = newExam.questions.map(q => {
      const { id, ...questionData } = q;
      return questionData;
    });

    const payload = {
      title: newExam.title,
      start_at: new Date(newExam.start_at).toISOString(),
      end_at: new Date(newExam.end_at).toISOString(),
      duration: parseInt(newExam.duration),
      questions: questionsPayload
    };

    try {
      const response = await fetch(`${API_BASE_URL}/lecturer/exams`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('JSON parse error:', jsonError);
        setError('Server returned an invalid response. Please try again.');
        setLoading(false);
        return;
      }

      if (!response.ok) {
        // Handle ErrorField array
        if (data.ErrorField && Array.isArray(data.ErrorField)) {
          setErrorFields(data.ErrorField);
        }
        
        // Handle error message - ensure it's a string
        if (data.error) {
          if (typeof data.error === 'string') {
            setError(data.error);
          } else if (typeof data.error === 'object') {
            // If error is an object (like database error), convert to string
            setError(JSON.stringify(data.error.Message || data.error.Detail || 'Failed to create exam'));
          } else {
            setError('Failed to create exam');
          }
        } else {
          setError('Failed to create exam. Please check your input.');
        }
        
        setLoading(false);
        return;
      }

      // Success case
      const examCode = data.code_exam || data.data?.code_exam || 'Unknown';
      setSuccessMessage(`Exam created successfully! Code: ${examCode}`);
      setNewExam({ title: '', start_at: '', end_at: '', duration: '', questions: [] });
      
      setTimeout(() => {
        setShowCreateExam(false);
        setSuccessMessage('');
        fetchExams();
      }, 2000);
      
      setLoading(false);
    } catch (err) {
      console.error('Create exam error:', err);
      setError('Network error. Please check your connection and try again.');
      setLoading(false);
    }
  };

  const handleAddQuestion = () => {
    const hasEmptyOption = newQuestion.options.some(opt => !opt.choice_text.trim());
    const hasCorrectAnswer = newQuestion.options.some(opt => opt.is_correct);

    if (!newQuestion.question_text.trim()) {
      setError('Question text is required');
      return;
    }

    if (hasEmptyOption) {
      setError('All options must be filled');
      return;
    }

    if (!hasCorrectAnswer) {
      setError('Please select at least one correct answer');
      return;
    }

    setNewExam({
      ...newExam,
      questions: [...newExam.questions, { ...newQuestion, id: Date.now() }]
    });
    
    setNewQuestion({
      question_text: '',
      options: [
        { choice_text: '', is_correct: false },
        { choice_text: '', is_correct: false },
        { choice_text: '', is_correct: false },
        { choice_text: '', is_correct: false }
      ]
    });
    
    setShowAddQuestion(false);
    setError(null);
  };

  const handleDeleteQuestion = (questionId) => {
    setNewExam({
      ...newExam,
      questions: newExam.questions.filter(q => q.id !== questionId)
    });
  };

  const toggleCorrectAnswer = (optionIndex) => {
    const updatedOptions = newQuestion.options.map((opt, idx) => {
      if (idx === optionIndex) {
        return { ...opt, is_correct: !opt.is_correct };
      }
      return opt;
    });
    setNewQuestion({ ...newQuestion, options: updatedOptions });
  };

  const updateOption = (index, value) => {
    const updatedOptions = [...newQuestion.options];
    updatedOptions[index] = { ...updatedOptions[index], choice_text: value };
    setNewQuestion({ ...newQuestion, options: updatedOptions });
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600 bg-green-50';
    if (score >= 60) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getFieldError = (fieldName) => {
    const error = errorFields.find(ef => ef[fieldName]);
    return error ? error[fieldName] : null;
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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-600 to-purple-800 text-white py-6 px-4 shadow-lg">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <GraduationCap size={40} />
            <div>
              <h1 className="text-3xl font-bold">Lecturer Dashboard</h1>
              <p className="text-purple-200 text-sm">Manage Exams & View Results</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-white text-purple-600 px-6 py-2 rounded-full font-semibold hover:bg-purple-50 transition-all shadow-md hover:shadow-xl"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">My Exams</h2>
          <button
            onClick={() => {
              setShowCreateExam(true);
              setError(null);
              setErrorFields([]);
            }}
            className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-purple-700 transition-all shadow-md hover:shadow-xl"
          >
            <Plus size={20} />
            Create New Exam
          </button>
        </div>

        {error && !showCreateExam && (
          <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-800 font-semibold">{error}</p>
            </div>
          </div>
        )}

        {loading && !showCreateExam ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-purple-600 border-t-transparent"></div>
            <p className="mt-4 text-gray-600">Loading exams...</p>
          </div>
        ) : exams.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-md">
            <FileText className="mx-auto text-gray-400 mb-4" size={64} />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No Exams Yet</h3>
            <p className="text-gray-600 mb-6">Create your first exam to get started</p>
            <button
              onClick={() => setShowCreateExam(true)}
              className="inline-flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-purple-700 transition-all"
            >
              <Plus size={20} />
              Create New Exam
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {exams.map((exam) => (
              <div
                key={exam.id_exam}
                className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all border-2 border-gray-100"
              >
                {/* Exam Header */}
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-2xl font-bold text-gray-800">{exam.title}</h3>
                        <div className="flex items-center gap-2 bg-purple-100 px-3 py-1 rounded-full">
                          <Code size={14} className="text-purple-600" />
                          <span className="text-sm font-bold text-purple-600">{exam.code_exam}</span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar size={16} className="text-purple-600" />
                          <div>
                            <p className="text-xs text-gray-500">Start</p>
                            <p className="text-sm font-semibold">{formatDate(exam.start_at)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar size={16} className="text-purple-600" />
                          <div>
                            <p className="text-xs text-gray-500">End</p>
                            <p className="text-sm font-semibold">{formatDate(exam.end_at)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Clock size={16} className="text-purple-600" />
                          <div>
                            <p className="text-xs text-gray-500">Duration</p>
                            <p className="text-sm font-semibold">{exam.duration_minutes} mins</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <ClipboardCheck size={16} className="text-purple-600" />
                          <div>
                            <p className="text-xs text-gray-500">Questions</p>
                            <p className="text-sm font-semibold">{exam.total_questions}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => setExpandedExam(expandedExam === exam.id_exam ? null : exam.id_exam)}
                      className="ml-4 p-2 hover:bg-purple-50 rounded-lg transition-colors"
                    >
                      {expandedExam === exam.id_exam ? (
                        <ChevronUp className="text-purple-600" size={24} />
                      ) : (
                        <ChevronDown className="text-purple-600" size={24} />
                      )}
                    </button>
                  </div>

                  {/* Students Stats */}
                  <div className="flex items-center gap-6 pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-2">
                      <Users size={18} className="text-purple-600" />
                      <span className="text-sm font-semibold text-gray-700">
                        {exam.grades?.length || 0} Students Submitted
                      </span>
                    </div>
                    {exam.grades && exam.grades.length > 0 && (
                      <div className="flex items-center gap-2">
                        <Award size={18} className="text-purple-600" />
                        <span className="text-sm text-gray-600">
                          Avg: {(exam.grades.reduce((sum, g) => sum + g.grade, 0) / exam.grades.length).toFixed(1)}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Expanded Content */}
                {expandedExam === exam.id_exam && (
                  <div className="border-t border-gray-200 bg-gray-50">
                    {/* Questions Section */}
                    <div className="p-6">
                      <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <FileText size={20} className="text-purple-600" />
                        Questions & Answers
                      </h4>
                      <div className="space-y-4">
                        {exam.questions?.map((question, qIndex) => (
                          <div key={question.id_question} className="bg-white rounded-xl p-5 border-2 border-gray-200">
                            <div className="font-semibold text-gray-800 mb-3">
                              {qIndex + 1}. {question.question_text}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {question.choices?.map((choice, cIndex) => (
                                <div
                                  key={choice.id_choice}
                                  className={`p-3 rounded-lg border-2 ${
                                    choice.is_correct
                                      ? 'bg-green-50 border-green-300'
                                      : 'bg-white border-gray-200'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    {choice.is_correct && (
                                      <CheckCircle size={16} className="text-green-600" />
                                    )}
                                    <span className={`text-sm ${choice.is_correct ? 'font-semibold text-green-700' : 'text-gray-700'}`}>
                                      {String.fromCharCode(65 + cIndex)}. {choice.choice_text}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Student Results Section */}
                    {exam.grades && exam.grades.length > 0 && (
                      <div className="p-6 border-t border-gray-200">
                        <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                          <Users size={20} className="text-purple-600" />
                          Student Results
                        </h4>
                        <div className="bg-white rounded-xl overflow-hidden border-2 border-gray-200">
                          <table className="w-full">
                            <thead className="bg-purple-50">
                              <tr>
                                <th className="px-6 py-3 text-left text-sm font-bold text-purple-900">Student</th>
                                <th className="px-6 py-3 text-left text-sm font-bold text-purple-900">Student Number</th>
                                <th className="px-6 py-3 text-center text-sm font-bold text-purple-900">Grade</th>
                                <th className="px-6 py-3 text-center text-sm font-bold text-purple-900">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                              {exam.grades.map((grade) => (
                                <tr key={grade.id_grade} className="hover:bg-gray-50 transition-colors">
                                  <td className="px-6 py-4">
                                    <div className="font-semibold text-gray-800">
                                      {grade.student?.name || 'Unknown'}
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="text-gray-600">
                                      {grade.student?.number_student || '-'}
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-bold ${getScoreColor(grade.grade)}`}>
                                      <Award size={16} />
                                      {grade.grade}%
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 text-center">
                                    {grade.grade >= 60 ? (
                                      <div className="inline-flex items-center gap-1 text-green-600">
                                        <CheckCircle size={18} />
                                        <span className="text-sm font-semibold">Passed</span>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center gap-1 text-red-600">
                                        <XCircle size={18} />
                                        <span className="text-sm font-semibold">Failed</span>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {(!exam.grades || exam.grades.length === 0) && (
                      <div className="p-6 border-t border-gray-200">
                        <div className="text-center py-8 bg-white rounded-xl">
                          <Users className="mx-auto text-gray-400 mb-2" size={48} />
                          <p className="text-gray-500">No student submissions yet</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create Exam Modal */}
      {showCreateExam && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full p-8 my-8 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowCreateExam(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>
            
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-purple-100 p-3 rounded-xl">
                <Plus className="text-purple-600" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">Create New Exam</h3>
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

            <div className="space-y-5 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Exam Title *
                </label>
                <input
                  type="text"
                  value={newExam.title}
                  onChange={(e) => setNewExam({...newExam, title: e.target.value})}
                  className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-colors ${
                    getFieldError('Title') ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-purple-500'
                  }`}
                  placeholder="e.g., Mid-Term Mathematics"
                />
                {getFieldError('Title') && (
                  <p className="text-red-600 text-sm mt-1">{getFieldError('Title')}</p>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Start Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={newExam.start_at}
                    onChange={(e) => setNewExam({...newExam, start_at: e.target.value})}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-colors ${
                      getFieldError('StartAt') ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-purple-500'
                    }`}
                  />
                  {getFieldError('StartAt') && (
                    <p className="text-red-600 text-sm mt-1">{getFieldError('StartAt')}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    End Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    value={newExam.end_at}
                    onChange={(e) => setNewExam({...newExam, end_at: e.target.value})}
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-colors ${
                      getFieldError('EndAt') ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-purple-500'
                    }`}
                  />
                  {getFieldError('EndAt') && (
                    <p className="text-red-600 text-sm mt-1">{getFieldError('EndAt')}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Duration (minutes) *
                </label>
                <input
                  type="number"
                  value={newExam.duration}
                  onChange={(e) => setNewExam({...newExam, duration: e.target.value})}
                  className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-colors ${
                    getFieldError('Duration') ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-purple-500'
                  }`}
                  placeholder="e.g., 90"
                  min="1"
                />
                {getFieldError('Duration') && (
                  <p className="text-red-600 text-sm mt-1">{getFieldError('Duration')}</p>
                )}
              </div>
            </div>

            {/* Questions List */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-bold text-gray-800">
                  Questions ({newExam.questions.length}) *
                </h4>
                <button
                  onClick={() => {
                    setShowAddQuestion(true);
                    setError(null);
                  }}
                  className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-purple-700 transition-all"
                >
                  <Plus size={18} />
                  Add Question
                </button>
              </div>

              {getFieldError('Questions') && (
                <p className="text-red-600 text-sm mb-2">{getFieldError('Questions')}</p>
              )}

              {newExam.questions.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-xl">
                  <ClipboardCheck className="mx-auto text-gray-400 mb-2" size={48} />
                  <p className="text-gray-500">No questions added yet</p>
                  <p className="text-sm text-gray-400 mt-1">Add at least one question to create the exam</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {newExam.questions.map((q, index) => (
                    <div key={q.id} className="bg-gray-50 p-4 rounded-xl border-2 border-gray-200">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-semibold text-gray-800 mb-3">
                            {index + 1}. {q.question_text}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {q.options.map((opt, optIndex) => (
                              <div
                                key={optIndex}
                                className={`p-3 rounded-lg ${
                                  opt.is_correct
                                    ? 'bg-green-100 border-2 border-green-300'
                                    : 'bg-white border-2 border-gray-200'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  {opt.is_correct && <CheckCircle size={14} className="text-green-600" />}
                                  <span className={`text-sm ${opt.is_correct ? 'font-semibold text-green-700' : 'text-gray-700'}`}>
                                    {String.fromCharCode(65 + optIndex)}. {opt.choice_text}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="ml-3 text-red-500 hover:text-red-700 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleCreateExam}
              disabled={loading || newExam.questions.length === 0}
              className="w-full bg-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-purple-700 transition-all shadow-md hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating Exam...' : 'Create Exam & Generate Code'}
            </button>
          </div>
        </div>
      )}

      {/* Add Question Modal */}
      {showAddQuestion && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-8 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowAddQuestion(false);
                setError(null);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>
            
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-purple-100 p-3 rounded-xl">
                <ClipboardCheck className="text-purple-600" size={28} />
              </div>
              <h3 className="text-2xl font-bold text-gray-800">Add Question</h3>
            </div>

            {error && (
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                  <p className="text-red-800 font-semibold">{error}</p>
                </div>
              </div>
            )}

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Question Text *
                </label>
                <textarea
                  value={newQuestion.question_text}
                  onChange={(e) => setNewQuestion({...newQuestion, question_text: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors resize-none"
                  rows="3"
                  placeholder="Enter your question here..."
                />
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-semibold text-gray-700">
                  Options * (Check the correct answer(s))
                </label>
                
                {newQuestion.options.map((option, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCorrectAnswer(index)}
                      className={`flex-shrink-0 w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${
                        option.is_correct
                          ? 'bg-green-500 border-green-500'
                          : 'bg-white border-gray-300 hover:border-green-400'
                      }`}
                    >
                      {option.is_correct && <CheckCircle size={16} className="text-white" />}
                    </button>
                    <div className="flex-1">
                      <input
                        type="text"
                        value={option.choice_text}
                        onChange={(e) => updateOption(index, e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none transition-colors"
                        placeholder={`Option ${String.fromCharCode(65 + index)}`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-blue-800">
                    <p className="font-semibold mb-1">Note:</p>
                    <p>Click the checkbox next to an option to mark it as correct. You can select multiple correct answers if needed.</p>
                  </div>
                </div>
              </div>

              <button
                onClick={handleAddQuestion}
                className="w-full bg-purple-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-purple-700 transition-all shadow-md hover:shadow-xl"
              >
                Add Question
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}