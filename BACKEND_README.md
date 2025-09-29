# AI-Powered Interview Assistant - Backend Setup

## Environment Setup

1. **Get Gemini API Key**

   - Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Create a new API key
   - Copy the API key

2. **Configure Environment**
   ```bash
   # Edit .env.local file and add your Gemini API key
   GEMINI_API_KEY=your_actual_api_key_here
   ```

## Backend Testing

### Quick Test (Individual AI Operations)

```bash
# Test individual AI operations (no server required)
node test-ai-functions.js
```

### Full API Test (Requires running server)

```bash
# Start the development server
npm run dev

# In another terminal, run the full API test
node test-backend.js
```

## API Endpoints

### 1. Resume Upload & Parsing

- **POST** `/api/upload-resume`
- Upload PDF/DOCX files
- Extracts name, email, phone using AI

### 2. Question Generation

- **POST** `/api/generate-question`
- Generates interview questions dynamically
- Supports Easy/Medium/Hard difficulty levels

### 3. Answer Evaluation

- **POST** `/api/evaluate-answer`
- AI-powered answer scoring
- Provides detailed feedback and suggestions

### 4. Final Summary

- **POST** `/api/generate-summary`
- Generates comprehensive interview summary
- Calculates overall score and recommendation

## Rate Limiting Considerations

- Gemini 2.0 Flash has generous free tier limits
- For production, implement request queuing
- Consider caching AI responses for common questions

## Next Steps

1. Test all backend APIs
2. Verify AI operations work correctly
3. Create frontend interface
4. Implement Redux for state management
5. Add real-time features
