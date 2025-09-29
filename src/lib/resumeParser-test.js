// Simplified version for testing - will work without pdf-parse
export const parseResumeFile = async (fileBuffer, fileName) => {
  try {
    let extractedText = '';
    const fileExtension = fileName.toLowerCase().split('.').pop();

    switch (fileExtension) {
      case 'pdf':
        // For testing purposes, return a mock extracted text
        // In production, you'd use pdf-parse here
        extractedText = `
          John Doe
          Senior Software Developer
          Email: john.doe@example.com
          Phone: +1-555-123-4567
          
          EXPERIENCE:
          - 5 years of experience in React.js and Node.js development
          - Built scalable web applications serving 100k+ users
          - Led development teams and managed project timelines
          
          SKILLS:
          JavaScript, TypeScript, React.js, Node.js, Express.js, MongoDB, PostgreSQL
        `;
        console.log('⚠️ Using mock PDF text extraction for testing');
        break;
        
      case 'docx':
        // For testing purposes, return a mock extracted text
        extractedText = `
          Jane Smith  
          Full Stack Developer
          Email: jane.smith@example.com
          Phone: +1-555-987-6543
          
          EXPERIENCE:
          - 3 years of full stack development experience
          - Specialized in MERN stack applications
          - Experience with cloud platforms and DevOps
          
          SKILLS:
          React, Node.js, MongoDB, Express, AWS, Docker
        `;
        console.log('⚠️ Using mock DOCX text extraction for testing');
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