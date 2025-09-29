export const INTERVIEW_CONFIG = {
  TOTAL_QUESTIONS: 6,
  QUESTIONS_PER_DIFFICULTY: 2,
  TIME_LIMITS: {
    Easy: 60,
    Medium: 120,
    Hard: 240
  },
  DIFFICULTIES: ['Easy', 'Easy', 'Medium', 'Medium', 'Hard', 'Hard'],
  ROLE: 'Full Stack Developer (React/Node.js)'
};

export const SCORE_WEIGHTS = {
  TECHNICAL_ACCURACY: 0.4,
  COMPLETENESS: 0.3,
  COMMUNICATION: 0.2,
  TIME_MANAGEMENT: 0.1
};

export const generateSessionId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

export const calculateTimeBonus = (timeTaken, timeLimit) => {
  if (timeTaken <= timeLimit * 0.5) return 1.1; // 10% bonus for very fast
  if (timeTaken <= timeLimit * 0.8) return 1.05; // 5% bonus for fast
  return 1.0; // No bonus/penalty
};

export const getRecommendation = (overallScore) => {
  if (overallScore >= 80) return 'HIRE';
  if (overallScore >= 60) return 'MAYBE';
  return 'REJECT';
};