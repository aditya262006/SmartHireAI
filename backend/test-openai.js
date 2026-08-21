const axios = require('axios');

async function testOpenAI() {
  try {
    console.log('Sending request to generate interview questions...');
    const response = await axios.post('http://localhost:5000/api/interview/generate', {
      mode: 'field',
      type: 'technical',
      difficulty: 'easy',
      field: 'React',
      domain: 'Web Development'
    }, {
      headers: {
        'x-session-id': 'test-session-123'
      }
    });

    console.log('\n--- SUCCESS ---');
    console.log('Generated Session ID:', response.data.session._id);
    console.log('Generated Questions:', JSON.stringify(response.data.questions, null, 2));
    console.log('\nOpenAI API key is valid and working correctly!');
  } catch (error) {
    console.error('\n--- ERROR ---');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    } else {
      console.error('Error message:', error.message);
    }
  }
}

testOpenAI();
