'use client';

import { useSelector, useDispatch } from 'react-redux';
import { Card, Button, Typography, Tag, Progress, Space, Divider } from 'antd';
import { 
  TrophyOutlined, 
  ReloadOutlined, 
  BarChartOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { resetForNewInterview, setActiveTab } from '@/store/interviewSlice';

const { Title, Text, Paragraph } = Typography;

const InterviewComplete = () => {
  const dispatch = useDispatch();
  const { finalSummary, questionResults, candidateInfo } = useSelector(
    (state) => state.interview
  );

  if (!finalSummary) {
    return (
      <Card className="text-center">
        <Text>Loading interview results...</Text>
      </Card>
    );
  }

  const handleStartNew = () => {
    dispatch(resetForNewInterview());
  };

  const handleViewDashboard = () => {
    dispatch(setActiveTab('interviewer'));
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'green';
    if (score >= 60) return 'orange';
    return 'red';
  };

  const getRecommendationIcon = (recommendation) => {
    switch (recommendation) {
      case 'HIRE':
        return <CheckCircleOutlined className="text-green-500" />;
      case 'MAYBE':
        return <ExclamationCircleOutlined className="text-orange-500" />;
      case 'REJECT':
        return <CloseCircleOutlined className="text-red-500" />;
      default:
        return null;
    }
  };

  const getRecommendationColor = (recommendation) => {
    switch (recommendation) {
      case 'HIRE': return 'success';
      case 'MAYBE': return 'warning';
      case 'REJECT': return 'error';
      default: return 'default';
    }
  };

  const averageScore = questionResults.length > 0 
    ? Math.round(questionResults.reduce((sum, result) => sum + (result.adjustedScore || 0), 0) / questionResults.length)
    : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Card */}
      <Card className="text-center">
        <TrophyOutlined className="text-6xl text-yellow-500 mb-4" />
        <Title level={2} className="mb-2">
          Interview Complete!
        </Title>
        <Text className="text-lg text-gray-600">
          Thank you for completing the interview, <strong>{candidateInfo?.name}</strong>
        </Text>
      </Card>

      {/* Overall Results */}
      <Card title={
        <Space>
          <BarChartOutlined />
          <span>Overall Results</span>
        </Space>
      }>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Score Display */}
          <div className="text-center">
            <div className="mb-4">
              <Progress
                type="circle"
                percent={finalSummary.summary?.overallScore || averageScore}
                size={120}
                strokeColor={getScoreColor(finalSummary.summary?.overallScore || averageScore)}
                format={(percent) => (
                  <div>
                    <div className="text-2xl font-bold">{percent}</div>
                    <div className="text-xs text-gray-500">SCORE</div>
                  </div>
                )}
              />
            </div>
            <Title level={4}>Overall Score</Title>
            <Text className="text-gray-600">
              Based on {questionResults.length} questions
            </Text>
          </div>

          {/* Recommendation */}
          <div className="text-center">
            <div className="mb-4">
              <div className="text-6xl mb-2">
                {getRecommendationIcon(finalSummary.summary?.recommendation)}
              </div>
              <Tag 
                color={getRecommendationColor(finalSummary.summary?.recommendation)} 
                className="text-lg px-4 py-2"
              >
                {finalSummary.summary?.recommendation || 'PENDING'}
              </Tag>
            </div>
            <Title level={4}>Recommendation</Title>
            <Text className="text-gray-600">
              Based on technical assessment
            </Text>
          </div>
        </div>

        {/* Summary */}
        <Divider />
        <div>
          <Title level={5} className="mb-3">AI Summary</Title>
          <Paragraph className="text-gray-700 bg-gray-50 p-4 rounded-lg">
            {finalSummary.summary?.summary || 'Summary not available'}
          </Paragraph>
        </div>
      </Card>

      {/* Detailed Breakdown */}
      <Card title="Question Breakdown">
        <div className="space-y-4">
          {questionResults.map((result, index) => (
            <div key={index} className="border rounded-lg p-4">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <Title level={5} className="mb-0">Question {index + 1}</Title>
                    <Tag color={
                      result.difficulty === 'Easy' ? 'green' : 
                      result.difficulty === 'Medium' ? 'orange' : 'red'
                    }>
                      {result.difficulty}
                    </Tag>
                  </div>
                  <Text className="text-gray-600 text-sm">{result.question}</Text>
                </div>
                <div className="text-right ml-4">
                  <div className="text-2xl font-bold" style={{ color: getScoreColor(result.adjustedScore) }}>
                    {result.adjustedScore}/100
                  </div>
                  <Text className="text-xs text-gray-500">
                    {result.timeTaken}s / {result.timeLimit}s
                  </Text>
                </div>
              </div>

              {/* Answer Preview */}
              <div className="mb-2">
                <Text strong>Your Answer: </Text>
                <Text className="text-gray-700">
                  {result.answer?.length > 150 
                    ? `${result.answer.substring(0, 150)}...` 
                    : result.answer
                  }
                </Text>
              </div>

              {/* Quick Feedback */}
              <div className="text-sm text-gray-600">
                <Text strong>Feedback: </Text>
                {result.feedback?.length > 100 
                  ? `${result.feedback.substring(0, 100)}...`
                  : result.feedback
                }
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Strengths and Improvements */}
      {(finalSummary.summary?.strengths?.length > 0 || finalSummary.summary?.weaknesses?.length > 0) && (
        <Card title="Key Insights">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Strengths */}
            {finalSummary.summary?.strengths?.length > 0 && (
              <div>
                <Title level={5} className="text-green-600 mb-3">
                  💪 Key Strengths
                </Title>
                <ul className="space-y-2">
                  {finalSummary.summary.strengths.map((strength, index) => (
                    <li key={index} className="flex items-start space-x-2">
                      <CheckCircleOutlined className="text-green-500 mt-1 flex-shrink-0" />
                      <Text>{strength}</Text>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Areas for Improvement */}
            {finalSummary.summary?.weaknesses?.length > 0 && (
              <div>
                <Title level={5} className="text-orange-600 mb-3">
                  📈 Areas for Growth
                </Title>
                <ul className="space-y-2">
                  {finalSummary.summary.weaknesses.map((weakness, index) => (
                    <li key={index} className="flex items-start space-x-2">
                      <ExclamationCircleOutlined className="text-orange-500 mt-1 flex-shrink-0" />
                      <Text>{weakness}</Text>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Action Buttons */}
      <Card>
        <div className="text-center">
          <Space size="large">
            <Button
              type="primary"
              size="large"
              icon={<ReloadOutlined />}
              onClick={handleStartNew}
            >
              Start New Interview
            </Button>
            
            <Button
              size="large"
              icon={<BarChartOutlined />}
              onClick={handleViewDashboard}
            >
              View Dashboard
            </Button>
          </Space>
          
          <div className="mt-4 text-gray-500">
            <Text className="text-sm">
              Your results have been saved to the interviewer dashboard
            </Text>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default InterviewComplete;