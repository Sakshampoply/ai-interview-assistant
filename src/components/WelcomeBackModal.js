'use client';

import { useSelector, useDispatch } from 'react-redux';
import { Modal, Button, Typography, Space } from 'antd';
import { PlayCircleOutlined, DeleteOutlined, StopOutlined } from '@ant-design/icons';
import { hideWelcomeBackModal, resumeInterview, resetForNewInterview, exitInterview } from '@/store/interviewSlice';

const { Title, Text } = Typography;

const WelcomeBackModal = () => {
  const dispatch = useDispatch();
  const { showWelcomeBack, hasUnfinishedSession, candidateInfo, currentQuestionNumber } = useSelector(
    (state) => state.interview
  );

  const handleResume = () => {
    dispatch(resumeInterview());
    dispatch(hideWelcomeBackModal());
  };

  const handleStartNew = () => {
    dispatch(resetForNewInterview());
    dispatch(hideWelcomeBackModal());
  };

  const handleExitAndSave = () => {
    dispatch(exitInterview());
    dispatch(hideWelcomeBackModal());
  };

  return (
    <Modal
      open={showWelcomeBack && hasUnfinishedSession}
      onCancel={() => dispatch(hideWelcomeBackModal())}
      footer={null}
      centered
      width={500}
    >
      <div className="text-center py-4">
        <Title level={3} className="mb-4">
          👋 Welcome Back!
        </Title>
        
        <Text className="text-gray-600 block mb-6">
          You have an unfinished interview session with{' '}
          <strong>{candidateInfo?.name || 'a candidate'}</strong>.
          <br />
          Progress: Question {currentQuestionNumber} of 6
        </Text>

        <Space direction="vertical" size="middle" className="w-full">
          <Space direction="horizontal" size="large" className="w-full justify-center">
            <Button
              type="primary"
              size="large"
              icon={<PlayCircleOutlined />}
              onClick={handleResume}
            >
              Continue Interview
            </Button>
            
            <Button
              size="large"
              icon={<StopOutlined />}
              onClick={handleExitAndSave}
            >
              Save & Exit
            </Button>
          </Space>
          
          <div className="text-center">
            <Button
              size="small"
              type="text"
              icon={<DeleteOutlined />}
              onClick={handleStartNew}
              danger
            >
              Discard & Start New
            </Button>
          </div>
        </Space>
      </div>
    </Modal>
  );
};

export default WelcomeBackModal;