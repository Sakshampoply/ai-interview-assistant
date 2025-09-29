'use client';

import { useState } from 'react';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { ConfigProvider, Tabs, Spin } from 'antd';
import { store, persistor } from '@/store/store';
import IntervieweeTab from './IntervieweeTab';
import InterviewerTab from './InterviewerTab';
import WelcomeBackModal from './WelcomeBackModal';

const InterviewAssistant = () => {
  const [activeKey, setActiveKey] = useState('interviewee');

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Provider store={store}>
        <PersistGate loading={<div className="flex justify-center items-center min-h-screen"><Spin size="large" /></div>} persistor={persistor}>
          <ConfigProvider
            theme={{
              token: {
                colorPrimary: '#1890ff',
                borderRadius: 6,
              },
            }}
          >
            <div className="w-full flex justify-center min-h-screen">
              <div className="w-full max-w-7xl px-4 py-8">
                {/* Header */}
                <div className="text-center mb-8">
                  <h1 className="text-4xl font-bold text-gray-800 mb-2">
                    AI-Powered Interview Assistant
                  </h1>
                  <p className="text-gray-600">
                    Conduct intelligent interviews with AI-powered question generation and evaluation
                  </p>
                </div>

                {/* Main Tabs */}
                <div className="w-full flex justify-center">
                  <div className="w-full">
                    <Tabs
                      activeKey={activeKey}
                      onChange={setActiveKey}
                      centered
                      size="large"
                      className="bg-white rounded-lg shadow-sm"
                      tabBarStyle={{ 
                        marginBottom: 0,
                        padding: '0 24px',
                        justifyContent: 'center'
                      }}
                      items={[
                        {
                          key: 'interviewee',
                          label: '🎤 Interviewee',
                          children: <IntervieweeTab />
                        },
                        {
                          key: 'interviewer', 
                          label: '📊 Interviewer Dashboard',
                          children: <InterviewerTab />
                        }
                      ]}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Welcome Back Modal */}
            <WelcomeBackModal />
          </ConfigProvider>
        </PersistGate>
      </Provider>
    </div>
  );
};

export default InterviewAssistant;