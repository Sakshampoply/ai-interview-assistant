'use client';

import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  Card, 
  Table, 
  Button, 
  Input, 
  Select, 
  Space, 
  Tag, 
  Typography, 
  Empty,
  Modal,
  Progress,
  Divider
} from 'antd';
import { 
  SearchOutlined, 
  EyeOutlined, 
  PlusOutlined,
  UserOutlined,
  TrophyOutlined,
  ClockCircleOutlined,
  CalendarOutlined
} from '@ant-design/icons';
import { setActiveTab, resetForNewInterview } from '@/store/interviewSlice';

const { Title, Text, Paragraph } = Typography;
const { Search } = Input;
const { Option } = Select;

const InterviewerTab = () => {
  const dispatch = useDispatch();
  const { completedInterviews } = useSelector((state) => state.interview);
  
  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);

  // Filter and sort interviews
  const filteredInterviews = completedInterviews
    .filter(interview => {
      const searchLower = searchText.toLowerCase();
      return (
        interview.candidateInfo?.name?.toLowerCase().includes(searchLower) ||
        interview.candidateInfo?.email?.toLowerCase().includes(searchLower) ||
        interview.sessionId?.toLowerCase().includes(searchLower)
      );
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'score':
          return (b.finalSummary?.overallScore || b.finalSummary?.summary?.overallScore || 0) - (a.finalSummary?.overallScore || a.finalSummary?.summary?.overallScore || 0);
        case 'name':
          return (a.candidateInfo?.name || '').localeCompare(b.candidateInfo?.name || '');
        case 'date':
        default:
          return new Date(b.completedAt) - new Date(a.completedAt);
      }
    });

  const handleStartNewInterview = () => {
    dispatch(resetForNewInterview());
    dispatch(setActiveTab('interviewee'));
  };

  const handleViewDetails = (interview) => {
    setSelectedCandidate(interview);
    setIsDetailModalVisible(true);
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'success';
    if (score >= 60) return 'warning';
    return 'error';
  };

  const getRecommendationColor = (recommendation) => {
    switch (recommendation) {
      case 'HIRE': return 'success';
      case 'MAYBE': return 'warning';
      case 'REJECT': return 'error';
      default: return 'default';
    }
  };

  const formatDuration = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const columns = [
    {
      title: 'Candidate',
      key: 'candidate',
      render: (_, interview) => (
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <UserOutlined className="text-blue-500" />
            <Text strong>{interview.candidateInfo?.name || 'Unknown'}</Text>
          </div>
          <Text className="text-sm text-gray-500">{interview.candidateInfo?.email}</Text>
        </div>
      ),
    },
    {
      title: 'Score',
      key: 'score',
      sorter: true,
      render: (_, interview) => {
        const score = interview.finalSummary?.overallScore || interview.finalSummary?.summary?.overallScore || 0;
        return (
          <div className="text-center">
            <Progress
              type="circle"
              percent={score}
              size={50}
              strokeColor={getScoreColor(score) === 'success' ? '#52c41a' : getScoreColor(score) === 'warning' ? '#faad14' : '#ff4d4f'}
              format={(percent) => (
                <span className="text-xs font-bold">{percent}</span>
              )}
            />
          </div>
        );
      },
    },
    {
      title: 'Recommendation',
      key: 'recommendation',
      render: (_, interview) => {
        const recommendation = interview.finalSummary?.recommendation || interview.finalSummary?.summary?.recommendation || 'PENDING';
        const isPartial = interview.isPartial;
        return (
          <div>
            <Tag color={getRecommendationColor(recommendation)}>
              {recommendation}
            </Tag>
            {isPartial && (
              <Tag color="orange" className="ml-1">
                PARTIAL
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      title: 'Duration',
      key: 'duration',
      render: (_, interview) => (
        <div className="flex items-center space-x-1">
          <ClockCircleOutlined className="text-gray-400" />
          <Text>{formatDuration(interview.duration || 0)}</Text>
        </div>
      ),
    },
    {
      title: 'Completed',
      key: 'completedAt',
      render: (_, interview) => (
        <div className="flex items-center space-x-1">
          <CalendarOutlined className="text-gray-400" />
          <Text className="text-sm">{formatDate(interview.completedAt)}</Text>
        </div>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, interview) => (
        <Button
          type="primary"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => handleViewDetails(interview)}
        >
          View Details
        </Button>
      ),
    },
  ];

  return (
    <div className="w-full flex justify-center">
      <div className="w-full max-w-6xl mx-auto p-6">
      {/* Header */}
      <Card className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <Title level={3} className="mb-2">
              🏢 Interviewer Dashboard
            </Title>
            <Text className="text-gray-600">
              Manage and review completed interviews
            </Text>
          </div>
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined />}
            onClick={handleStartNewInterview}
          >
            New Interview
          </Button>
        </div>
      </Card>

      {/* Filters and Search */}
      <Card className="mb-6">
        <Space size="middle" className="w-full" wrap>
          <Search
            placeholder="Search by name, email, or session ID"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 300 }}
            prefix={<SearchOutlined />}
          />
          
          <Select
            value={sortBy}
            onChange={setSortBy}
            style={{ width: 160 }}
          >
            <Option value="date">Sort by Date</Option>
            <Option value="score">Sort by Score</Option>
            <Option value="name">Sort by Name</Option>
          </Select>
          
          <Text className="text-gray-500">
            {filteredInterviews.length} candidate{filteredInterviews.length !== 1 ? 's' : ''}
          </Text>
        </Space>
      </Card>

      {/* Interview List */}
      <Card>
        {filteredInterviews.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              completedInterviews.length === 0 
                ? "No interviews completed yet"
                : "No interviews match your search"
            }
          >
            {completedInterviews.length === 0 && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleStartNewInterview}
              >
                Start First Interview
              </Button>
            )}
          </Empty>
        ) : (
          <Table
            columns={columns}
            dataSource={filteredInterviews}
            rowKey="sessionId"
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total, range) =>
                `${range[0]}-${range[1]} of ${total} interviews`,
            }}
          />
        )}
      </Card>

      {/* Detail Modal */}
      <Modal
        title={`Interview Details - ${selectedCandidate?.candidateInfo?.name}`}
        open={isDetailModalVisible}
        onCancel={() => setIsDetailModalVisible(false)}
        width={800}
        footer={[
          <Button key="close" onClick={() => setIsDetailModalVisible(false)}>
            Close
          </Button>
        ]}
      >
        {selectedCandidate && (
          <div className="space-y-6">
            {/* Candidate Info */}
            <div>
              <Title level={5}>Candidate Information</Title>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Text strong>Name:</Text>
                    <div>{selectedCandidate.candidateInfo?.name}</div>
                  </div>
                  <div>
                    <Text strong>Email:</Text>
                    <div>{selectedCandidate.candidateInfo?.email}</div>
                  </div>
                  <div>
                    <Text strong>Phone:</Text>
                    <div>{selectedCandidate.candidateInfo?.phone}</div>
                  </div>
                  <div>
                    <Text strong>Session ID:</Text>
                    <div className="font-mono text-sm">{selectedCandidate.sessionId}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Overall Results */}
            <div>
              <Title level={5}>Overall Results</Title>
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-blue-500">
                      {selectedCandidate.finalSummary?.overallScore || selectedCandidate.finalSummary?.summary?.overallScore || 0}/100
                    </div>
                    <Text className="text-sm text-gray-600">Overall Score</Text>
                  </div>
                  <div>
                    <Tag 
                      color={getRecommendationColor(selectedCandidate.finalSummary?.recommendation || selectedCandidate.finalSummary?.summary?.recommendation)}
                      className="text-lg px-3 py-1"
                    >
                      {selectedCandidate.finalSummary?.recommendation || selectedCandidate.finalSummary?.summary?.recommendation}
                    </Tag>
                    <div><Text className="text-sm text-gray-600">Recommendation</Text></div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-500">
                      {formatDuration(selectedCandidate.duration || 0)}
                    </div>
                    <Text className="text-sm text-gray-600">Interview Duration</Text>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Summary */}
            {(selectedCandidate.finalSummary?.summary || selectedCandidate.finalSummary?.summary?.summary) && (
              <div>
                <Title level={5}>AI Summary</Title>
                <Paragraph className="bg-blue-50 p-4 rounded-lg">
                  {typeof selectedCandidate.finalSummary.summary === 'string' 
                    ? selectedCandidate.finalSummary.summary 
                    : selectedCandidate.finalSummary.summary?.summary || selectedCandidate.finalSummary?.summary?.summary || 'No summary available'}
                </Paragraph>
              </div>
            )}

            {/* Questions and Answers */}
            <div>
              <Title level={5}>Questions & Answers</Title>
              <div className="space-y-4 max-h-400 overflow-y-auto">
                {selectedCandidate.questionResults?.map((result, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <Text strong>Question {index + 1}</Text>
                      <Space>
                        <Tag color={
                          result.difficulty === 'Easy' ? 'green' : 
                          result.difficulty === 'Medium' ? 'orange' : 'red'
                        }>
                          {result.difficulty}
                        </Tag>
                        <Tag color="blue">{result.score}/100</Tag>
                      </Space>
                    </div>
                    
                    <Paragraph className="text-gray-700 mb-2">
                      <Text strong>Q:</Text> {result.question}
                    </Paragraph>
                    
                    <Paragraph className="text-gray-600 mb-2">
                      <Text strong>A:</Text> {result.answer}
                    </Paragraph>
                    
                    <Text className="text-sm text-gray-500">
                      <strong>Feedback:</strong> {result.feedback}
                    </Text>
                    
                    <div className="text-xs text-gray-400 mt-2">
                      Time taken: {result.timeTaken}s / {result.timeLimit}s
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
      </div>
    </div>
  );
};

export default InterviewerTab;