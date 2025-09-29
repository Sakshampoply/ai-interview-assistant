import { NextRequest, NextResponse } from 'next/server';
import { parseResumeFile, validateFileUpload } from '@/lib/resumeParser';
import { createPrompt, callGeminiAPI } from '@/lib/gemini';
import { generateSessionId } from '@/lib/constants';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('resume');

    if (!file) {
      return NextResponse.json(
        { error: 'No resume file provided' },
        { status: 400 }
      );
    }

    // Validate file
    validateFileUpload(file);

    // Parse resume content
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const resumeText = await parseResumeFile(fileBuffer, file.name);

    // Use Gemini to extract candidate information
    const extractionPrompt = createPrompt('parseResume', { resumeText });
    const extractedInfo = await callGeminiAPI(extractionPrompt);

    if (extractedInfo.error) {
      return NextResponse.json(
        { error: 'Failed to parse resume information', details: extractedInfo.rawResponse },
        { status: 500 }
      );
    }

    // Generate session ID for this candidate
    const sessionId = generateSessionId();

    const response = {
      sessionId,
      candidateInfo: extractedInfo,
      resumeText: resumeText.substring(0, 500) + '...', // First 500 chars for reference
      timestamp: new Date().toISOString()
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Resume upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process resume' },
      { status: 500 }
    );
  }
}