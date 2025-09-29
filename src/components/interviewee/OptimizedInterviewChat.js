'use client';

import { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Button, Input, Typography, Progress, Tag, Space, Spin, Alert, Modal } from 'antd';
import RateLimitNotification from '../RateLimitNotification';
import { SendOutlined, ClockCircleOutlined, PauseCircleOutlined, PlayCircleOutlined, StopOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { 
  addAnswer, 
  setBulkQuestions,
  setBulkEvaluations,
  setFinalSummary, 
  completeInterview,
  setTimeRemaining, 
  pauseInterview, 
  resumeInterview,
  setLoading,
  setError,
  exitInterview,
  resetCurrentInterview,
  setCurrentQuestion 
} from '@/store/interviewSlice';
import apiService from '@/services/apiService';

const { TextArea } = Input;
const { Text, Title } = Typography;

const OptimizedInterviewChat = () => {
  const dispatch = useDispatch();
  const { 
    candidateInfo, 
    currentSession, 
    questions, 
    answers,
    currentQuestionNumber, 
    timeRemaining, 
    isPaused, 
    questionResults,
    finalSummary,
    loading,
    error 
  } = useSelector((state) => state.interview);

  // Component state
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [isEvaluatingAll, setIsEvaluatingAll] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  
  const timerRef = useRef(null);
  const answerStartTime = useRef(Date.now());

  // Constants
  const TOTAL_QUESTIONS = 6;
  const TIME_LIMITS = { Easy: 60, Medium: 120, Hard: 240 };
  const DIFFICULTIES = ['Easy', 'Easy', 'Medium', 'Medium', 'Hard', 'Hard'];

  // Generate all questions at the start of the interview
  useEffect(() => {
    if (candidateInfo?.resumeText && questions.length === 0 && !isGeneratingQuestions) {
      generateAllQuestions();
    }
  }, [candidateInfo?.resumeText, questions.length]);

  // Timer logic for current question
  useEffect(() => {
    if (timeRemaining > 0 && !isPaused && !loading && currentQuestionNumber < questions.length) {
      timerRef.current = setInterval(() => {
        dispatch(setTimeRemaining(timeRemaining - 1));
      }, 1000);
    } else if (timeRemaining === 0 && !isPaused && currentQuestionNumber < questions.length) {
      // Time's up - auto submit
      handleSubmitAnswer(true);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [timeRemaining, isPaused, loading, currentQuestionNumber, questions.length]);

  // Start timer when a new question is shown
  useEffect(() => {
    if (questions.length > 0 && currentQuestionNumber < questions.length && !isPaused) {
      const currentQuestion = questions[currentQuestionNumber];
      if (currentQuestion && timeRemaining === 0) {
        dispatch(setTimeRemaining(currentQuestion.timeLimit));
        answerStartTime.current = Date.now();
      }
    }
  }, [currentQuestionNumber, questions, isPaused]);

  const generateAllQuestions = async () => {
    setIsGeneratingQuestions(true);
    dispatch(setLoading(true));
    
    try {
      console.log('Generating all questions at once...');
      const result = await apiService.generateBulkQuestions({
        candidateInfo,
        sessionId: currentSession,
        totalQuestions: TOTAL_QUESTIONS
      });

      console.log('All questions generated:', result.questions);
      dispatch(setBulkQuestions(result.questions));
      
      // Start the first question timer
      if (result.questions.length > 0) {
        dispatch(setTimeRemaining(result.questions[0].timeLimit));
        answerStartTime.current = Date.now();
      }
      
    } catch (error) {
      console.error('Error generating questions:', error);
      dispatch(setError('Failed to generate interview questions. Please try again.'));
    } finally {
      setIsGeneratingQuestions(false);
      dispatch(setLoading(false));
    }
  };

  const handleSubmitAnswer = async (isTimeout = false) => {
    if (!currentAnswer.trim() && !isTimeout) {
      return;
    }

    const timeTaken = Math.floor((Date.now() - answerStartTime.current) / 1000);
    const answerText = isTimeout ? currentAnswer.trim() || 'No answer provided (timeout)' : currentAnswer.trim();
    
    // Save the answer
    dispatch(addAnswer({
      questionIndex: currentQuestionNumber,
      answer: answerText,
      timeTaken
    }));

    // Clear current answer and move to next question
    setCurrentAnswer('');
    
    // Check if this was the last question
    if (currentQuestionNumber + 1 >= questions.length) {
      // All questions completed - evaluate all answers at once
      await evaluateAllAnswers();
    } else {
      // Move to next question
      dispatch(setCurrentQuestion(currentQuestionNumber + 1));
      const nextQuestion = questions[currentQuestionNumber + 1];
      dispatch(setTimeRemaining(nextQuestion.timeLimit));
      answerStartTime.current = Date.now();
    }
  };

  const evaluateAllAnswers = async () => {
    setIsEvaluatingAll(true);
    dispatch(setLoading(true));
    
    try {
      console.log('Evaluating all answers at once...');
      
      // Include the current answer if we're submitting it
      const allAnswers = [...answers];
      if (currentAnswer.trim()) {
        allAnswers[currentQuestionNumber] = {
          answer: currentAnswer.trim(),
          timeTaken: Math.floor((Date.now() - answerStartTime.current) / 1000)
        };
      }

      const result = await apiService.evaluateBulkAnswers({
        candidateInfo,
        questions,
        answers: allAnswers,
        sessionId: currentSession
      });

      console.log('All answers evaluated:', result.evaluations);
      dispatch(setBulkEvaluations(result.evaluations));
      
      // Generate final summary
      await generateFinalSummary(result.evaluations);
      
    } catch (error) {
      console.error('Error evaluating answers:', error);
      dispatch(setError('Failed to evaluate answers. Please try again.'));
    } finally {
      setIsEvaluatingAll(false);
      dispatch(setLoading(false));
    }
  };

  const generateFinalSummary = async (evaluations) => {
    try {
      console.log('Generating final summary...');
      const result = await apiService.generateSummary({
        sessionId: currentSession,
        candidateInfo,
        questionResults: evaluations
      });

      console.log('Summary generated successfully:', result);
      dispatch(setFinalSummary(result));
      dispatch(completeInterview());
      
    } catch (error) {
      console.error('Error generating summary:', error);
      dispatch(setError('Failed to generate interview summary.'));
    }
  };

  const handlePauseResume = () => {
    if (isPaused) {
      dispatch(resumeInterview());
    } else {
      dispatch(pauseInterview());
    }
  };

  const handleExitInterview = () => {
    setShowExitModal(true);
  };

  const confirmExit = () => {
    dispatch(exitInterview());
    setShowExitModal(false);
  };

  const handleRestartInterview = () => {
    Modal.confirm({
      title: 'Restart Interview',
      content: 'Are you sure you want to restart the interview? All progress will be lost.',
      onOk: () => {
        dispatch(resetCurrentInterview());
        setCurrentAnswer('');
        setIsGeneratingQuestions(false);
        setIsEvaluatingAll(false);
      }
    });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimeColor = () => {
    if (timeRemaining > 30) return 'green';
    if (timeRemaining > 10) return 'orange';
    return 'red';
  };

  const getCurrentProgress = () => {
    if (questions.length === 0) return 0;
    const completedQuestions = currentQuestionNumber + (answers[currentQuestionNumber] ? 1 : 0);
    return Math.round((completedQuestions / TOTAL_QUESTIONS) * 100);
  };

  // Loading state for question generation
  if (isGeneratingQuestions || (questions.length === 0 && !error)) {
    return (
      <Card className="max-w-2xl mx-auto">
        <div className="text-center py-8">
          <Spin size="large" />
          <Title level={4} className="mt-4 mb-2">Preparing Your Interview</Title>
          <Text className="text-gray-600">
            Our AI is analyzing your resume and generating personalized questions...
          </Text>
          <div className="mt-4 text-sm text-gray-500">
            This may take 30-60 seconds. Please wait.
          </div>
        </div>
      </Card>
    );
  }

  // All questions completed - show evaluation loading
  if (currentQuestionNumber >= questions.length && isEvaluatingAll) {
    return (
      <Card className="max-w-2xl mx-auto">
        <div className="text-center py-8">
          <Spin size="large" />
          <Title level={4} className="mt-4 mb-2">Evaluating Your Answers</Title>
          <Text className="text-gray-600">
            Our AI is evaluating all your responses and preparing your results...
          </Text>
          <div className="mt-4 text-sm text-gray-500">
            This may take 30-60 seconds. Please wait.
          </div>
        </div>
      </Card>
    );
  }

  const currentQuestion = questions[currentQuestionNumber];

  if (!currentQuestion) {
    return (
      <Card className="max-w-2xl mx-auto">
        <Alert
          message="No questions available"
          description="Please restart the interview to generate new questions."
          type="warning"
          showIcon
          action={
            <Button onClick={handleRestartInterview}>
              Restart Interview
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {error && (
        <Alert
          message="Error"
          description={error}
          type="error"
          showIcon
          closable
          onClose={() => dispatch(setError(null))}
        />
      )}

      {/* Header */}
      <Card>
        <div className="flex justify-between items-center">
          <div>
            <Title level={3} className="mb-1">
              Question {currentQuestionNumber + 1} of {TOTAL_QUESTIONS}
            </Title>
            <Space size="large">
              <Tag color={currentQuestion.difficulty === 'Easy' ? 'green' : currentQuestion.difficulty === 'Medium' ? 'orange' : 'red'}>
                {currentQuestion.difficulty}
              </Tag>
              <Tag color="blue">{currentQuestion.category || 'Technical'}</Tag>
            </Space>
          </div>
          <div className="flex items-center space-x-4">
            <ClockCircleOutlined className={`text-${getTimeColor()}-500`} />
            <Text className={`text-${getTimeColor()}-600 font-mono text-lg`}>
              {formatTime(timeRemaining)}
            </Text>
            <Button
              size="small"
              icon={isPaused ? <PlayCircleOutlined /> : <PauseCircleOutlined />}
              onClick={handlePauseResume}
            >
              {isPaused ? 'Resume' : 'Pause'}
            </Button>
            <Button
              size="small"
              danger
              icon={<StopOutlined />}
              onClick={handleExitInterview}
            >
              Exit
            </Button>
          </div>
        </div>
        
        {/* Debug Info */}
        <div className="mt-4 p-2 bg-gray-100 rounded text-xs">
          <Text strong>Progress: </Text>
          Questions Generated: {questions.length} | Current: {currentQuestionNumber + 1} | 
          Answers: {Object.keys(answers).length} | Final Summary: {finalSummary ? 'Ready' : 'Pending'}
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

      {/* Question */}
      <Card>
        <Title level={4} className="mb-4">
          {currentQuestion.question}
        </Title>
        
        <TextArea
          value={currentAnswer}
          onChange={(e) => setCurrentAnswer(e.target.value)}
          placeholder="Type your answer here..."
          rows={8}
          disabled={isPaused || loading}
          className="mb-4"
        />
        
        <div className="flex justify-between items-center">
          <Text className="text-gray-500">
            Characters: {currentAnswer.length}
          </Text>
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={() => handleSubmitAnswer(false)}
            disabled={!currentAnswer.trim() || isPaused || loading}
            size="large"
          >
            {currentQuestionNumber + 1 === questions.length ? 'Complete Interview' : 'Next Question'}
          </Button>
        </div>
      </Card>

      {/* Exit Confirmation Modal */}
      <Modal
        title="Exit Interview"
        open={showExitModal}
        onCancel={() => setShowExitModal(false)}
        footer={[
          <Button key="cancel" onClick={() => setShowExitModal(false)}>
            Cancel
          </Button>,
          <Button key="exit" type="primary" danger onClick={confirmExit}>
            Exit Interview
          </Button>
        ]}
      >
        <div className="py-4">
          <ExclamationCircleOutlined className="text-yellow-500 mr-2" />
          Are you sure you want to exit the interview?
          <ul className="mt-2 text-sm text-gray-600">
            <li>Your progress will be saved</li>
            <li>You can continue later using "Welcome Back" option</li>
            <li>Completed answers will be preserved</li>
          </ul>
        </div>
      </Modal>
    </div>
  );
};

export default OptimizedInterviewChat;