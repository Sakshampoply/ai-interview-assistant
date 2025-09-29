/**
 * CommonJS version of Gemini functions for testing
 * This allows us to test the AI functions without ES module issues
 */

require('dotenv').config({ path: '.env.local' });
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({ 
  model: "gemini-2.0-flash-lite-001",
  generationConfig: {
    temperature: 0.7,
    topP: 0.8,
    maxOutputTokens: 2048,
  },
});

const createPrompt = (type, data) => {
  const prompts = {
    parseResume: `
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
    
    generateQuestion: `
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
    
    evaluateAnswer: `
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
    
    generateFinalSummary: `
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
    `
  };

  return prompts[type];
};

const callGeminiAPI = async (prompt) => {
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
    console.error('Gemini API error:', error);
    throw new Error(`AI service error: ${error.message}`);
  }
};

module.exports = {
  createPrompt,
  callGeminiAPI,
  model
};