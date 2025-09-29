/**
 * Test AI Functions Directly (No Server Required)
 * 
 * This script tests the core AI functionality without needing the Next.js server.
 * Perfect for testing Gemini integration and API limits.
 */

// Import our AI functions (CommonJS version for testing)
const { createPrompt, callGeminiAPI } = require('./src/lib/gemini-test.js');

// Interview config constants
const INTERVIEW_CONFIG = {
  TOTAL_QUESTIONS: 6,
  QUESTIONS_PER_DIFFICULTY: 2,
  TIME_LIMITS: {
    Easy: 20,
    Medium: 60,
    Hard: 120
  },
  DIFFICULTIES: ['Easy', 'Easy', 'Medium', 'Medium', 'Hard', 'Hard'],
  ROLE: 'Full Stack Developer (React/Node.js)'
};

const SAMPLE_RESUME_TEXT = `
John Doe
Senior Full Stack Developer
Email: john.doe@example.com
Phone: +1-555-123-4567

EXPERIENCE:
- 5 years of experience in React.js and Node.js development
- Built scalable web applications serving 100k+ users
- Led development teams and managed project timelines
- Experience with AWS, Docker, and microservices architecture

SKILLS:
JavaScript, TypeScript, React.js, Node.js, Express.js, MongoDB, PostgreSQL, 
AWS, Docker, Git, Redux, Next.js, GraphQL

EDUCATION:
Bachelor's in Computer Science, XYZ University (2018)
Master's in Software Engineering, ABC University (2020)
`;

class AIFunctionTester {
  async testResumeExtraction() {
    console.log('\n🧪 Testing Resume Information Extraction...');
    
    try {
      const prompt = createPrompt('parseResume', { resumeText: SAMPLE_RESUME_TEXT });
      console.log('📄 Resume text prepared');
      console.log('🤖 Calling Gemini API...');
      
      const result = await callGeminiAPI(prompt);
      
      if (result.error) {
        throw new Error(`AI Error: ${result.rawResponse}`);
      }
      
      console.log('✅ Resume extraction successful!');
      console.log('📊 Extracted Information:');
      console.log(`   👤 Name: ${result.name || 'Not found'}`);
      console.log(`   📧 Email: ${result.email || 'Not found'}`);
      console.log(`   📱 Phone: ${result.phone || 'Not found'}`);
      
      return result;
    } catch (error) {
      console.error('❌ Resume extraction failed:', error.message);
      return null;
    }
  }

  async testQuestionGeneration() {
    console.log('\n🧪 Testing Question Generation...');
    
    try {
      const difficulties = ['Easy', 'Medium', 'Hard'];
      const questions = [];
      
      for (let i = 0; i < difficulties.length; i++) {
        const difficulty = difficulties[i];
        const timeLimit = INTERVIEW_CONFIG.TIME_LIMITS[difficulty];
        
        console.log(`\n🎯 Generating ${difficulty} question...`);
        
        const prompt = createPrompt('generateQuestion', {
          difficulty,
          questionNumber: i + 1,
          timeLimit,
          previousQuestions: questions
        });
        
        const result = await callGeminiAPI(prompt);
        
        if (result.error) {
          throw new Error(`Question generation failed: ${result.rawResponse}`);
        }
        
        questions.push(result.question);
        
        console.log(`✅ ${difficulty} question generated:`);
        console.log(`   ❓ ${result.question}`);
        console.log(`   ⏱️  Time limit: ${result.timeLimit}s`);
        console.log(`   💡 Expected: ${result.expectedAnswer?.substring(0, 100)}...`);
      }
      
      return questions;
    } catch (error) {
      console.error('❌ Question generation failed:', error.message);
      return null;
    }
  }

  async testAnswerEvaluation() {
    console.log('\n🧪 Testing Answer Evaluation...');
    
    try {
      const testCases = [
        {
          question: "What is React and how does it work?",
          difficulty: "Easy",
          timeLimit: 20,
          timeTaken: 15,
          answer: "React is a JavaScript library for building user interfaces. It uses a virtual DOM for efficient rendering and follows a component-based architecture."
        },
        {
          question: "How would you optimize the performance of a React application?",
          difficulty: "Medium", 
          timeLimit: 60,
          timeTaken: 45,
          answer: "I would use React.memo for component memoization, implement lazy loading with React.lazy, optimize re-renders with useCallback and useMemo hooks, and use code splitting."
        },
        {
          question: "Design a scalable microservices architecture for an e-commerce platform.",
          difficulty: "Hard",
          timeLimit: 120,
          timeTaken: 100,
          answer: "I would create separate services for user management, product catalog, inventory, orders, payments, and notifications. Use API gateway for routing, implement event sourcing for data consistency, and use containerization with Kubernetes for deployment."
        }
      ];
      
      const evaluations = [];
      
      for (let i = 0; i < testCases.length; i++) {
        const testCase = testCases[i];
        console.log(`\n📝 Evaluating ${testCase.difficulty} answer...`);
        
        const prompt = createPrompt('evaluateAnswer', testCase);
        const result = await callGeminiAPI(prompt);
        
        if (result.error) {
          throw new Error(`Answer evaluation failed: ${result.rawResponse}`);
        }
        
        evaluations.push({...testCase, ...result});
        
        console.log(`✅ Answer evaluation completed:`);
        console.log(`   📊 Score: ${result.score}/100`);
        console.log(`   💬 Feedback: ${result.feedback}`);
        console.log(`   💪 Strengths: ${result.strengths?.join(', ') || 'None listed'}`);
        console.log(`   📈 Areas to improve: ${result.improvements?.join(', ') || 'None listed'}`);
      }
      
      return evaluations;
    } catch (error) {
      console.error('❌ Answer evaluation failed:', error.message);
      return null;
    }
  }

  async testFinalSummary(candidateInfo, evaluations) {
    console.log('\n🧪 Testing Final Summary Generation...');
    
    try {
      const questionResults = evaluations.map((evaluation, index) => ({
        question: evaluation.question,
        answer: evaluation.answer,
        difficulty: evaluation.difficulty,
        score: evaluation.score,
        feedback: evaluation.feedback,
        timeTaken: evaluation.timeTaken,
        timeLimit: evaluation.timeLimit
      }));
      
      console.log('📊 Generating comprehensive interview summary...');
      
      const prompt = createPrompt('generateFinalSummary', {
        name: candidateInfo?.name || 'Test Candidate',
        email: candidateInfo?.email || 'test@example.com',
        phone: candidateInfo?.phone || '+1-555-000-0000',
        questionResults
      });
      
      const result = await callGeminiAPI(prompt);
      
      if (result.error) {
        throw new Error(`Summary generation failed: ${result.rawResponse}`);
      }
      
      console.log('✅ Final summary generated successfully!');
      console.log(`🎯 Overall Score: ${result.overallScore}/100`);
      console.log(`📋 Summary: ${result.summary}`);
      console.log(`💼 Recommendation: ${result.recommendation}`);
      console.log(`💪 Key Strengths:`);
      result.strengths?.forEach(strength => console.log(`   • ${strength}`));
      console.log(`📈 Areas for Growth:`);
      result.weaknesses?.forEach(weakness => console.log(`   • ${weakness}`));
      
      return result;
    } catch (error) {
      console.error('❌ Final summary generation failed:', error.message);
      return null;
    }
  }

  async runAllTests() {
    console.log('🚀 Starting AI Functions Test Suite');
    console.log('=' .repeat(60));
    console.log('ℹ️  This test will make API calls to Gemini 2.0 Flash');
    console.log('💡 Make sure your .env.local file has GEMINI_API_KEY set');
    console.log('=' .repeat(60));

    try {
      // Test 1: Resume Extraction
      const candidateInfo = await this.testResumeExtraction();
      if (!candidateInfo) throw new Error('Resume extraction test failed');
      
      // Test 2: Question Generation 
      const questions = await this.testQuestionGeneration();
      if (!questions) throw new Error('Question generation test failed');
      
      // Test 3: Answer Evaluation
      const evaluations = await this.testAnswerEvaluation();
      if (!evaluations) throw new Error('Answer evaluation test failed');
      
      // Test 4: Final Summary
      const summary = await this.testFinalSummary(candidateInfo, evaluations);
      if (!summary) throw new Error('Final summary test failed');
      
      console.log('\n🎉 ALL AI FUNCTION TESTS PASSED!');
      console.log('✅ Gemini integration is working correctly');
      console.log('✅ All AI operations completed successfully');
      console.log('🎯 Backend is ready for frontend integration');
      console.log('=' .repeat(60));
      
      return true;
    } catch (error) {
      console.error('\n💥 AI FUNCTION TESTS FAILED');
      console.error(`❌ Error: ${error.message}`);
      console.log('\n🔧 Troubleshooting:');
      console.log('   1. Check if GEMINI_API_KEY is set in .env.local');
      console.log('   2. Verify your API key is valid');
      console.log('   3. Check your internet connection');
      console.log('   4. Ensure you have API quota available');
      return false;
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const tester = new AIFunctionTester();
  tester.runAllTests().then(success => {
    if (success) {
      console.log('\n🏁 Test suite completed successfully!');
      process.exit(0);
    } else {
      process.exit(1);
    }
  });
}

module.exports = AIFunctionTester;