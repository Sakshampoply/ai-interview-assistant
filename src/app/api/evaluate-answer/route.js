import { NextResponse } from 'next/server';
import { createPrompt, callGeminiAPI } from '@/lib/gemini';
import { calculateTimeBonus } from '@/lib/constants';

export async function POST(request) {
  try {
    const { 
      sessionId, 
      questionId, 
      question, 
      answer, 
      difficulty, 
      timeTaken, 
      timeLimit 
    } = await request.json();

    if (!sessionId || !questionId || !question || !answer) {
      return NextResponse.json(
        { error: 'Missing required fields: sessionId, questionId, question, answer' },
        { status: 400 }
      );
    }

    // Evaluate answer using Gemini
    const evaluationPrompt = createPrompt('evaluateAnswer', {
      question,
      answer,
      difficulty,
      timeTaken,
      timeLimit
    });

    const evaluation = await callGeminiAPI(evaluationPrompt);

    if (evaluation.error) {
      return NextResponse.json(
        { error: 'Failed to evaluate answer', details: evaluation.rawResponse },
        { status: 500 }
      );
    }

    // Apply time bonus/penalty
    const timeBonus = calculateTimeBonus(timeTaken, timeLimit);
    const adjustedScore = Math.min(100, Math.round(evaluation.score * timeBonus));

    const response = {
      sessionId,
      questionId,
      originalScore: evaluation.score,
      adjustedScore,
      timeBonus,
      timeTaken,
      timeLimit,
      feedback: evaluation.feedback,
      strengths: evaluation.strengths,
      improvements: evaluation.improvements,
      timestamp: new Date().toISOString()
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Answer evaluation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to evaluate answer' },
      { status: 500 }
    );
  }
}