import { NextResponse } from 'next/server';
import { createPrompt, callGeminiAPI } from '@/lib/gemini';
import { INTERVIEW_CONFIG } from '@/lib/constants';

export async function POST(request) {
  try {
    const { sessionId, questionNumber, previousQuestions = [] } = await request.json();

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      );
    }

    if (questionNumber < 1 || questionNumber > INTERVIEW_CONFIG.TOTAL_QUESTIONS) {
      return NextResponse.json(
        { error: `Question number must be between 1 and ${INTERVIEW_CONFIG.TOTAL_QUESTIONS}` },
        { status: 400 }
      );
    }

    // Determine difficulty based on question number
    const difficulty = INTERVIEW_CONFIG.DIFFICULTIES[questionNumber - 1];
    const timeLimit = INTERVIEW_CONFIG.TIME_LIMITS[difficulty];

    // Generate question using Gemini
    const questionPrompt = createPrompt('generateQuestion', {
      difficulty,
      questionNumber,
      timeLimit,
      previousQuestions
    });

    const questionData = await callGeminiAPI(questionPrompt);

    if (questionData.error) {
      return NextResponse.json(
        { error: 'Failed to generate question', details: questionData.rawResponse },
        { status: 500 }
      );
    }

    const response = {
      sessionId,
      questionId: `${sessionId}-q${questionNumber}`,
      questionNumber,
      ...questionData,
      timestamp: new Date().toISOString()
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Question generation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate question' },
      { status: 500 }
    );
  }
}