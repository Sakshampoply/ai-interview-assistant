'use client';

import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Form, Input, Button, Typography, Alert, Space } from 'antd';
import { UserOutlined, MailOutlined, PhoneOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { updateCandidateInfo } from '@/store/interviewSlice';

const { Title, Text } = Typography;

const CandidateInfoForm = ({ onComplete }) => {
  const dispatch = useDispatch();
  const { candidateInfo } = useSelector((state) => state.interview);
  const [form] = Form.useForm();
  const [missingFields, setMissingFields] = useState([]);

  useEffect(() => {
    // Identify missing required fields
    const missing = [];
    if (!candidateInfo?.name) missing.push('name');
    if (!candidateInfo?.email) missing.push('email');
    if (!candidateInfo?.phone) missing.push('phone');
    
    setMissingFields(missing);

    // Set form values with extracted data
    form.setFieldsValue({
      name: candidateInfo?.name || '',
      email: candidateInfo?.email || '',
      phone: candidateInfo?.phone || '',
    });
  }, [candidateInfo, form]);

  const handleSubmit = (values) => {
    const completeInfo = {
      ...candidateInfo,
      ...values
    };
    
    dispatch(updateCandidateInfo(completeInfo));
    onComplete && onComplete(completeInfo);
  };

  const isFieldMissing = (field) => missingFields.includes(field);

  return (
    <Card>
      <div className="max-w-md mx-auto">
        <div className="text-center mb-6">
          <CheckCircleOutlined className="text-6xl text-green-500 mb-4" />
          <Title level={3}>Verify Your Information</Title>
          <Text className="text-gray-600">
            We've extracted the following information from your resume. 
            Please verify and complete any missing details.
          </Text>
        </div>

        {missingFields.length > 0 && (
          <Alert
            message="Missing Information"
            description={`Please provide the following required fields: ${missingFields.join(', ')}`}
            type="warning"
            showIcon
            className="mb-4"
          />
        )}

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          className="space-y-4"
        >
          <Form.Item
            name="name"
            label="Full Name"
            rules={[
              { required: true, message: 'Please enter your full name' },
              { min: 2, message: 'Name must be at least 2 characters' }
            ]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="Enter your full name"
              size="large"
              status={isFieldMissing('name') ? 'warning' : ''}
            />
          </Form.Item>

          <Form.Item
            name="email"
            label="Email Address"
            rules={[
              { required: true, message: 'Please enter your email address' },
              { type: 'email', message: 'Please enter a valid email address' }
            ]}
          >
            <Input
              prefix={<MailOutlined />}
              placeholder="Enter your email address"
              size="large"
              status={isFieldMissing('email') ? 'warning' : ''}
            />
          </Form.Item>

          <Form.Item
            name="phone"
            label="Phone Number"
            rules={[
              { required: true, message: 'Please enter your phone number' },
              { min: 10, message: 'Please enter a valid phone number' }
            ]}
          >
            <Input
              prefix={<PhoneOutlined />}
              placeholder="Enter your phone number"
              size="large"
              status={isFieldMissing('phone') ? 'warning' : ''}
            />
          </Form.Item>

          <Form.Item className="mb-0 pt-4">
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              className="bg-blue-500 hover:bg-blue-600"
            >
              Start Interview
            </Button>
          </Form.Item>
        </Form>

        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <Text className="text-sm text-blue-800">
            <strong>What happens next?</strong><br />
            • You'll be asked 6 questions (2 Easy, 2 Medium, 2 Hard)<br />
            • Each question has a time limit<br />
            • AI will evaluate your answers and provide feedback<br />
            • You'll receive a final score and summary
          </Text>
        </div>
      </div>
    </Card>
  );
};

export default CandidateInfoForm;