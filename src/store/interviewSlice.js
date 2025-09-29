import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  // Current interview session
  currentSession: null,
  isInterviewActive: false,
  
  // Candidate info
  candidateInfo: {
    name: null,
    email: null,
    phone: null,
    resumeText: null
  },
  
  // Interview progress
  currentQuestionNumber: 0,
  questions: [],
  answers: [],
  timeRemaining: 0,
  isPaused: false,
  
  // Results
  questionResults: [],
  finalSummary: null,
  
  // All completed interviews (for dashboard)
  completedInterviews: [],
  
  // UI state
  activeTab: 'interviewee', // 'interviewee' or 'interviewer'
  loading: false,
  error: null,
  
  // Welcome back modal
  showWelcomeBack: false,
  hasUnfinishedSession: false
};

const interviewSlice = createSlice({
  name: 'interview',
  initialState,
  reducers: {
    // Session management
    startNewInterview: (state, action) => {
      const sessionId = `session_${Date.now()}`;
      state.currentSession = sessionId;
      state.candidateInfo = action.payload;
      state.isInterviewActive = true;
      state.currentQuestionNumber = 0;
      state.questions = [];
      state.answers = [];
      state.questionResults = [];
      state.finalSummary = null;
      state.error = null;
      state.hasUnfinishedSession = true;
    },

    setActiveTab: (state, action) => {
      state.activeTab = action.payload;
    },

    // Candidate info
    updateCandidateInfo: (state, action) => {
      state.candidateInfo = { ...state.candidateInfo, ...action.payload };
    },

    setCandidateInfo: (state, action) => {
      state.candidateInfo = action.payload;
    },

    // Question management
    addQuestion: (state, action) => {
      state.questions.push(action.payload);
      state.currentQuestionNumber = state.questions.length;
    },

    setCurrentQuestion: (state, action) => {
      state.currentQuestionNumber = action.payload;
    },

    // Timer management
    setTimeRemaining: (state, action) => {
      state.timeRemaining = action.payload;
    },

    pauseInterview: (state) => {
      state.isPaused = true;
    },

    resumeInterview: (state) => {
      state.isPaused = false;
    },

    // Answer management
    addAnswer: (state, action) => {
      const { questionIndex, answer, timeTaken } = action.payload;
      state.answers[questionIndex] = { answer, timeTaken, timestamp: new Date().toISOString() };
    },

    // Results management
    addQuestionResult: (state, action) => {
      state.questionResults.push(action.payload);
    },

    // Bulk operations for optimized API usage
    setBulkQuestions: (state, action) => {
      state.questions = action.payload;
    },

    setBulkEvaluations: (state, action) => {
      state.questionResults = action.payload;
    },

    setFinalSummary: (state, action) => {
      state.finalSummary = action.payload;
    },

    // Complete interview
    completeInterview: (state) => {
      if (state.currentSession && state.candidateInfo.name) {
        const completedInterview = {
          sessionId: state.currentSession,
          candidateInfo: state.candidateInfo,
          questions: state.questions,
          answers: state.answers,
          questionResults: state.questionResults,
          finalSummary: state.finalSummary,
          completedAt: new Date().toISOString(),
          duration: state.questionResults.reduce((total, result) => total + (result.timeTaken || 0), 0)
        };

        // Add to completed interviews (keep latest first)
        state.completedInterviews.unshift(completedInterview);
      }

      // Reset current session
      state.currentSession = null;
      state.isInterviewActive = false;
      state.candidateInfo = initialState.candidateInfo;
      state.currentQuestionNumber = 0;
      state.questions = [];
      state.answers = [];
      state.questionResults = [];
      state.finalSummary = null;
      state.timeRemaining = 0;
      state.isPaused = false;
      state.hasUnfinishedSession = false;
    },

    // Loading and error states
    setLoading: (state, action) => {
      state.loading = action.payload;
    },

    setError: (state, action) => {
      state.error = action.payload;
    },

    clearError: (state) => {
      state.error = null;
    },

    // Welcome back modal
    showWelcomeBackModal: (state) => {
      state.showWelcomeBack = true;
    },

    hideWelcomeBackModal: (state) => {
      state.showWelcomeBack = false;
    },

    // Reset for new interview
    resetForNewInterview: (state) => {
      state.currentSession = null;
      state.isInterviewActive = false;
      state.candidateInfo = initialState.candidateInfo;
      state.currentQuestionNumber = 0;
      state.questions = [];
      state.answers = [];
      state.questionResults = [];
      state.finalSummary = null;
      state.timeRemaining = 0;
      state.isPaused = false;
      state.hasUnfinishedSession = false;
      state.error = null;
      state.activeTab = 'interviewee';
      state.loading = false;
    },

    // Reset current interview (keep candidate info)
    resetCurrentInterview: (state) => {
      state.questions = [];
      state.answers = [];
      state.questionResults = [];
      state.finalSummary = null;
      state.timeRemaining = 0;
      state.isPaused = false;
      state.error = null;
      state.loading = false;
      // Keep currentSession and candidateInfo
    },

    // Exit interview without completing
    exitInterview: (state) => {
      // Save partial interview if there are any results
      if (state.currentSession && state.candidateInfo.name && state.questionResults.length > 0) {
        const partialInterview = {
          sessionId: state.currentSession,
          candidateInfo: state.candidateInfo,
          questions: state.questions,
          answers: state.answers,
          questionResults: state.questionResults,
          finalSummary: {
            summary: {
              overallScore: state.questionResults.length > 0 
                ? Math.round(state.questionResults.reduce((sum, result) => sum + (result.adjustedScore || 0), 0) / state.questionResults.length)
                : 0,
              summary: `Interview exited early after ${state.questionResults.length} of 6 questions.`,
              recommendation: 'INCOMPLETE',
              strengths: [],
              weaknesses: ['Interview not completed']
            }
          },
          completedAt: new Date().toISOString(),
          duration: state.questionResults.reduce((total, result) => total + (result.timeTaken || 0), 0),
          isPartial: true
        };

        // Add to completed interviews
        state.completedInterviews.unshift(partialInterview);
      }

      // Reset all interview state
      state.currentSession = null;
      state.isInterviewActive = false;
      state.candidateInfo = initialState.candidateInfo;
      state.currentQuestionNumber = 0;
      state.questions = [];
      state.answers = [];
      state.questionResults = [];
      state.finalSummary = null;
      state.timeRemaining = 0;
      state.isPaused = false;
      state.hasUnfinishedSession = false;
      state.error = null;
      state.loading = false;
    }
  }
});

export const {
  startNewInterview,
  setActiveTab,
  updateCandidateInfo,
  setCandidateInfo,
  addQuestion,
  setCurrentQuestion,
  setTimeRemaining,
  pauseInterview,
  resumeInterview,
  addAnswer,
  resetCurrentInterview,
  addQuestionResult,
  setBulkQuestions,
  setBulkEvaluations,
  setFinalSummary,
  completeInterview,
  setLoading,
  setError,
  clearError,
  showWelcomeBackModal,
  hideWelcomeBackModal,
  resetForNewInterview,
  exitInterview
} = interviewSlice.actions;

export default interviewSlice.reducer;