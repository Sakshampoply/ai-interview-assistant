import { NextResponse } from 'next/server';
import { createPrompt, callGeminiAPI } from '@/lib/gemini';

export async function POST(request) {
  try {
    const { candidateInfo, questions, answers, sessionId } = await request.json();

    if (!candidateInfo || !questions || !answers || !sessionId) {
      return NextResponse.json(
        { error: 'Missing required fields: candidateInfo, questions, answers, sessionId' },
        { status: 400 }
      );
    }

    if (!Array.isArray(questions) || !Array.isArray(answers)) {
      return NextResponse.json(
        { error: 'Questions and answers must be arrays' },
        { status: 400 }
      );
    }

    if (questions.length !== answers.length) {
      return NextResponse.json(
        { error: 'Number of questions and answers must match' },
        { status: 400 }
      );
    }

    console.log(`Bulk evaluating ${answers.length} answers for ${candidateInfo.name}`);

    // Prepare the evaluation data
    const evaluationData = questions.map((question, index) => ({
      questionNumber: index + 1,
      question: question.question,
      difficulty: question.difficulty,
      expectedAnswer: question.expectedAnswer || '',
      keywords: question.keywords || [],
      candidateAnswer: answers[index]?.answer || '',
      timeTaken: answers[index]?.timeTaken || 0,
      timeLimit: question.timeLimit
    }));

    const prompt = createPrompt('bulkEvaluation', {
      candidateInfo,
      evaluationData,
      totalQuestions: questions.length
    });

    const result = await callGeminiAPI(prompt);

    // Parse the response to extract individual evaluations
    let evaluations;
    try {
      // Handle both mock mode (returns object directly) and real API (returns JSON string)
      let parsed;
      if (typeof result === 'string') {
        parsed = JSON.parse(result);
      } else {
        parsed = result; // Already an object from mock mode
      }
      
      if (Array.isArray(parsed)) {
        evaluations = parsed;
      } else if (parsed.evaluations && Array.isArray(parsed.evaluations)) {
        evaluations = parsed.evaluations;
      } else {
        throw new Error('Invalid response format');
      }
    } catch (parseError) {
      console.error('Failed to parse evaluation response:', parseError);
      // If parsing fails, create default evaluations
      evaluations = evaluationData.map((data, index) => ({
        questionNumber: index + 1,
        question: data.question,
        answer: data.candidateAnswer,
        score: 50, // Default neutral score
        feedback: 'Unable to evaluate answer automatically. Manual review recommended.',
        strengths: [],
        weaknesses: ['Evaluation failed'],
        recommendation: 'REVIEW'
      }));
    }

    // Ensure we have evaluations for all questions
    const formattedEvaluations = evaluationData.map((data, index) => {
      const evaluation = evaluations[index] || {};
      
      return {
        questionId: questions[index].id,
        questionNumber: data.questionNumber,
        question: data.question,
        answer: data.candidateAnswer,
        difficulty: data.difficulty,
        timeTaken: data.timeTaken,
        timeLimit: data.timeLimit,
        score: Math.max(0, Math.min(100, evaluation.score || 0)), // Ensure score is between 0-100
        feedback: evaluation.feedback || 'No feedback available',
        strengths: evaluation.strengths || [],
        weaknesses: evaluation.weaknesses || [],
        recommendation: evaluation.recommendation || 'REVIEW',
        evaluatedAt: new Date().toISOString()
      };
    });

    // Calculate overall statistics
    const totalScore = formattedEvaluations.reduce((sum, evaluation) => sum + evaluation.score, 0);
    const averageScore = Math.round(totalScore / formattedEvaluations.length);
    const passedQuestions = formattedEvaluations.filter(evaluation => evaluation.score >= 60).length;

    console.log(`Bulk evaluation completed. Average score: ${averageScore}%`);

    return NextResponse.json({
      evaluations: formattedEvaluations,
      statistics: {
        totalQuestions: formattedEvaluations.length,
        averageScore,
        passedQuestions,
        totalScore,
        evaluationTime: new Date().toISOString()
      },
      sessionId,
      message: `Evaluated ${formattedEvaluations.length} answers successfully`
    });

  } catch (error) {
    console.error('Bulk evaluation error:', error);
    
    if (error.message.includes('Rate limit')) {
      return NextResponse.json(
        { error: error.message },
        { status: 429 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to evaluate answers. Please try again.' },
      { status: 500 }
    );
  }
}