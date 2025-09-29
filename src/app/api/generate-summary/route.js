import { NextResponse } from 'next/server';
import { createPrompt, callGeminiAPI } from '@/lib/gemini';
import { getRecommendation } from '@/lib/constants';

export async function POST(request) {
  try {
    const { sessionId, candidateInfo, questionResults } = await request.json();

    if (!sessionId || !candidateInfo || !questionResults) {
      return NextResponse.json(
        { error: 'Missing required fields: sessionId, candidateInfo, questionResults' },
        { status: 400 }
      );
    }

    if (!Array.isArray(questionResults) || questionResults.length === 0) {
      return NextResponse.json(
        { error: 'questionResults must be a non-empty array' },
        { status: 400 }
      );
    }

    // Calculate overall score from individual question scores
    const totalScore = questionResults.reduce((sum, result) => sum + (result.score || 0), 0);
    const overallScore = Math.round(totalScore / questionResults.length);

    // Generate comprehensive summary using Gemini
    const summaryPrompt = createPrompt('generateFinalSummary', {
      name: candidateInfo.name,
      email: candidateInfo.email,
      phone: candidateInfo.phone,
      questionResults: questionResults.map(result => ({
        question: result.question,
        answer: result.answer,
        difficulty: result.difficulty,
        score: result.score,
        feedback: result.feedback,
        timeTaken: result.timeTaken,
        timeLimit: result.timeLimit
      }))
    });

    const aiSummary = await callGeminiAPI(summaryPrompt);

    if (aiSummary.error) {
      return NextResponse.json(
        { error: 'Failed to generate summary', details: aiSummary.rawResponse },
        { status: 500 }
      );
    }

    // Use calculated score but keep AI summary
    const finalSummary = {
      ...aiSummary,
      overallScore,
      recommendation: getRecommendation(overallScore)
    };

    const response = {
      sessionId,
      candidateInfo,
      summary: finalSummary,
      questionCount: questionResults.length,
      completedAt: new Date().toISOString(),
      interviewDuration: questionResults.reduce((total, result) => total + (result.timeTaken || 0), 0)
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Summary generation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate interview summary' },
      { status: 500 }
    );
  }
}