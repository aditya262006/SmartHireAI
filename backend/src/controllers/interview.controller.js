const InterviewSession = require('../models/InterviewSession');
const Question = require('../models/Question');
const Response = require('../models/Response');
const Resume = require('../models/Resume');
const ScoreReport = require('../models/ScoreReport');
const { generateQuestions, generateFeedback, gradeTranscripts } = require('../services/ai.service');
const { transcribeAudio, analyzeSpeechMetrics } = require('../services/speech.service');
const {
  computeOverallScore,
  ratingFor,
  computeCommunicationScore,
  computeConfidenceScore,
} = require('../services/scoring.service');
const { uploadBufferToCloudinary } = require('../services/cloudinary.service');
const fs = require('fs');
const os = require('os');
const path = require('path');

/**
 * POST /interview/generate
 * Supports two modes:
 *   mode='resume' → requires resumeId, generates questions from parsed resume
 *   mode='field'  → requires field, generates domain-specific questions
 */
exports.generateInterview = async (req, res) => {
  try {
    const { mode, resumeId, field, type, difficulty, domain } = req.body;

    if (!mode || !type) {
      return res.status(400).json({ message: 'mode and type are required' });
    }

    if (mode === 'resume' && !resumeId) {
      return res.status(400).json({ message: 'resumeId is required for resume-based interviews' });
    }

    if (mode === 'field' && !field) {
      return res.status(400).json({ message: 'field is required for field-based interviews' });
    }

    let parsedData = null;
    let finalDomain = domain || field || 'general';
    const finalDifficulty = difficulty || 'medium';

    if (mode === 'resume') {
      const resume = await Resume.findById(resumeId);
      if (!resume) return res.status(404).json({ message: 'Resume not found' });
      parsedData = resume.parsedData;
      finalDomain = domain || 'general';
    }

    const session = await InterviewSession.create({
      userId: req.user.id,
      resumeId: mode === 'resume' ? resumeId : undefined,
      mode,
      field: mode === 'field' ? field : '',
      type,
      difficulty: finalDifficulty,
      domain: finalDomain,
      status: 'pending',
    });

    // Generate questions via AI (with model answers)
    const generated = await generateQuestions({
      parsedData,
      type,
      difficulty: finalDifficulty,
      domain: finalDomain,
      field: mode === 'field' ? field : '',
      mode,
    });

    const questionDocs = await Question.insertMany(
      generated.map((q) => ({
        sessionId: session._id,
        text: q.text,
        type: q.type,
        order: q.order,
        field: q.field || '',
        modelAnswer: q.modelAnswer || '',
      }))
    );

    session.questionIds = questionDocs.map((q) => q._id);
    await session.save();

    // Don't send model answers to the frontend
    const questionsForClient = questionDocs.map((q) => ({
      _id: q._id,
      text: q.text,
      type: q.type,
      order: q.order,
    }));

    res.status(201).json({ session, questions: questionsForClient });
  } catch (err) {
    console.error('[generateInterview]', err.message);
    res.status(500).json({ message: err.message || 'Failed to generate interview' });
  }
};

/**
 * GET /interview/:id
 */
exports.getSession = async (req, res) => {
  try {
    const session = await InterviewSession.findById(req.params.id)
      .populate('questionIds');
    if (!session) return res.status(404).json({ message: 'Session not found' });

    // Don't send model answers to client
    const questions = session.questionIds.map((q) => ({
      _id: q._id,
      text: q.text,
      type: q.type,
      order: q.order,
    }));

    res.json({ session, questions });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch session', error: err.message });
  }
};

exports.startSession = async (req, res) => {
  try {
    const session = await InterviewSession.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    session.status = 'in_progress';
    session.startedAt = new Date();
    await session.save();

    res.json({ session });
  } catch (err) {
    res.status(500).json({ message: 'Failed to start session', error: err.message });
  }
};

exports.submitResponse = async (req, res) => {
  try {
    const { questionId } = req.body;
    let transcript = req.body.transcript || '';
    let visualMetrics = {};
    try {
      visualMetrics = req.body.visualMetrics ? JSON.parse(req.body.visualMetrics) : {};
    } catch (_) {
      visualMetrics = {};
    }

    // Parse movement metrics from frontend
    let movementMetrics = {};
    try {
      movementMetrics = req.body.movementMetrics ? JSON.parse(req.body.movementMetrics) : {};
    } catch (_) {
      movementMetrics = {};
    }

    let speechMetrics = {};

    const session = await InterviewSession.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    let audioUrl = undefined;
    if (req.file) {
      const fileBuffer = req.file.buffer;
      
      // 1. Upload to Cloudinary
      try {
        const uploadResult = await uploadBufferToCloudinary(fileBuffer, 'smarthire/audio', 'video');
        audioUrl = uploadResult.secure_url;
      } catch (uploadErr) {
        console.warn('[interview] Cloudinary audio upload failed:', uploadErr.message);
      }

      // 2. Transcribe audio using Whisper via a temporary file
      if (!transcript) {
        const tempFilePath = path.join(os.tmpdir(), `audio-${Date.now()}-${Math.round(Math.random() * 1e9)}.webm`);
        try {
          fs.writeFileSync(tempFilePath, fileBuffer);
          transcript = await transcribeAudio(tempFilePath);
        } catch (whisperErr) {
          console.warn('[interview] Whisper transcription failed:', whisperErr.message);
        } finally {
          // Always clean up the temporary file
          if (fs.existsSync(tempFilePath)) {
            fs.unlinkSync(tempFilePath);
          }
        }
      }

      // Compute speech metrics
      const durationSec = req.body.duration ? parseFloat(req.body.duration) : 0;
      speechMetrics = analyzeSpeechMetrics(transcript, durationSec);
    }

    const response = await Response.create({
      sessionId: session._id,
      questionId,
      transcript,
      audioUrl,
      speechMetrics,
      visualMetrics,
    });

    session.responseIds.push(response._id);

    // Accumulate integrity metrics
    if (movementMetrics.tabSwitches) {
      session.integrityMetrics.tabSwitchCount += movementMetrics.tabSwitches;
    }
    if (movementMetrics.faceOutOfFrame) {
      session.integrityMetrics.faceOutOfFrameCount += movementMetrics.faceOutOfFrame;
    }
    if (movementMetrics.excessiveMovement) {
      session.integrityMetrics.excessiveMovementCount += movementMetrics.excessiveMovement;
    }

    await session.save();

    res.status(201).json({ response });
  } catch (err) {
    res.status(500).json({ message: 'Failed to submit response', error: err.message });
  }
};

/**
 * POST /interview/:id/complete
 * Computes all scores using real AI grading. No mock fallbacks.
 */
exports.completeSession = async (req, res) => {
  try {
    const session = await InterviewSession.findById(req.params.id)
      .populate('responseIds')
      .populate('questionIds');
    if (!session) return res.status(404).json({ message: 'Session not found' });

    const responses = session.responseIds;
    const questions = session.questionIds;

    // Communication score from speech metrics
    const communicationScore = computeCommunicationScore(responses);

    // Confidence score from visual metrics + integrity/movement penalties
    const confidenceScore = computeConfidenceScore(responses, session.integrityMetrics);

    // AI-graded technical + professionalism scoring (compares against model answers)
    let technicalScore = 0;
    let professionalismScore = 0;
    let perQuestionScores = [];

    const questionsWithTranscripts = questions.map((q) => {
      const matchingResponse = responses.find(
        (r) => r.questionId.toString() === q._id.toString()
      );
      return {
        question: q.text,
        modelAnswer: q.modelAnswer || '',
        transcript: matchingResponse?.transcript || '',
      };
    });

    try {
      const graded = await gradeTranscripts({ questionsWithTranscripts });
      technicalScore = graded.technicalScore;
      professionalismScore = graded.professionalismScore;
      perQuestionScores = graded.perQuestion || [];
    } catch (gradeErr) {
      console.error('[interview] AI grading failed:', gradeErr.message);
      return res.status(500).json({
        message: 'AI scoring failed. Please ensure your OpenAI API key is valid and has sufficient credits.',
        error: gradeErr.message,
      });
    }

    const overallScore = computeOverallScore({
      communication: communicationScore,
      confidence: confidenceScore,
      technical: technicalScore,
      professionalism: professionalismScore,
    });

    // Generate specific feedback based on actual answers
    let feedback = { strengths: [], weaknesses: [], suggestions: [] };
    try {
      feedback = await generateFeedback({
        transcripts: responses.map((r) => r.transcript || ''),
        scores: { communicationScore, confidenceScore, technicalScore, professionalismScore, overallScore },
        questionsWithTranscripts,
        perQuestionScores,
      });
    } catch (aiErr) {
      console.warn('[interview] Feedback generation failed:', aiErr.message);
      // Feedback is supplementary — proceed with scores even if feedback fails
      feedback = {
        strengths: ['Scores computed from your answers'],
        weaknesses: ['Detailed AI feedback unavailable — check API key'],
        suggestions: ['Retry the interview for full feedback'],
      };
    }

    const report = await ScoreReport.create({
      sessionId: session._id,
      userId: session.userId,
      communicationScore,
      confidenceScore,
      technicalScore,
      professionalismScore,
      overallScore,
      rating: ratingFor(overallScore),
      strengths: feedback.strengths,
      weaknesses: feedback.weaknesses,
      suggestions: feedback.suggestions,
      perQuestionScores,
      integrityMetrics: session.integrityMetrics,
    });

    session.status = 'completed';
    session.completedAt = new Date();
    await session.save();

    res.json({ session, report });
  } catch (err) {
    console.error('[completeSession]', err);
    res.status(500).json({ message: 'Failed to complete session', error: err.message });
  }
};

exports.getReport = async (req, res) => {
  try {
    const report = await ScoreReport.findOne({ sessionId: req.params.id });
    if (!report) return res.status(404).json({ message: 'Report not found' });

    const session = await InterviewSession.findById(req.params.id)
      .populate('responseIds', 'visualMetrics speechMetrics transcript questionId')
      .populate('questionIds', 'text type order field modelAnswer');

    res.json({ report, session });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch report', error: err.message });
  }
};
