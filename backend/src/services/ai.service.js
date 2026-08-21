const OpenAI = require('openai');

let _client = null;
function getClient() {
  if (!_client) {
    if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY === 'your_groq_api_key_here') {
      throw new Error(
        'GROQ_API_KEY is not configured. Add a valid Groq API key to backend/.env to use AI features. ' +
        'Without it, question generation and scoring cannot work.'
      );
    }
    _client = new OpenAI({ 
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1'
    });
  }
  return _client;
}

// ─── Field-specific context for question generation ───
const FIELD_CONTEXT = {
  'React': 'React.js framework including hooks (useState, useEffect, useContext, useReducer, useMemo, useCallback), component lifecycle, virtual DOM, JSX, state management (Redux, Zustand, Context API), React Router, performance optimization, code splitting, server-side rendering, React 18+ features like concurrent mode and Suspense',
  'Angular': 'Angular framework including TypeScript, components, modules, services, dependency injection, RxJS observables, Angular CLI, routing, forms (reactive and template-driven), pipes, directives, lifecycle hooks, change detection, NgRx state management',
  'Vue.js': 'Vue.js framework including Composition API, Options API, reactivity system, computed properties, watchers, Vue Router, Vuex/Pinia state management, single-file components, directives, slots, provide/inject, Vue 3 features',
  'Node.js': 'Node.js runtime including Express.js, middleware, REST API design, async/await, streams, event loop, cluster module, error handling, authentication (JWT, OAuth), database integration (MongoDB, PostgreSQL), WebSockets, file system operations',
  'Full-Stack': 'Full-stack web development including frontend frameworks (React/Angular/Vue), backend (Node.js/Express), databases (SQL and NoSQL), REST APIs, authentication, deployment, DevOps basics, system design, microservices architecture',
  'HTML/CSS': 'HTML5 semantic elements, CSS3 features, Flexbox, CSS Grid, responsive design, media queries, CSS animations/transitions, accessibility (ARIA), BEM methodology, CSS preprocessors (SASS/LESS), CSS-in-JS',
  'Python': 'Python programming including decorators, generators, context managers, list comprehensions, OOP (classes, inheritance, metaclasses), asyncio, type hints, data structures, algorithms, standard library, virtual environments, package management',
  'Java': 'Java programming including OOP principles, collections framework, generics, multithreading, streams API, lambda expressions, design patterns, Spring Boot, JVM internals, garbage collection, exception handling, JDBC',
  'C++': 'C++ programming including STL containers, smart pointers, move semantics, templates, RAII, virtual functions, polymorphism, memory management, concurrency (threads, mutex), operator overloading, design patterns',
  'JavaScript': 'Core JavaScript including closures, prototypal inheritance, event loop, promises, async/await, ES6+ features, modules, error handling, DOM manipulation, Web APIs, functional programming patterns, TypeScript',
  'Go': 'Go programming including goroutines, channels, interfaces, error handling patterns, structs, slices, maps, concurrency patterns, standard library, testing, modules, defer/panic/recover, context package',
  'Rust': 'Rust programming including ownership and borrowing, lifetimes, traits, enums, pattern matching, error handling (Result/Option), concurrency, smart pointers, closures, iterators, cargo, unsafe Rust',
  'Data Science': 'Data science including statistical analysis, hypothesis testing, data visualization, pandas, NumPy, matplotlib/seaborn, feature engineering, EDA, A/B testing, probability distributions, regression analysis, data cleaning',
  'Machine Learning': 'Machine learning including supervised/unsupervised learning, neural networks, deep learning, CNN, RNN, transformers, model evaluation metrics, overfitting/underfitting, regularization, hyperparameter tuning, scikit-learn, TensorFlow/PyTorch',
  'Data Engineering': 'Data engineering including ETL/ELT pipelines, data warehousing, Apache Spark, Kafka, Airflow, SQL optimization, data modeling, data lakes, batch vs stream processing, data quality, schema design',
  'NLP': 'Natural Language Processing including tokenization, word embeddings (Word2Vec, GloVe), attention mechanisms, transformers, BERT, GPT, text classification, named entity recognition, sentiment analysis, language models, text preprocessing',
  'AWS': 'Amazon Web Services including EC2, S3, Lambda, RDS, DynamoDB, CloudFormation, IAM, VPC, ECS/EKS, API Gateway, SNS/SQS, CloudWatch, Route 53, well-architected framework',
  'Azure': 'Microsoft Azure including Azure Functions, App Service, Cosmos DB, Azure AD, Virtual Machines, Azure DevOps, AKS, Blob Storage, Service Bus, Azure Monitor, ARM templates',
  'Docker': 'Docker containerization including Dockerfiles, multi-stage builds, docker-compose, networking, volumes, image optimization, container orchestration, security best practices, CI/CD integration',
  'Kubernetes': 'Kubernetes orchestration including pods, deployments, services, ingress, ConfigMaps, Secrets, StatefulSets, DaemonSets, Helm charts, RBAC, monitoring, auto-scaling, namespaces',
  'React Native': 'React Native mobile development including components, navigation (React Navigation), state management, native modules, Expo, platform-specific code, animations, performance optimization, debugging',
  'Flutter': 'Flutter mobile development including Dart language, widgets (stateful/stateless), state management (Provider, Riverpod, Bloc), navigation, animations, platform channels, testing, Firebase integration',
  'System Design': 'System design including scalability, load balancing, caching (Redis, Memcached), database sharding, microservices, message queues, CAP theorem, consistency patterns, rate limiting, CDN, API design',
  'SQL/Databases': 'SQL and database design including normalization, indexing, query optimization, transactions, ACID properties, joins, window functions, stored procedures, NoSQL databases (MongoDB, Redis, Cassandra), database scaling',
  'Cybersecurity': 'Cybersecurity including OWASP Top 10, authentication/authorization, encryption, network security, penetration testing, vulnerability assessment, security headers, SQL injection, XSS, CSRF, secure coding practices',
  'Blockchain': 'Blockchain technology including distributed ledger, consensus mechanisms, smart contracts (Solidity), Ethereum, Web3.js, DeFi, NFTs, cryptographic hashing, merkle trees, token standards (ERC-20, ERC-721)',
};

/**
 * Extracts structured data from raw resume text using an LLM.
 * Returns { skills, experience, education, technologies, summary }
 */
async function parseResume(rawText) {
  const prompt = `You are a resume parser. Given the resume text below, return ONLY valid JSON
(no markdown, no commentary) with this exact shape:
{
  "skills": string[],
  "experience": string[],
  "education": string[],
  "technologies": string[],
  "summary": string
}

Resume text:
"""${rawText}"""`;

  const completion = await getClient().chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.2,
  });

  const content = completion.choices[0].message.content;
  return JSON.parse(content);
}

/**
 * Generates interview questions WITH model answers.
 * Supports both resume-based and field-based modes.
 * Returns an array of { text, type, order, modelAnswer }
 */
async function generateQuestions({ parsedData, type, difficulty, domain, field, mode }) {
  const countMap = { easy: 5, medium: 7, hard: 10 };
  const count = countMap[difficulty] || 7;

  const difficultyGuidance = {
    easy: 'Focus on foundational concepts, definitions, and straightforward scenarios. Questions should be approachable for someone with 0-1 years of experience. Test basic understanding and terminology.',
    medium: 'Include applied knowledge questions, moderate problem-solving, and situational scenarios. Suitable for someone with 1-3 years of experience. Test practical application and reasoning.',
    hard: 'Include complex edge cases, system design trade-offs, deep architectural knowledge, and questions that test expert-level understanding. Suitable for 5+ years experience. Test deep mastery and design thinking.',
  };

  let contextSection = '';

  if (mode === 'field' && field) {
    const fieldContext = FIELD_CONTEXT[field] || field;
    contextSection = `
Field: ${field}
Field-specific topics to cover: ${fieldContext}

Generate questions SPECIFICALLY about ${field}. Each question must be directly related to ${field} concepts, tools, and practices. Do NOT generate generic questions.`;
  } else if (parsedData) {
    contextSection = `
Base the questions on this candidate profile:
Skills: ${(parsedData?.skills || []).join(', ')}
Experience: ${(parsedData?.experience || []).join('; ')}
Technologies: ${(parsedData?.technologies || []).join(', ')}

Generate questions that test the candidate's claimed skills and experience.`;
  }

  const prompt = `You are an expert interview question generator. Create exactly ${count} ${difficulty.toUpperCase()}-difficulty ${type} interview questions for the ${domain} domain.

Difficulty guidance: ${difficultyGuidance[difficulty] || difficultyGuidance.medium}
${contextSection}

CRITICAL REQUIREMENTS:
- Generate EXACTLY ${count} questions
- Questions must genuinely reflect ${difficulty} difficulty (not just labeled that way)
- For EACH question, provide a comprehensive MODEL ANSWER that represents the ideal response
- The model answer should be detailed enough to fairly grade a candidate's response against it
- Vary the question types (conceptual, problem-solving, scenario-based, code-related)
- Each question must be specific and substantive — no generic filler questions

Return ONLY valid JSON (no markdown, no explanation) with this exact shape:
{
  "questions": [
    {
      "text": "The interview question",
      "order": 1,
      "modelAnswer": "The comprehensive ideal answer that a strong candidate would give. Include key points, concepts, and examples that should be mentioned."
    }
  ]
}`;

  const completion = await getClient().chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const content = completion.choices[0].message.content;
  const parsed = JSON.parse(content);
  return parsed.questions.map((q) => ({
    text: q.text,
    order: q.order,
    type,
    modelAnswer: q.modelAnswer || '',
    field: field || '',
  }));
}

/**
 * Grades each question-answer pair individually against the model answer.
 * Returns per-question scores AND overall scores.
 * NEVER returns mock/fake scores — throws on failure.
 */
async function gradeTranscripts({ questionsWithTranscripts }) {
  const formatted = questionsWithTranscripts
    .map((qt, i) => {
      return `Q${i + 1}: ${qt.question}
MODEL ANSWER: ${qt.modelAnswer || '(no model answer provided)'}
CANDIDATE'S ANSWER: ${qt.transcript || '(no answer given — candidate was silent or audio failed)'}`;
    })
    .join('\n\n---\n\n');

  const prompt = `You are a strict but fair interview evaluator. You must grade the candidate's answers by comparing them against the MODEL ANSWER provided for each question.

GRADING RULES:
1. Compare the CANDIDATE'S ANSWER against the MODEL ANSWER for each question
2. If the candidate said nothing or gave an empty answer, that question scores 0 for technical accuracy
3. If the candidate's answer covers the key points from the model answer, score higher
4. If the candidate adds correct information beyond the model answer, that's a bonus
5. If the candidate gives incorrect information, penalize appropriately
6. Evaluate professionalism based on clarity, structure, and articulation of the response
7. Be honest and accurate — do NOT inflate scores

For each question, evaluate:
- **technicalScore** (0-100): How well does the answer match the model answer's key concepts?
- **professionalismScore** (0-100): How clear, structured, and well-articulated is the answer?

Then compute overall scores as averages across all questions.

Return ONLY valid JSON with this exact shape:
{
  "perQuestion": [
    {
      "questionNumber": 1,
      "technicalScore": <0-100>,
      "professionalismScore": <0-100>,
      "feedback": "Brief explanation of what was good/missing in this answer"
    }
  ],
  "overallTechnicalScore": <0-100>,
  "overallProfessionalismScore": <0-100>,
  "technicalJustification": "Overall technical assessment",
  "professionalismJustification": "Overall professionalism assessment"
}

Interview Q&A with Model Answers:
${formatted}`;

  const completion = await getClient().chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.2, // Low temperature for consistent, accurate grading
  });

  const content = completion.choices[0].message.content;
  const result = JSON.parse(content);

  return {
    perQuestion: result.perQuestion || [],
    technicalScore: Math.max(0, Math.min(100, result.overallTechnicalScore || 0)),
    professionalismScore: Math.max(0, Math.min(100, result.overallProfessionalismScore || 0)),
    technicalJustification: result.technicalJustification || '',
    professionalismJustification: result.professionalismJustification || '',
  };
}

/**
 * Generates detailed, answer-specific feedback.
 * References the candidate's actual responses — not generic advice.
 */
async function generateFeedback({ transcripts, scores, questionsWithTranscripts, perQuestionScores }) {
  const qaPairs = (questionsWithTranscripts || [])
    .map((qt, i) => {
      const pqScore = (perQuestionScores || [])[i];
      return `Q${i + 1}: ${qt.question}
Candidate said: "${qt.transcript || '(no answer)'}"
Score: ${pqScore ? pqScore.technicalScore : 'N/A'}/100`;
    })
    .join('\n\n');

  const prompt = `You are an expert interview coach providing detailed, actionable feedback.

SCORES: ${JSON.stringify(scores)}

QUESTION-BY-QUESTION PERFORMANCE:
${qaPairs}

Based on the ACTUAL answers given above, provide specific, personalized feedback.

RULES:
- Reference the candidate's specific answers — don't give generic advice
- For strengths, mention what they actually said well
- For weaknesses, mention specific gaps in their answers
- For suggestions, give concrete actions they can take to improve
- Be constructive but honest

Return ONLY valid JSON with this shape:
{
  "strengths": ["specific strength referencing actual answers..."],
  "weaknesses": ["specific weakness referencing actual answers..."],
  "suggestions": ["specific actionable suggestion..."]
}`;

  const completion = await getClient().chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.4,
  });

  const content = completion.choices[0].message.content;
  return JSON.parse(content);
}

module.exports = { parseResume, generateQuestions, generateFeedback, gradeTranscripts, FIELD_CONTEXT };
