# 🤖 SmartHire AI

### AI-Powered Mock Interview & Candidate Assessment Platform

**SmartHire AI** is an advanced, 100% free AI-powered mock interview platform designed to simulate realistic technical and professional interview experiences. Built on a modern React/Node.js stack, it uses the **Groq API (Llama 3 & Whisper)** to generate tailored questions, transcribe audio, and strictly evaluate candidate answers without requiring any paid API credits.

---

## ✨ Key Features

### 1. 100% Anonymous & Frictionless
No login screens, no JWTs, no friction. Candidates land on the platform and instantly start their interview setup. Sessions are securely tracked via local anonymous UUIDs.

### 2. Dual Interview Modes
- **Resume-Based:** Upload a PDF resume. The AI extracts your skills and dynamically generates questions tailored to your exact experience.
- **Field-Based:** Choose from 24 specialized fields (e.g., React, Data Science, AWS, System Design) and select your difficulty level to get domain-specific questions.

### 3. Pre-Interview System Checks
Before entering the room, candidates pass through a mandatory system check that verifies webcam functionality, microphone levels, and browser recording compatibility.

### 4. Strict, Non-Mock AI Grading Engine
We do not use placeholder scores. Every interview question is generated alongside an "Ideal Model Answer". When the interview concludes, the candidate's transcribed audio is strictly graded against the model answer for:
- **Technical Accuracy** (0-100)
- **Professionalism** (0-100)
- Detailed, personalized feedback on what was missed and how to improve.

### 5. Integrity & Proctoring
- **Tab-Switch Detection:** Automatically detects and penalizes if the candidate navigates away from the interview tab.
- **MediaPipe Face Tracking:** Tracks candidate head movements and presence. Looking away excessively or leaving the camera frame triggers warnings and penalizes the final Confidence score.

### 6. Premium UI/UX
Built with Vite, TailwindCSS, and Framer Motion, featuring a sleek dark-mode aesthetic, glassmorphism, Google Fonts (Inter & Outfit), and interactive Recharts data visualization on the final report.

---

## 🏗️ System Architecture & Tech Stack

### Frontend
- **React 18 & Vite** (Lightning fast HMR)
- **Tailwind CSS** (Styling & Dark Mode)
- **MediaPipe** (Face Mesh / Vision Tracking)
- **Recharts** (Performance Radar Charts)
- **Framer Motion** (Micro-animations)

### Backend
- **Node.js & Express.js** (REST API)
- **MongoDB & Mongoose** (Session & Result Storage)
- **Multer & pdf-parse** (Resume Processing)

### AI & Machine Learning
- **Groq API Integration** (100% Free AI Engine)
- **Llama 3 (70B/8B/Versatile)** (Question generation & strict answer grading)
- **Whisper Large v3** (Lightning fast speech-to-text transcription)

---

## ⚙️ Local Installation & Setup

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [MongoDB](https://www.mongodb.com/try/download/community) (Local or Atlas)
- A free API key from [Groq Console](https://console.groq.com)

### 2. Clone the Repository
```bash
git clone https://github.com/aditya262006/SmartHireAI.git
cd SmartHireAI
```

### 3. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file in the `backend` directory:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/smarthire
GROQ_API_KEY=your_free_groq_api_key_here
FRONTEND_URL=http://localhost:5173
```
Start the backend server:
```bash
npm run dev
```

### 4. Frontend Setup
Open a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
Navigate to `http://localhost:5173` in your browser. The platform will instantly load the interview setup screen!

---

## 📈 Scoring Methodology

The overall candidate score is calculated using a weighted system:
- **Communication (30%)**: Evaluated based on transcription clarity and pacing.
- **Confidence (25%)**: Modulated by the Integrity Engine (face tracking, tab switching).
- **Technical (30%)**: Evaluated by Llama 3 comparing the transcript to the model answer.
- **Professionalism (15%)**: Evaluated by Llama 3 based on structure and articulation.

---

## 🛡️ Future Roadmap (Deployment)
- Migration from local `/uploads` storage to AWS S3 / Cloudinary for production media hosting.
- Serverless deployment configuration.

---
*Built with ❤️ for the future of AI interviewing.*
