import React, { useState, useEffect } from 'react';
import { FileText, Clock, HelpCircle, ChevronLeft, ChevronRight, CheckCircle, AlertCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';

const API_BASE_URL = 'http://localhost:8080';

const formatDateTime = (date) => {
  if (!date) return "-";
  return new Date(date).toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  });
};

const ExamTakingComponent = () => {
  const transformExamData = (data) => {
    if (!data) return null;
    
    return {
      id_exam: data.id_exam,
      lecturer: data.lecturer,
      title: data.title,
      start_at: data.start_at,
      end_at: data.end_at,
      code_exam: data.code_exam,
      id_student: data.id_student,
      duration: data.duration || 5400, 
      questions: data.questions?.map(q => ({
        id_question: q.IDQuestion,
        id_exam: q.IDExam,
        question_text: q.QuestionText,
        choices: q.Choices?.map(c => ({
          id_choice: c.IDChoice,
          id_question: c.IDQuestion,
          choice_text: c.ChoiceText,
          is_correct: c.IsCorrect
        })) || []
      })) || []
    };
  };

  const location = useLocation();
  const [examStarted, setExamStarted] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [examData, setExamData] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(examData?.duration * 60 || 5400);
  const [answers, setAnswers] = useState({});
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [examFinished, setExamFinished] = useState(false);
  const [examResult, setExamResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (location.state?.examData) {
      const transformedData = transformExamData(location.state.examData);
      setExamData(transformedData);
    }
  }, [location.state]);

  // Normalize exam data structure on mount
  useEffect(() => {
    if (location.state?.examData) {
      const duration = (location.state?.examData.duration * 60) || 5400;
      setTimeRemaining(duration);
    }
  }, [location.state]);

  // Normalize data from API to expected format
  const normalizeExamData = (data) => {
    if (!data) return null;

    // Check if questions exist and is an array
    if (!data.questions || !Array.isArray(data.questions)) {
      console.error('Invalid exam data: questions missing or not an array', data);
      return null;
    }

    return {
      id_exam: data.id_exam || data.IDExam,
      code_exam: data.code_exam || data.CodeExam,
      id_student: data.id_student || data.IDStudent,
      duration: data.duration || data.Duration || 5400, // Default 90 minutes
      questions: data.questions.map(q => ({
        id_question: q.id_question || q.IDQuestion,
        question_text: q.question_text || q.QuestionText,
        choices: (q.choices || q.Choices || []).map(c => ({
          id_choice: c.id_choice || c.IDChoice,
          choice_text: c.choice_text || c.ChoiceText
        }))
      }))
    };
  };

  // Timer effect
  useEffect(() => {
    if (examStarted && timeRemaining !== null && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleSubmitExam();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [examStarted, timeRemaining]);

  const formatTime = (seconds) => {
    if (seconds === null) return '00:00:00';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartExam = () => {
    if (!examData || !examData.questions || examData.questions.length === 0) {
      setError("Cannot start exam: Invalid exam data");
      return;
    }

    const now = new Date();
    const startAt = new Date(examData.start_at);
    const endAt = new Date(examData.end_at);

    if (now < startAt) {
      setError("Exam has not started yet");
      return;
    }

    if (now > endAt) {
      setError("Exam time has ended");
      return;
    }

    const remainingTimeMs = endAt.getTime() - now.getTime();
    const remainingMinutes = remainingTimeMs / (1000 * 60);

    if (remainingMinutes < examData.duration) {
      setError(
        "Cannot start exam: Remaining time is less than exam duration"
      );
      return;
    }

    setExamStarted(true);
    setError(null);
  };


  const handleAnswerSelect = (questionId, choiceId) => {
    setAnswers({
      ...answers,
      [questionId]: choiceId
    });
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < examData.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleQuestionNavigation = (index) => {
    setCurrentQuestionIndex(index);
  };

  const handleSubmitExam = async () => {
    setLoading(true);
    setError(null);

    const answersArray = Object.entries(answers).map(([questionId, choiceId]) => ({
      id_question: parseInt(questionId),
      id_choice: parseInt(choiceId)
    }));

    const payload = {
      id_exam: examData.id_exam,
      id_student: examData.id_student,
      answers: answersArray
    };

    try {
      const response = await fetch(`${API_BASE_URL}/exam/finish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.ErrorField) {
          const errorMessages = data.ErrorField.map(field => 
            Object.entries(field).map(([key, value]) => `${key}: ${value}`).join(', ')
          ).join('; ');
          setError(errorMessages);
        } else {
          setError(data.error || 'Failed to submit exam');
        }
        setLoading(false);
        setShowSubmitConfirm(false);
        return;
      }

      const submittedAt = new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });

      const timeTaken = (examData.duration * 60) - timeRemaining;

      const result = {
        ...data,
        code_exam: examData.code_exam,
        submittedAt: submittedAt,
        timeTaken: timeTaken,
        answers: answers
      };

      setExamResult(result);
      setExamFinished(true);
      setExamStarted(false);
      setShowSubmitConfirm(false);
      setLoading(false);
    } catch (err) {
      setError('Network error. Please check your connection.');
      setLoading(false);
      setShowSubmitConfirm(false);
    }
  };

  const getAnsweredCount = () => {
    return Object.keys(answers).length;
  };

  const formatTimeTaken = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  };

  const formatDuration = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    return `${minutes} minutes`;
  };

  const getScoreGrade = (score) => {
    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  };

  const handleRetakeExam = () => {
    window.location.href = '/';
  };

  // Loading state while normalizing data
  if (!examData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading exam data...</p>
        </div>
      </div>
    );
  }

  // Error state for invalid data
  if (!examData.questions || examData.questions.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Invalid Exam Data</h2>
          <p className="text-gray-600 mb-4">The exam data is incomplete or invalid.</p>
          <button
            onClick={() => window.location.href = '/'}
            className="bg-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-purple-700"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = examData.questions[currentQuestionIndex];

  // Exam Result Screen
  if (examFinished && examResult) {
    const percentage = parseFloat(examResult.grade || examResult.Grade || 0);
    const totalCorrect = examResult.total_correct || examResult.TotalCorrect || 0;
    const totalQuestion = examResult.total_question || examResult.TotalQuestion || examData.questions.length;

    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full p-8">
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className={`p-6 rounded-full ${percentage >= 80 ? 'bg-green-100' : percentage >= 60 ? 'bg-yellow-100' : 'bg-red-100'}`}>
                <CheckCircle className={`w-16 h-16 ${percentage >= 80 ? 'text-green-600' : percentage >= 60 ? 'text-yellow-600' : 'text-red-600'}`} />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Exam Completed!</h1>
            <p className="text-gray-600">Here are your results</p>
          </div>

          <div className="bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl p-8 mb-6 text-white text-center">
            <p className="text-lg mb-2 opacity-90">Your Score</p>
            <div className="flex items-center justify-center gap-4 mb-2">
              <span className="text-6xl font-bold">{percentage.toFixed(2)}%</span>
              <span className="text-4xl font-bold">({getScoreGrade(percentage)})</span>
            </div>
            <p className="text-lg opacity-90">
              {totalCorrect} correct out of {totalQuestion} questions
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="font-semibold text-gray-800 mb-4">Exam Information</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Exam Code:</span>
                  <span className="bg-purple-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                    {examResult.code_exam}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Questions:</span>
                  <span className="font-semibold text-gray-800">{totalQuestion}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Submitted At:</span>
                  <span className="font-semibold text-gray-800">{examResult.submittedAt}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="font-semibold text-gray-800 mb-4">Performance Statistics</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Correct:</span>
                  <span className="text-2xl font-bold text-green-600">{totalCorrect}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Wrong:</span>
                  <span className="text-2xl font-bold text-red-600">{totalQuestion - totalCorrect}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Time Taken:</span>
                  <span className="text-lg font-bold text-blue-600">{formatTimeTaken(examResult.timeTaken)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleRetakeExam}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-4 rounded-xl transition-colors duration-200"
            >
              Back to Home
            </button>
            <button
              onClick={() => window.print()}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-4 rounded-xl transition-colors duration-200"
            >
              Print Results
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Exam Start Screen
  if (!examStarted) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-8">
        <div className="flex justify-center mb-6">
          <div className="bg-purple-100 p-4 rounded-full">
            <FileText className="w-12 h-12 text-purple-600" />
          </div>
        </div>

        <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">
          Ready to Start?
        </h1>
        <p className="text-center text-gray-600 mb-8">
          Please review the exam information below
        </p>

        {/* === EXAM INFO === */}
        <div className="bg-gray-50 rounded-xl p-6 mb-6 space-y-4">

          <div className="flex justify-between items-center">
            <span className="text-gray-600">Exam Title:</span>
            <span className="font-semibold text-gray-800 text-right">
              {examData.title}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-gray-600">Lecturer:</span>
            <span className="font-semibold text-gray-800">
              {examData.lecturer}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-gray-600">Exam Code:</span>
            <span className="bg-purple-600 text-white px-4 py-1 rounded-full text-sm font-semibold">
              {examData.code_exam}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-gray-600">Exam Time:</span>
            <span className="font-semibold text-gray-800 text-right">
              {formatDateTime(examData.start_at)} <br /> – <br />
              {formatDateTime(examData.end_at)}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-gray-600">Duration:</span>
            <span className="font-semibold text-gray-800">
              {formatDuration(examData.duration * 60)}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-gray-600">Total Questions:</span>
            <span className="font-semibold text-gray-800">
              {examData.questions.length} questions
            </span>
          </div>

        </div>

        {/* === INSTRUCTIONS === */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-2">
            <HelpCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold text-yellow-800 mb-2">
                Important Instructions:
              </p>
              <ul className="space-y-1 text-sm text-yellow-700">
                <li>• You cannot pause the exam once started</li>
                <li>• Make sure you have a stable internet connection</li>
                <li>• The exam will auto-submit when time runs out</li>
                <li>• You can navigate between questions freely</li>
              </ul>
            </div>
          </div>
        </div>

        {/* === ERROR === */}
        {error && (
          <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-800 font-semibold">{error}</p>
            </div>
          </div>
        )}

        {/* === ACTION === */}
        <button
          onClick={handleStartExam}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-4 rounded-xl transition-colors duration-200"
        >
          Start Exam Now
        </button>
      </div>
    </div>
  );
}

  // Exam Taking Screen
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-800">Exam Code: {examData.code_exam}</h2>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 bg-blue-50 px-4 py-2 rounded-lg">
                <Clock className="w-5 h-5 text-blue-600" />
                <span className={`font-mono font-semibold ${timeRemaining < 300 ? 'text-red-600' : 'text-blue-600'}`}>
                  {formatTime(timeRemaining)}
                </span>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Progress</p>
                <p className="font-semibold text-gray-800">
                  {getAnsweredCount()}/{examData.questions.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="max-w-7xl mx-auto px-4 pt-4">
          <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-800 font-semibold">{error}</p>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-md p-4 sticky top-24">
              <h3 className="font-semibold text-gray-800 mb-4">Question Navigator</h3>
              <div className="grid grid-cols-5 gap-2">
                {examData.questions.map((q, index) => (
                  <button
                    key={q.id_question}
                    onClick={() => handleQuestionNavigation(index)}
                    className={`aspect-square rounded-lg font-semibold text-sm transition-all ${
                      index === currentQuestionIndex
                        ? 'bg-purple-600 text-white'
                        : answers[q.id_question]
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-purple-600 rounded"></div>
                  <span className="text-gray-600">Current</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-100 border-2 border-green-700 rounded"></div>
                  <span className="text-gray-600">Answered</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-gray-100 rounded"></div>
                  <span className="text-gray-600">Unanswered</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow-md p-6 mb-6">
              <div className="flex items-start justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-800">
                  Question {currentQuestionIndex + 1} of {examData.questions.length}
                </h3>
                {answers[currentQuestion.id_question] && (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                )}
              </div>

              <p className="text-gray-800 text-lg mb-8">{currentQuestion.question_text}</p>

              <div className="space-y-3">
                {currentQuestion.choices && currentQuestion.choices.length > 0 ? (
                  currentQuestion.choices.map((choice) => (
                    <button
                      key={choice.id_choice}
                      onClick={() => handleAnswerSelect(currentQuestion.id_question, choice.id_choice)}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                        answers[currentQuestion.id_question] === choice.id_choice
                          ? 'border-purple-600 bg-purple-50'
                          : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          answers[currentQuestion.id_question] === choice.id_choice
                            ? 'border-purple-600 bg-purple-600'
                            : 'border-gray-300'
                        }`}>
                          {answers[currentQuestion.id_question] === choice.id_choice && (
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          )}
                        </div>
                        <span className="text-gray-800">{choice.choice_text}</span>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="text-center text-gray-500 py-4">
                    No choices available for this question
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={handlePreviousQuestion}
                disabled={currentQuestionIndex === 0}
                className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-5 h-5" />
                Previous
              </button>

              <div className="flex items-center gap-3">
                {currentQuestionIndex === examData.questions.length - 1 ? (
                  <button
                    onClick={() => setShowSubmitConfirm(true)}
                    className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold transition-all"
                  >
                    Submit Exam
                  </button>
                ) : (
                  <button
                    onClick={handleNextQuestion}
                    className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold transition-all"
                  >
                    Next
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showSubmitConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full">
            <h3 className="text-2xl font-bold text-gray-800 mb-4">Submit Exam?</h3>
            <p className="text-gray-600 mb-6">
              You have answered {getAnsweredCount()} out of {examData.questions.length} questions.
              Are you sure you want to submit?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowSubmitConfirm(false)}
                disabled={loading}
                className="flex-1 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl font-semibold transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitExam}
                disabled={loading}
                className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold transition-all disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamTakingComponent;