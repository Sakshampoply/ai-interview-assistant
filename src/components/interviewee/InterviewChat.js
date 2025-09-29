'use client';

import { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Button, Input, Typography, Progress, Tag, Space, Spin, Alert, Modal } from 'antd';
import RateLimitNotification from '../RateLimitNotification';
import { SendOutlined, ClockCircleOutlined, PauseCircleOutlined, PlayCircleOutlined, StopOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { 
  addQuestion, 
  addAnswer, 
  addQuestionResult, 
  setFinalSummary, 
  completeInterview,
  setTimeRemaining, 
  pauseInterview, 
  resumeInterview,
  setLoading,
  setError,
  exitInterview,
  resetCurrentInterview 
} from '@/store/interviewSlice';
import { apiService } from '@/services/apiService';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const InterviewChat = () => {
  const dispatch = useDispatch();
  const {
    currentSession,
    candidateInfo,
    questions,
    currentQuestionNumber,
    timeRemaining,
    isPaused,
    questionResults,
    loading,
    finalSummary
  } = useSelector((state) => state.interview);

  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isGeneratingQuestion, setIsGeneratingQuestion] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [showRateLimit, setShowRateLimit] = useState(false);
  const [rateLimitRetryAfter, setRateLimitRetryAfter] = useState(0);
  const [showExitModal, setShowExitModal] = useState(false);
  const timerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const TOTAL_QUESTIONS = 6;
  const TIME_LIMITS = { Easy: 60, Medium: 120, Hard: 240 };
  const DIFFICULTIES = ['Easy', 'Easy', 'Medium', 'Medium', 'Hard', 'Hard'];

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [questions, questionResults]);

  // Generate first question on mount
  useEffect(() => {
    if (questions.length === 0 && questionResults.length === 0 && !isGeneratingQuestion && !isEvaluating) {
      generateNextQuestion();
    }
  }, []); // Empty dependency array - only run once on mount

  // Generate next question when previous answer is evaluated
  useEffect(() => {
    // Only generate if we have results and need more questions
    if (questionResults.length > 0 && 
        questionResults.length < TOTAL_QUESTIONS && 
        questionResults.length === questions.length && // All questions have been answered
        !isGeneratingQuestion && 
        !isEvaluating) {
      
      console.log(`Generating question ${questionResults.length + 1} after evaluating ${questionResults.length} answers`);
      
      // Add a small delay to ensure state is fully updated
      const timeoutId = setTimeout(() => {
        generateNextQuestion();
      }, 2000);
      
      return () => clearTimeout(timeoutId);
    }
  }, [questionResults.length, questions.length, isGeneratingQuestion, isEvaluating]);

  // Generate summary when all questions are completed
  useEffect(() => {
    if (questionResults.length === TOTAL_QUESTIONS && !finalSummary && !isGeneratingQuestion && !isEvaluating) {
      console.log('All questions completed, generating summary...');
      generateFinalSummary();
    }
  }, [questionResults.length, finalSummary, isGeneratingQuestion, isEvaluating]);

  // Timer logic
  useEffect(() => {
    if (timeRemaining > 0 && !isPaused && !isEvaluating) {
      timerRef.current = setInterval(() => {
        dispatch(setTimeRemaining(timeRemaining - 1));
      }, 1000);
    } else if (timeRemaining === 0 && !isPaused && questions.length > 0 && !isEvaluating) {
      // Time's up - auto submit (only if not already evaluating)
      handleSubmitAnswer(true);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [timeRemaining, isPaused, isEvaluating, questions.length]);

  const generateNextQuestion = async () => {
    // Check if we should generate final summary instead
    if (questionResults.length >= TOTAL_QUESTIONS) {
      await generateFinalSummary();
      return;
    }

    // Prevent multiple simultaneous question generation
    if (isGeneratingQuestion || isEvaluating) {
      console.log('Skipping question generation - already in progress');
      return;
    }

    // Don't generate if we already have an unanswered question
    if (questions.length > questionResults.length) {
      console.log('Skipping question generation - unanswered question exists');
      return;
    }

    // Additional check: Don't exceed total questions
    if (questions.length >= TOTAL_QUESTIONS) {
      console.log('Skipping question generation - reached total questions');
      return;
    }

    setIsGeneratingQuestion(true);
    
    try {
      const questionNumber = questions.length + 1;
      const difficulty = DIFFICULTIES[questions.length];
      const timeLimit = TIME_LIMITS[difficulty];
      
      const previousQuestions = questions.map(q => q.question);
      
      const result = await apiService.generateQuestion({
        sessionId: currentSession,
        questionNumber,
        previousQuestions
      });

      dispatch(addQuestion(result));
      dispatch(setTimeRemaining(timeLimit));
      setStartTime(Date.now());
      setCurrentAnswer('');
      
    } catch (error) {
      console.error('Error generating question:', error);
      if (error.message.includes('rate limit') || error.message.includes('wait')) {
        const retryMatch = error.message.match(/(\d+)\s*seconds?/);
        const retryAfter = retryMatch ? parseInt(retryMatch[1]) : 60;
        setRateLimitRetryAfter(retryAfter);
        setShowRateLimit(true);
      } else {
        dispatch(setError('Failed to generate question. Please try again.'));
      }
    } finally {
      setIsGeneratingQuestion(false);
    }
  };

  const handleSubmitAnswer = async (isTimeUp = false) => {
    const currentQuestion = questions[questions.length - 1];
    if (!currentQuestion || isEvaluating) return; // Prevent multiple simultaneous calls

    setIsEvaluating(true);
    const timeTaken = Math.floor((Date.now() - startTime) / 1000);

    try {
      // Add answer to store
      dispatch(addAnswer({
        questionIndex: questions.length - 1,
        answer: currentAnswer || 'No answer provided',
        timeTaken
      }));

      // Evaluate answer
      const evaluation = await apiService.evaluateAnswer({
        sessionId: currentSession,
        questionId: currentQuestion.questionId,
        question: currentQuestion.question,
        answer: currentAnswer || 'No answer provided',
        difficulty: currentQuestion.difficulty,
        timeTaken,
        timeLimit: currentQuestion.timeLimit
      });

      // Add result to store
      dispatch(addQuestionResult({
        ...currentQuestion,
        answer: currentAnswer || 'No answer provided',
        ...evaluation
      }));

      // The next question will be generated by the useEffect watching questionResults

    } catch (error) {
      console.error('Error evaluating answer:', error);
      if (error.message.includes('rate limit') || error.message.includes('wait')) {
        const retryMatch = error.message.match(/(\d+)\s*seconds?/);
        const retryAfter = retryMatch ? parseInt(retryMatch[1]) : 60;
        setRateLimitRetryAfter(retryAfter);
        setShowRateLimit(true);
      } else {
        dispatch(setError('Failed to evaluate answer. Please try again.'));
      }
    } finally {
      setIsEvaluating(false);
    }
  };

  const generateFinalSummary = async () => {
    console.log('Starting summary generation...');
    console.log('Question results:', questionResults);
    console.log('Candidate info:', candidateInfo);
    
    dispatch(setLoading(true));
    
    try {
      console.log('Calling API service for summary...');
      const result = await apiService.generateSummary({
        sessionId: currentSession,
        candidateInfo,
        questionResults
      });

      console.log('Summary generated successfully:', result);
      dispatch(setFinalSummary(result));
      dispatch(completeInterview());
      
    } catch (error) {
      console.error('Error generating summary:', error);
      dispatch(setError('Failed to generate interview summary.'));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handlePauseResume = () => {
    if (isPaused) {
      dispatch(resumeInterview());
    } else {
      dispatch(pauseInterview());
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimeColor = () => {
    const currentQuestion = questions[questions.length - 1];
    if (!currentQuestion) return 'blue';
    
    const ratio = timeRemaining / currentQuestion.timeLimit;
    if (ratio > 0.5) return 'green';
    if (ratio > 0.25) return 'orange';
    return 'red';
  };

  const getCurrentProgress = () => {
    return Math.round((questionResults.length / TOTAL_QUESTIONS) * 100);
  };

  const canSubmit = () => {
    return currentAnswer.trim().length > 0 && !isEvaluating && !isGeneratingQuestion;
  };

  const handleRateLimitComplete = () => {
    setShowRateLimit(false);
    setRateLimitRetryAfter(0);
    // Retry the last operation
    if (questions.length > questionResults.length && !isEvaluating) {
      // Retry answer evaluation if that's what failed
      if (currentAnswer.trim()) {
        handleSubmitAnswer();
      }
    } else if (!isGeneratingQuestion) {
      // Retry question generation if that's what failed
      generateNextQuestion();
    }
  };

  const handleExitInterview = () => {
    setShowExitModal(true);
  };

  const confirmExitInterview = () => {
    dispatch(exitInterview());
    setShowExitModal(false);
  };

  const cancelExitInterview = () => {
    setShowExitModal(false);
  };

  const handleRestartInterview = () => {
    setIsGeneratingQuestion(false);
    setIsEvaluating(false);
    setCurrentAnswer('');
    setShowRateLimit(false);
    setRateLimitRetryAfter(0);
    dispatch(resetCurrentInterview());
    // Generate first question after reset
    setTimeout(() => {
      generateNextQuestion();
    }, 500);
  };

  // Reset stuck states on component mount
  useEffect(() => {
    // If we're stuck in evaluating state on mount, reset it
    if (isEvaluating && !currentAnswer.trim()) {
      setIsEvaluating(false);
    }
    // If we're stuck in generating state on mount, reset it
    if (isGeneratingQuestion && questions.length === questionResults.length) {
      setIsGeneratingQuestion(false);
    }
  }, []);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Rate Limit Notification */}
      <RateLimitNotification
        show={showRateLimit}
        retryAfter={rateLimitRetryAfter}
        onComplete={handleRateLimitComplete}
      />

      {/* Progress Header */}
      <Card className="mb-4">
        <div className="flex justify-between items-center mb-4">
          <div>
            <Title level={4} className="mb-1">
              Interview Progress
            </Title>
            <Text className="text-gray-600">
              Question {Math.min(currentQuestionNumber + 1, TOTAL_QUESTIONS)} of {TOTAL_QUESTIONS}
            </Text>
          </div>
          <div className="text-right">
            <div className="flex items-center space-x-2 mb-2">
              <ClockCircleOutlined className={`text-${getTimeColor()}-500`} />
              <Text className={`text-${getTimeColor()}-600 font-mono text-lg`}>
                {formatTime(timeRemaining)}
              </Text>
              <Button
                size="small"
                icon={isPaused ? <PlayCircleOutlined /> : <PauseCircleOutlined />}
                onClick={handlePauseResume}
                disabled={isEvaluating || isGeneratingQuestion}
              >
                {isPaused ? 'Resume' : 'Pause'}
              </Button>
              <Button
                size="small"
                danger
                icon={<StopOutlined />}
                onClick={handleExitInterview}
                disabled={isEvaluating || isGeneratingQuestion}
              >
                Exit
              </Button>
              {/* Manual summary button - for testing */}
              {questionResults.length >= 3 && !finalSummary && (
                <Button
                  size="small"
                  type="primary"
                  onClick={generateFinalSummary}
                  disabled={isEvaluating || isGeneratingQuestion}
                >
                  Generate Summary
                </Button>
              )}
              {/* Emergency restart button - only show if there are multiple questions or stuck states */}
              {(questions.length > 1 || (questions.length > 0 && questionResults.length === 0 && !isGeneratingQuestion && !isEvaluating)) && (
                <Button
                  size="small"
                  type="dashed"
                  onClick={handleRestartInterview}
                >
                  Restart
                </Button>
              )}
            </div>
          </div>
        </div>
        
        {/* Debug Info - Remove in production */}
        <div className="mb-4 p-2 bg-gray-100 rounded text-xs">
          <Text strong>Debug: </Text>
          Questions: {questions.length} | Results: {questionResults.length} | 
          Generating: {isGeneratingQuestion ? 'Yes' : 'No'} | 
          Evaluating: {isEvaluating ? 'Yes' : 'No'} | 
          Summary: {finalSummary ? 'Generated' : 'Not Generated'} | 
          Current Answer Length: {currentAnswer.length}
        </div>
        
        <Progress 
          percent={getCurrentProgress()} 
          status="active"
          strokeColor={{
            '0%': '#108ee9',
            '100%': '#87d068',
          }}
        />
      </Card>

      {/* Chat Messages */}
      <Card className="mb-4" style={{ minHeight: '500px' }}>
        <div className="space-y-6 mb-6">
          {/* Welcome Message */}
          {questions.length === 0 && questionResults.length === 0 && !isGeneratingQuestion && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <Text className="text-blue-800">
                <strong>Welcome to your interview, {candidateInfo?.name}!</strong><br />
                You'll be asked 6 questions with increasing difficulty. Take your time and provide detailed answers.
                Good luck! 🚀
              </Text>
            </div>
          )}

          {/* Questions and Results */}
          {questions.map((question, index) => {
            const result = questionResults[index];
            
            return (
              <div key={index} className="space-y-4">
                {/* Question */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <Title level={5} className="mb-1">
                      Question {index + 1}
                    </Title>
                    <Tag color={
                      question.difficulty === 'Easy' ? 'green' : 
                      question.difficulty === 'Medium' ? 'orange' : 'red'
                    }>
                      {question.difficulty} • {question.timeLimit}s
                    </Tag>
                  </div>
                  <Paragraph>{question.question}</Paragraph>
                </div>

                {/* Answer and Feedback */}
                {result && (
                  <div className="ml-6 space-y-3">
                    {/* User Answer */}
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <Text strong className="text-blue-800">Your Answer:</Text>
                      <Paragraph className="mt-1 mb-0">{result.answer}</Paragraph>
                    </div>

                    {/* AI Feedback */}
                    <div className="bg-green-50 p-3 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <Text strong className="text-green-800">AI Evaluation:</Text>
                        <Tag color="blue">{result.adjustedScore}/100</Tag>
                      </div>
                      <Paragraph className="mb-2">{result.feedback}</Paragraph>
                      
                      {result.strengths && result.strengths.length > 0 && (
                        <div className="mb-2">
                          <Text strong className="text-green-600">Strengths: </Text>
                          <Text>{result.strengths.join(', ')}</Text>
                        </div>
                      )}
                      
                      {result.improvements && result.improvements.length > 0 && (
                        <div>
                          <Text strong className="text-orange-600">Areas for Improvement: </Text>
                          <Text>{result.improvements.join(', ')}</Text>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Loading States */}
          {isGeneratingQuestion && (
            <div className="text-center py-8">
              <Spin size="large" />
              <div className="mt-4">
                <Text>Generating your next question...</Text>
                <div className="text-xs text-gray-500 mt-2">
                  If this takes too long, you may have hit the API rate limit
                </div>
              </div>
            </div>
          )}

          {isEvaluating && (
            <div className="text-center py-4">
              <Spin />
              <Text className="ml-2">AI is evaluating your answer...</Text>
              <div className="text-xs text-gray-500 mt-2">
                This usually takes 5-10 seconds
              </div>
            </div>
          )}
        </div>

        <div ref={messagesEndRef} />
      </Card>

      {/* Answer Input */}
      {questions.length > questionResults.length && !isGeneratingQuestion && !isEvaluating && (
        <Card>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <Title level={5} className="mb-0">
                Your Answer
              </Title>
              {isPaused && (
                <Alert message="Interview Paused" type="warning" showIcon />
              )}
            </div>
            
            <TextArea
              value={currentAnswer}
              onChange={(e) => setCurrentAnswer(e.target.value)}
              placeholder="Type your answer here..."
              rows={4}
              disabled={isPaused}
            />
            
            <div className="flex justify-between items-center">
              <Text className="text-gray-500">
                {currentAnswer.length} characters
              </Text>
              
              <Button
                type="primary"
                icon={<SendOutlined />}
                onClick={() => handleSubmitAnswer()}
                disabled={!canSubmit() || isPaused}
                size="large"
              >
                Submit Answer
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Exit Interview Modal */}
      <Modal
        title={
          <div className="flex items-center space-x-2">
            <ExclamationCircleOutlined className="text-orange-500" />
            <span>Exit Interview</span>
          </div>
        }
        open={showExitModal}
        onOk={confirmExitInterview}
        onCancel={cancelExitInterview}
        okText="Yes, Exit Interview"
        cancelText="Continue Interview"
        okButtonProps={{ danger: true }}
        centered
      >
        <div className="py-4">
          <Text>
            Are you sure you want to exit the interview? 
          </Text>
          <div className="mt-3 p-3 bg-orange-50 rounded-lg">
            <Text className="text-orange-800">
              <strong>What happens when you exit:</strong>
              <ul className="mt-2 ml-4 list-disc">
                <li>Your progress will be saved as a partial interview</li>
                <li>Completed questions and scores will be preserved</li>
                <li>The interview will be marked as "INCOMPLETE" in the dashboard</li>
                <li>You can start a fresh interview anytime</li>
              </ul>
            </Text>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default InterviewChat;