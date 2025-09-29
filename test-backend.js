/**
 * Test script for AI-powered Interview Assistant Backend APIs
 * 
 * This script tests all the backend APIs without requiring a frontend.
 * It simulates a complete interview flow.
 */

const API_BASE_URL = 'http://localhost:3000/api';

// Test data
const SAMPLE_RESUME_TEXT = `
John Doe
Senior Full Stack Developer
Email: john.doe@example.com
Phone: +1-555-123-4567

EXPERIENCE:
- 5 years of experience in React.js and Node.js
- Built scalable web applications using React, Redux, and Express.js
- Experience with MongoDB, PostgreSQL, and AWS
- Led a team of 3 developers on multiple projects

SKILLS:
JavaScript, React.js, Node.js, Express.js, MongoDB, PostgreSQL, AWS, Docker, Git

EDUCATION:
Bachelor's in Computer Science, XYZ University (2018)
`;

const SAMPLE_ANSWERS = [
  "React is a JavaScript library for building user interfaces. It uses a component-based architecture and virtual DOM for efficient rendering.",
  "I would use useState for local component state and useContext or Redux for global state management depending on the complexity.",
  "REST APIs use HTTP methods and are stateless, while GraphQL allows clients to request specific data and has a single endpoint.",
  "I would implement authentication using JWT tokens, store them securely, and use middleware to protect routes on both frontend and backend.",
  "For scaling, I'd use horizontal scaling, implement caching with Redis, use CDN for static assets, database indexing, and load balancing.",
  "I would design microservices architecture with API gateway, implement event-driven communication, use containers, and proper monitoring."
];

class APITester {
  constructor() {
    this.sessionId = null;
    this.candidateInfo = null;
    this.questionResults = [];
  }

  async testAPI(endpoint, method = 'GET', data = null) {
    try {
      const config = {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
      };

      if (data && method !== 'GET') {
        config.body = JSON.stringify(data);
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(`API Error: ${result.error || 'Unknown error'}`);
      }

      return result;
    } catch (error) {
      console.error(`❌ API Test Failed for ${endpoint}:`, error.message);
      throw error;
    }
  }

  async testResumeUpload() {
    console.log('\n🧪 Testing Resume Upload API...');
    
    try {
      // Simulate file upload by creating a FormData-like structure
      // In a real test, you'd use an actual file
      const mockResumeData = {
        resumeText: SAMPLE_RESUME_TEXT
      };

      // For testing purposes, we'll directly call the parsing logic
      const { createPrompt, callGeminiAPI } = require('./src/lib/gemini.js');
      
      console.log('📄 Sample resume text prepared');
      console.log('🤖 Extracting candidate information with Gemini...');
      
      const extractionPrompt = createPrompt('parseResume', { resumeText: SAMPLE_RESUME_TEXT });
      const extractedInfo = await callGeminiAPI(extractionPrompt);

      if (extractedInfo.error) {
        throw new Error(`Extraction failed: ${extractedInfo.rawResponse}`);
      }

      this.candidateInfo = extractedInfo;
      this.sessionId = Date.now().toString(36) + Math.random().toString(36).substr(2);

      console.log('✅ Resume parsing successful!');
      console.log('👤 Candidate Info:', this.candidateInfo);
      console.log('🆔 Session ID:', this.sessionId);

      return true;
    } catch (error) {
      console.error('❌ Resume upload test failed:', error.message);
      return false;
    }
  }

  async testQuestionGeneration(questionNumber) {
    console.log(`\n🧪 Testing Question Generation API (Question ${questionNumber})...`);
    
    try {
      const previousQuestions = this.questionResults.map(r => r.question);
      
      const result = await this.testAPI('/generate-question', 'POST', {
        sessionId: this.sessionId,
        questionNumber,
        previousQuestions
      });

      console.log('✅ Question generation successful!');
      console.log(`❓ Question: ${result.question}`);
      console.log(`⚡ Difficulty: ${result.difficulty}`);
      console.log(`⏱️  Time Limit: ${result.timeLimit} seconds`);

      return result;
    } catch (error) {
      console.error(`❌ Question generation test failed:`, error.message);
      return null;
    }
  }

  async testAnswerEvaluation(questionData, answerText, timeTaken) {
    console.log(`\n🧪 Testing Answer Evaluation API...`);
    
    try {
      const result = await this.testAPI('/evaluate-answer', 'POST', {
        sessionId: this.sessionId,
        questionId: questionData.questionId,
        question: questionData.question,
        answer: answerText,
        difficulty: questionData.difficulty,
        timeTaken,
        timeLimit: questionData.timeLimit
      });

      console.log('✅ Answer evaluation successful!');
      console.log(`📊 Score: ${result.adjustedScore}/100 (Original: ${result.originalScore})`);
      console.log(`💬 Feedback: ${result.feedback}`);
      console.log(`💪 Strengths:`, result.strengths);
      console.log(`📈 Improvements:`, result.improvements);

      // Store for final summary
      this.questionResults.push({
        ...questionData,
        answer: answerText,
        ...result
      });

      return result;
    } catch (error) {
      console.error(`❌ Answer evaluation test failed:`, error.message);
      return null;
    }
  }

  async testFinalSummary() {
    console.log('\n🧪 Testing Final Summary Generation API...');
    
    try {
      const result = await this.testAPI('/generate-summary', 'POST', {
        sessionId: this.sessionId,
        candidateInfo: this.candidateInfo,
        questionResults: this.questionResults
      });

      console.log('✅ Final summary generation successful!');
      console.log(`🎯 Overall Score: ${result.summary.overallScore}/100`);
      console.log(`📝 Summary: ${result.summary.summary}`);
      console.log(`💼 Recommendation: ${result.summary.recommendation}`);
      console.log(`⏱️  Total Duration: ${result.interviewDuration} seconds`);

      return result;
    } catch (error) {
      console.error(`❌ Final summary test failed:`, error.message);
      return null;
    }
  }

  async runCompleteTest() {
    console.log('🚀 Starting Complete Backend API Test Suite');
    console.log('=' .repeat(50));

    try {
      // Test 1: Resume Upload and Parsing
      const resumeSuccess = await this.testResumeUpload();
      if (!resumeSuccess) {
        throw new Error('Resume upload test failed');
      }

      // Test 2-7: Generate and Evaluate 6 Questions
      for (let i = 1; i <= 6; i++) {
        const questionData = await this.testQuestionGeneration(i);
        if (!questionData) {
          throw new Error(`Question ${i} generation failed`);
        }

        // Simulate answering with sample answers
        const answerText = SAMPLE_ANSWERS[i - 1];
        const timeTaken = Math.floor(Math.random() * questionData.timeLimit * 0.8) + 10;
        
        const evaluationResult = await this.testAnswerEvaluation(questionData, answerText, timeTaken);
        if (!evaluationResult) {
          throw new Error(`Answer ${i} evaluation failed`);
        }
      }

      // Test 8: Final Summary Generation
      const summaryResult = await this.testFinalSummary();
      if (!summaryResult) {
        throw new Error('Final summary generation failed');
      }

      console.log('\n🎉 ALL TESTS PASSED!');
      console.log('✅ Backend APIs are working correctly');
      console.log('=' .repeat(50));

    } catch (error) {
      console.error('\n💥 TEST SUITE FAILED');
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  }
}

// Export for use in other files or run directly
if (require.main === module) {
  const tester = new APITester();
  tester.runCompleteTest().then(() => {
    console.log('\n🏁 Test suite completed successfully!');
    process.exit(0);
  }).catch(error => {
    console.error('\n💥 Test suite failed:', error);
    process.exit(1);
  });
}

module.exports = APITester;