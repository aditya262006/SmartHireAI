const axios = require('axios');
require('dotenv').config();

async function testModel(modelName) {
  try {
    const res = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
      model: modelName,
      messages: [{ role: 'user', content: 'Output exactly this valid JSON: {"hello":"world"}' }],
      response_format: { type: 'json_object' }
    }, {
      headers: { Authorization: 'Bearer ' + process.env.GROQ_API_KEY }
    });
    console.log(`[SUCCESS] ${modelName}:`, res.data.choices[0].message.content);
  } catch(e) {
    console.error(`[ERROR] ${modelName}:`, e.response ? e.response.data : e.message);
  }
}

async function run() {
  await testModel('openai/gpt-oss-120b');
  await testModel('qwen/qwen3.6-27b');
}

run();
