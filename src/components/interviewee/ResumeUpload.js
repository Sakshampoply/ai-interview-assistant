'use client';

import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Card, Upload, Button, Typography, Alert, Spin } from 'antd';
import { InboxOutlined, FileTextOutlined } from '@ant-design/icons';
import { setCandidateInfo, setLoading, setError } from '@/store/interviewSlice';
import { apiService } from '@/services/apiService';

const { Title, Text } = Typography;
const { Dragger } = Upload;

const ResumeUpload = ({ onSuccess }) => {
  const dispatch = useDispatch();
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);

  const handleFileUpload = async (file) => {
    // Validate file type
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
      dispatch(setError('Please upload only PDF or DOCX files'));
      return false;
    }

    // Validate file size (5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      dispatch(setError('File size should be less than 5MB'));
      return false;
    }

    setUploading(true);
    setUploadedFile(file);

    try {
      const result = await apiService.uploadResume(file);
      
      // Store parsed candidate info
      dispatch(setCandidateInfo({
        ...result.candidateInfo,
        resumeText: result.resumeText,
        sessionId: result.sessionId
      }));

      onSuccess && onSuccess(result);
      
    } catch (error) {
      console.error('Resume upload error:', error);
      dispatch(setError(error.response?.data?.error || 'Failed to upload resume. Please try again.'));
      setUploadedFile(null);
    } finally {
      setUploading(false);
    }

    return false; // Prevent default upload behavior
  };

  const uploadProps = {
    name: 'resume',
    multiple: false,
    beforeUpload: handleFileUpload,
    showUploadList: false,
    accept: '.pdf,.docx',
  };

  return (
    <div className="w-full flex justify-center items-center min-h-[500px]">
      <Card className="text-center w-full max-w-xl mx-auto p-8 shadow-lg">
        <div className="w-full max-w-xl mx-auto px-4">
          <FileTextOutlined className="text-6xl text-blue-500 mb-6" />
          
          <Title level={3} className="mb-6">
            Upload Your Resume
          </Title>
          
          <Text className="text-gray-600 block mb-8 text-lg">
            Upload your resume in PDF or DOCX format. Our AI will extract your information 
            and generate personalized interview questions.
          </Text>

          {!uploading && !uploadedFile && (
            <div className="flex justify-center mb-6">
              <Dragger {...uploadProps} className="w-full max-w-lg">
                <p className="ant-upload-drag-icon">
                  <InboxOutlined />
                </p>
                <p className="ant-upload-text">
                  Click or drag your resume here to upload
                </p>
                <p className="ant-upload-hint">
                  Supports PDF and DOCX files up to 5MB
                </p>
              </Dragger>
            </div>
          )}

          {uploading && (
            <div className="py-12">
              <Spin size="large" />
              <div className="mt-6">
                <Text className="text-lg">Analyzing your resume with AI...</Text>
              </div>
            </div>
          )}

          {uploadedFile && !uploading && (
            <Alert
              message="Resume uploaded successfully!"
              description={`File: ${uploadedFile.name} - Information extracted and ready for verification.`}
              type="success"
              showIcon
              className="mb-6 text-center"
            />
          )}

          <div className="text-sm text-gray-500 text-center mt-8">
            <p className="mb-4">💡 <strong>Tips for best results:</strong></p>
            <div className="inline-block text-left bg-gray-50 p-4 rounded-lg">
              <ul className="space-y-2">
                <li>• Ensure your name, email, and phone are clearly visible</li>
                <li>• Use a well-formatted resume</li>
                <li>• Include relevant technical skills and experience</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ResumeUpload;
