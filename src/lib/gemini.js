import { GoogleGenerativeAI } from '@google/generative-ai';
import rateLimiter from './rateLimiter.js';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const model = genAI.getGenerativeModel({ 
  model: "gemini-2.5-flash-lite-preview-09-2025",
  generationConfig: {
    temperature: 0.7,
    topP: 0.8,
    maxOutputTokens: 2048,
  },
});

export const createPrompt = (type, data) => {
  const prompts = {
    parseResume: () => `
      Parse the following resume text and extract ONLY the following information in JSON format:
      - name (string): Full name of the candidate
      - email (string): Email address 
      - phone (string): Phone number

      If any field is missing or cannot be found, set it as null.
      
      Resume text:
      ${data.resumeText}
      
      Respond with ONLY valid JSON in this format:
      {
        "name": "extracted name or null",
        "email": "extracted email or null", 
        "phone": "extracted phone or null"
      }
    `,
    
    generateQuestion: () => `
      Generate a single ${data.difficulty} level interview question for a Full Stack Developer (React/Node.js) position.
      
      Context:
      - Question number: ${data.questionNumber} of 6
      - Difficulty: ${data.difficulty}
      - Previous questions asked: ${JSON.stringify(data.previousQuestions || [])}
      
      Requirements:
      - Make sure this question is different from previous questions
      - Focus on practical ${data.difficulty === 'Easy' ? 'basic concepts' : data.difficulty === 'Medium' ? 'intermediate problem-solving' : 'advanced system design or complex scenarios'}
      - Question should be answerable in ${data.timeLimit} seconds
      
      Respond with ONLY valid JSON in this format:
      {
        "question": "Your interview question here",
        "difficulty": "${data.difficulty}",
        "timeLimit": ${data.timeLimit},
        "expectedAnswer": "Brief description of what a good answer should include"
      }
    `,
    
    evaluateAnswer: () => `
      Evaluate this interview answer for a Full Stack Developer position.
      
      Question: ${data.question}
      Difficulty: ${data.difficulty}
      Candidate's Answer: ${data.answer}
      Time Taken: ${data.timeTaken} seconds (out of ${data.timeLimit} allowed)
      
      Evaluate based on:
      1. Technical accuracy (40%)
      2. Completeness of answer (30%) 
      3. Communication clarity (20%)
      4. Time management (10%)
      
      Respond with ONLY valid JSON in this format:
      {
        "score": number between 0-100,
        "feedback": "Brief constructive feedback on the answer",
        "strengths": ["strength1", "strength2"],
        "improvements": ["improvement1", "improvement2"]
      }
    `,
    
    generateFinalSummary: () => `
      Generate a final interview summary for this candidate.
      
      Candidate Info:
      - Name: ${data.name}
      - Email: ${data.email}
      - Phone: ${data.phone}
      
      Interview Results:
      ${JSON.stringify(data.questionResults, null, 2)}
      
      Calculate overall performance and provide summary.
      
      Respond with ONLY valid JSON in this format:
      {
        "overallScore": number between 0-100,
        "summary": "2-3 sentence summary of candidate performance",
        "strengths": ["key strength 1", "key strength 2"],
        "weaknesses": ["area for improvement 1", "area for improvement 2"],
        "recommendation": "HIRE" or "REJECT" or "MAYBE"
      }
    `,

    // Bulk operations for optimized API usage
    bulkQuestions: () => `
      Generate ${data.totalQuestions} interview questions for a Full Stack Developer (React/Node.js) position.
      
      Candidate Info:
      - Name: ${data.candidateInfo.name || data.candidateInfo.candidateName || 'Candidate'}
      - Resume: ${data.candidateInfo.resumeText ? data.candidateInfo.resumeText.substring(0, 1000) + '...' : 'Resume content not provided'}
      
      Question Requirements:
      - Difficulties: ${JSON.stringify(data.difficulties)}
      - Time limits per difficulty: ${JSON.stringify(data.timeLimits)}
      - Cover different aspects: technical skills, problem-solving, system design, behavioral
      - Ensure variety and progressive difficulty
      - Each question should be clear and specific
      
      Respond with ONLY valid JSON array of ${data.totalQuestions} questions in this format:
      [
        {
          "question": "Your interview question here",
          "difficulty": "Easy|Medium|Hard",
          "category": "Technical|Behavioral|System Design",
          "expectedAnswer": "Brief description of what a good answer should include",
          "keywords": ["keyword1", "keyword2", "keyword3"]
        }
      ]
    `,

    bulkEvaluation: () => `
      Evaluate ${data.totalQuestions} interview answers for a Full Stack Developer position.
      
      Candidate Info:
      - Name: ${data.candidateInfo.name}
      - Email: ${data.candidateInfo.email}
      
      Questions and Answers to Evaluate:
      ${JSON.stringify(data.evaluationData, null, 2)}
      
      For each answer, evaluate based on:
      1. Technical accuracy (40%)
      2. Completeness of answer (30%) 
      3. Communication clarity (20%)
      4. Time management (10%)
      
      Respond with ONLY valid JSON array of ${data.totalQuestions} evaluations in this format:
      [
        {
          "questionNumber": 1,
          "score": number between 0-100,
          "feedback": "Brief constructive feedback on the answer",
          "strengths": ["strength1", "strength2"],
          "weaknesses": ["weakness1", "weakness2"],
          "recommendation": "PASS" or "FAIL" or "REVIEW"
        }
      ]
    `
  };
  
  if (prompts[type]) {
    return prompts[type]();
  }
  
  throw new Error(`Unknown prompt type: ${type}`);
};

// Rate limiting helper
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const callGeminiAPI = async (prompt, retries = 3) => {
  // Mock mode for when API is unavailable - Remove this section when API is working
  const ENABLE_MOCK_MODE = false; // Set to false when API is working
  
  if (ENABLE_MOCK_MODE) {
    console.log('Using mock mode - API simulation');
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay
    
    // Determine what type of response based on prompt content
    if (prompt.includes('Parse the following resume')) {
      return {
        name: "John Doe",
        email: "john.doe@example.com",
        phone: "+1-555-0123"
      };
    }
    
    if (prompt.includes('Generate a single')) {
      return {
        question: "What is the difference between React functional components and class components?",
        difficulty: "Easy",
        timeLimit: 60,
        expectedAnswer: "Should explain hooks, lifecycle methods, and modern React patterns"
      };
    }
    
    if (prompt.includes('Evaluate this interview answer')) {
      return {
        score: 75,
        feedback: "Good understanding of the concepts with room for improvement in specific examples.",
        strengths: ["Clear explanation", "Good structure"],
        improvements: ["Add more examples", "Explain edge cases"]
      };
    }
    
    if (prompt.includes('Generate 6 interview questions') || prompt.includes('Generate ') && prompt.includes('interview questions')) {
      return [
        {
          question: "What is the difference between React functional components and class components?",
          difficulty: "Easy",
          category: "Technical",
          expectedAnswer: "Should explain hooks, lifecycle methods, and modern React patterns",
          keywords: ["React", "components", "hooks"]
        },
        {
          question: "How would you optimize a React application's performance?",
          difficulty: "Medium",
          category: "Technical",
          expectedAnswer: "Should mention React.memo, useMemo, useCallback, code splitting",
          keywords: ["performance", "optimization", "React"]
        },
        {
          question: "Design a RESTful API for a blog application with authentication.",
          difficulty: "Hard",
          category: "System Design",
          expectedAnswer: "Should cover HTTP methods, authentication, data models, endpoints",
          keywords: ["REST API", "authentication", "design"]
        },
        {
          question: "Explain how you would handle state management in a large React application.",
          difficulty: "Medium",
          category: "Technical",
          expectedAnswer: "Should discuss Redux, Context API, or other state management solutions",
          keywords: ["state management", "Redux", "React"]
        },
        {
          question: "Describe your approach to debugging a complex JavaScript issue.",
          difficulty: "Easy",
          category: "Behavioral",
          expectedAnswer: "Should mention debugging tools, systematic approach, testing",
          keywords: ["debugging", "problem-solving", "JavaScript"]
        },
        {
          question: "How would you design a scalable microservices architecture?",
          difficulty: "Hard",
          category: "System Design",
          expectedAnswer: "Should cover service communication, data consistency, deployment strategies",
          keywords: ["microservices", "architecture", "scalability"]
        }
      ];
    }
    
    if (prompt.includes('Evaluate') && prompt.includes('interview answers') || prompt.includes('bulkEvaluation')) {
      return [
        {
          questionId: 1,
          score: 85,
          feedback: "Excellent understanding of React components and hooks.",
          strengths: ["Clear explanation", "Good examples"],
          improvements: ["Could mention more advanced patterns"]
        },
        {
          questionId: 2,
          score: 72,
          feedback: "Good knowledge of performance optimization techniques.",
          strengths: ["Mentioned key optimization methods"],
          improvements: ["Could explain implementation details better"]
        },
        {
          questionId: 3,
          score: 68,
          feedback: "Decent system design approach but lacks some details.",
          strengths: ["Good high-level thinking"],
          improvements: ["Need more specific technical details", "Database considerations"]
        },
        {
          questionId: 4,
          score: 80,
          feedback: "Strong understanding of state management concepts.",
          strengths: ["Compared multiple solutions well"],
          improvements: ["Could discuss trade-offs better"]
        },
        {
          questionId: 5,
          score: 90,
          feedback: "Excellent debugging methodology and tools knowledge.",
          strengths: ["Systematic approach", "Good tool knowledge"],
          improvements: ["Minor - could mention more edge cases"]
        },
        {
          questionId: 6,
          score: 65,
          feedback: "Basic understanding of microservices but needs more depth.",
          strengths: ["Understood core concepts"],
          improvements: ["Need more implementation experience", "Scalability considerations"]
        }
      ];
    }

    if (prompt.includes('Generate a final interview summary')) {
      return {
        overallScore: 78,
        summary: "Strong technical foundation with good problem-solving skills. Shows understanding of modern web development practices.",
        strengths: ["React expertise", "Problem-solving approach", "Communication skills"],
        weaknesses: ["System design experience", "Database optimization knowledge"],
        recommendation: "HIRE"
      };
    }
    
    // Default mock response
    return { message: "Mock response - API unavailable" };
  }
  
  // Check rate limit before making request
  const rateLimitCheck = rateLimiter.canMakeRequest();
  if (!rateLimitCheck.allowed) {
    throw new Error(`Rate limit exceeded. Please wait ${rateLimitCheck.retryAfter} seconds before trying again.`);
  }

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      const response = await result.response;
      let text = response.text();
      
      // Clean up markdown formatting if present
      text = text.trim();
      if (text.startsWith('```json')) {
        text = text.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (text.startsWith('```')) {
        text = text.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }
      
      // Try to parse JSON response
      try {
        return JSON.parse(text.trim());
      } catch (parseError) {
        // If JSON parsing fails, return raw text
        console.error('Failed to parse JSON response:', parseError);
        console.error('Raw response:', text);
        return { error: 'Invalid JSON response', rawResponse: text };
      }
    } catch (error) {
      console.error(`Gemini API error (attempt ${attempt + 1}):`, error);
      
      // Check if it's a rate limit error
      if (error.status === 429) {
        if (attempt < retries - 1) {
          // Extract retry delay from error message or use exponential backoff
          const retryDelay = attempt === 0 ? 20000 : (attempt + 1) * 15000; // 20s, 30s, 45s
          console.log(`Rate limit hit. Waiting ${retryDelay/1000}s before retry...`);
          await delay(retryDelay);
          continue;
        } else {
          throw new Error('API rate limit exceeded. Please wait a minute and try again.');
        }
      }
      
      // For other errors, throw immediately
      throw new Error(`AI service error: ${error.message}`);
    }
  }
};