// Use dynamic imports to avoid bundling issues with pdf-parse
let pdfParse, mammoth;

// Initialize libraries
const initLibraries = async () => {
  if (!pdfParse) {
    pdfParse = (await import('pdf-parse')).default;
  }
  if (!mammoth) {
    mammoth = await import('mammoth');
  }
};

export const parseResumeFile = async (fileBuffer, fileName) => {
  try {
    // Initialize libraries first
    await initLibraries();
    
    let extractedText = '';
    const fileExtension = fileName.toLowerCase().split('.').pop();

    switch (fileExtension) {
      case 'pdf':
        const pdfData = await pdfParse(fileBuffer);
        extractedText = pdfData.text;
        break;
        
      case 'docx':
        const docxResult = await mammoth.extractRawText({ buffer: fileBuffer });
        extractedText = docxResult.value;
        break;
        
      default:
        throw new Error('Unsupported file format. Please upload PDF or DOCX files only.');
    }

    if (!extractedText.trim()) {
      throw new Error('Could not extract text from the file. Please ensure the file is not corrupted.');
    }

    return extractedText;
  } catch (error) {
    console.error('Resume parsing error:', error);
    throw new Error(`Failed to parse resume: ${error.message}`);
  }
};

export const validateFileUpload = (file) => {
  const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  const maxSize = 5 * 1024 * 1024; // 5MB

  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid file type. Please upload PDF or DOCX files only.');
  }

  if (file.size > maxSize) {
    throw new Error('File size too large. Please upload files smaller than 5MB.');
  }

  return true;
};