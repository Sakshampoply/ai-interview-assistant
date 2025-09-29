'use client';

import { useState, useEffect } from 'react';
import { Alert, Progress } from 'antd';
import { ClockCircleOutlined } from '@ant-design/icons';

const RateLimitNotification = ({ show, retryAfter, onComplete }) => {
  const [timeLeft, setTimeLeft] = useState(retryAfter || 0);

  useEffect(() => {
    if (!show || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          onComplete && onComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [show, timeLeft, onComplete]);

  if (!show || timeLeft <= 0) return null;

  const progressPercent = Math.max(0, ((retryAfter - timeLeft) / retryAfter) * 100);

  return (
    <Alert
      message="API Rate Limit Reached"
      description={
        <div>
          <p className="mb-2">
            We've reached the API request limit. Please wait while we automatically retry.
          </p>
          <div className="flex items-center space-x-2">
            <ClockCircleOutlined />
            <span>Retrying in {timeLeft} seconds</span>
          </div>
          <Progress
            percent={progressPercent}
            showInfo={false}
            className="mt-2"
          />
        </div>
      }
      type="warning"
      showIcon
      className="mb-4"
    />
  );
};

export default RateLimitNotification;