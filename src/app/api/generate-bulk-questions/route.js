import { NextResponse } from 'next/server';
import { createPrompt, callGeminiAPI } from '@/lib/gemini';

export async function POST(request) {
  try {
    const { candidateInfo, sessionId, totalQuestions = 6 } = await request.json();

    if (!candidateInfo || !sessionId) {
      return NextResponse.json(
        { error: 'Missing required fields: candidateInfo, sessionId' },
        { status: 400 }
      );
    }

    if (!candidateInfo.resumeText) {
      return NextResponse.json(
        { error: 'Resume text is required for question generation' },
        { status: 400 }
      );
    }

    // Define difficulty progression
    const difficulties = ['Easy', 'Easy', 'Medium', 'Medium', 'Hard', 'Hard'];
    const timeLimits = { Easy: 60, Medium: 120, Hard: 240 };

    console.log('CandidateInfo structure:', JSON.stringify(candidateInfo, null, 2));
    console.log(`Generating ${totalQuestions} questions for ${candidateInfo.name || candidateInfo.candidateName || 'Candidate'}`);

    const prompt = createPrompt('bulkQuestions', {
      candidateInfo,
      totalQuestions,
      difficulties: difficulties.slice(0, totalQuestions),
      timeLimits
    });

    const result = await callGeminiAPI(prompt);

    console.log('Result type:', typeof result);
    console.log('Result value:', result);

    // Parse the response to extract individual questions
    let questions;
    
    // Check if callGeminiAPI returned an error object
    if (result && result.error) {
      // Try to extract questions from raw response text
      const rawText = result.rawResponse || '';
      const questionRegex = /\{[^}]*"question"[^}]*\}/g;
      const matches = rawText.match(questionRegex) || [];
      questions = matches.map(match => {
        try {
          return JSON.parse(match);
        } catch {
          return null;
        }
      }).filter(Boolean);
    } else if (Array.isArray(result)) {
      // Direct array response
      questions = result;
    } else if (result && result.questions && Array.isArray(result.questions)) {
      // Nested questions array
      questions = result.questions;
    } else if (typeof result === 'object' && result !== null) {
      // Try to find questions in the object
      const values = Object.values(result);
      const questionArray = values.find(val => Array.isArray(val));
      if (questionArray) {
        questions = questionArray;
      } else {
        questions = [];
      }
    } else {
      questions = [];
    }

    if (!questions || questions.length === 0) {
      return NextResponse.json(
        { error: 'Failed to generate questions' },
        { status: 500 }
      );
    }

    // Ensure we have the right number of questions with proper structure
    const formattedQuestions = questions.slice(0, totalQuestions).map((q, index) => ({
      id: `q${index + 1}_${Date.now()}`,
      question: q.question || q.text || q,
      difficulty: difficulties[index] || 'Medium',
      timeLimit: timeLimits[difficulties[index]] || 120,
      questionNumber: index + 1,
      category: q.category || 'Technical',
      expectedAnswer: q.expectedAnswer || '',
      keywords: q.keywords || []
    }));

    // If we don't have enough questions, pad with generic ones
    while (formattedQuestions.length < totalQuestions) {
      const index = formattedQuestions.length;
      formattedQuestions.push({
        id: `q${index + 1}_${Date.now()}`,
        question: `Tell me about a challenging project you've worked on and how you overcame the difficulties.`,
        difficulty: difficulties[index] || 'Medium',
        timeLimit: timeLimits[difficulties[index]] || 120,
        questionNumber: index + 1,
        category: 'Behavioral',
        expectedAnswer: '',
        keywords: ['project management', 'problem solving', 'challenges']
      });
    }

    console.log(`Generated ${formattedQuestions.length} questions successfully`);

    return NextResponse.json({
      questions: formattedQuestions,
      sessionId,
      totalQuestions: formattedQuestions.length,
      message: `Generated ${formattedQuestions.length} questions successfully`
    });

  } catch (error) {
    console.error('Bulk question generation error:', error);
    
    // Return a more specific error message based on the error type
    if (error.message.includes('Rate limit')) {
      return NextResponse.json(
        { error: error.message },
        { status: 429 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to generate questions. Please try again.' },
      { status: 500 }
    );
  }
}