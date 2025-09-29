/**
 * Simple API Key Test
 * Tests if your Gemini API key is working with a basic request
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: '.env.local' });

async function testAPIKey() {
  console.log('🔑 Testing Gemini API Key...');
  
  if (!process.env.GEMINI_API_KEY) {
    console.error('❌ GEMINI_API_KEY not found in .env.local');
    console.log('📝 Please add your API key to .env.local file');
    return false;
  }

  console.log('✅ API key found in environment');
  console.log(`🔍 Key preview: ${process.env.GEMINI_API_KEY.substring(0, 10)}...`);

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-lite-001" });
    
    console.log('🤖 Sending test request to Gemini 2.0 Flash Lite...');
    
    const result = await model.generateContent('Say "Hello, API test successful!" in exactly those words.');
    const response = await result.response;
    const text = response.text();
    
    console.log('✅ API Key is working!');
    console.log(`🤖 Gemini response: ${text}`);
    
    return true;
  } catch (error) {
    console.error('❌ API Key test failed:');
    console.error(error.message);
    
    if (error.message.includes('API key not valid')) {
      console.log('\n🔧 Solutions:');
      console.log('1. Get a new API key from: https://makersuite.google.com/app/apikey');
      console.log('2. Make sure you copied the key correctly (no extra spaces)');
      console.log('3. Verify your Google AI Studio project has billing enabled if using paid features');
    }
    
    return false;
  }
}

if (require.main === module) {
  testAPIKey().then(success => {
    if (success) {
      console.log('\n🎉 API key test passed! You can now run the full AI tests.');
      process.exit(0);
    } else {
      console.log('\n💥 API key test failed. Please fix the API key issue first.');
      process.exit(1);
    }
  });
}

module.exports = testAPIKey;