'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Steps, Button, message } from 'antd';
import ResumeUpload from './interviewee/ResumeUpload';
import CandidateInfoForm from './interviewee/CandidateInfoForm';
import OptimizedInterviewChat from './interviewee/OptimizedInterviewChat';
import InterviewChat from './interviewee/InterviewChat';
import InterviewComplete from './interviewee/InterviewComplete';
import { 
  startNewInterview, 
  showWelcomeBackModal, 
  setError,
  clearError 
} from '@/store/interviewSlice';

const { Step } = Steps;

const IntervieweeTab = () => {
  const dispatch = useDispatch();
  const { 
    currentSession, 
    isInterviewActive, 
    candidateInfo, 
    finalSummary,
    hasUnfinishedSession,
    error 
  } = useSelector((state) => state.interview);

  const [currentStep, setCurrentStep] = useState(0);

  // Determine current step based on state
  useEffect(() => {
    if (finalSummary) {
      setCurrentStep(3); // Interview complete
    } else if (isInterviewActive && candidateInfo?.name && candidateInfo?.email && candidateInfo?.phone) {
      setCurrentStep(2); // Interview in progress
    } else if (candidateInfo?.resumeText) {
      setCurrentStep(1); // Resume uploaded, need info
    } else {
      setCurrentStep(0); // Initial state
    }
  }, [isInterviewActive, candidateInfo, finalSummary]);

  // Check for unfinished session on mount
  useEffect(() => {
    if (hasUnfinishedSession && !isInterviewActive && candidateInfo?.name) {
      dispatch(showWelcomeBackModal());
    }
  }, [hasUnfinishedSession, isInterviewActive, candidateInfo?.name, dispatch]);

  // Handle errors
  useEffect(() => {
    if (error) {
      message.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const handleResumeUploaded = (data) => {
    // Resume uploaded successfully, move to candidate info verification
    setCurrentStep(1);
  };

  const handleCandidateInfoComplete = (info) => {
    // All candidate info collected, start interview
    dispatch(startNewInterview(info));
    setCurrentStep(2);
  };

  const steps = [
    {
      title: 'Upload Resume',
      description: 'Upload your PDF or DOCX resume',
    },
    {
      title: 'Verify Information',
      description: 'Confirm your contact details',
    },
    {
      title: 'Interview',
      description: 'Answer AI-generated questions',
    },
    {
      title: 'Complete',
      description: 'Review your results',
    },
  ];

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 0:
        return <ResumeUpload onSuccess={handleResumeUploaded} />;
      case 1:
        return <CandidateInfoForm onComplete={handleCandidateInfoComplete} />;
      case 2:
        return <OptimizedInterviewChat />;
      case 3:
        return <InterviewComplete />;
      default:
        return <ResumeUpload onSuccess={handleResumeUploaded} />;
    }
  };

  return (
    <div className="w-full flex justify-center">
      <div className="w-full max-w-4xl mx-auto p-6">
        {/* Progress Steps */}
        <Card className="mb-6">
          <Steps current={currentStep} className="mb-4">
            {steps.map((step, index) => (
              <Step
                key={index}
                title={step.title}
                description={step.description}
              />
            ))}
          </Steps>
        </Card>

        {/* Current Step Content */}
        <div className="min-h-[600px] flex justify-center">
          <div className="w-full">
            {renderCurrentStep()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntervieweeTab;