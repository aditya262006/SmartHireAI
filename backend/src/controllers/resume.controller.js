const fs = require('fs');
const pdfParse = require('pdf-parse');
const Resume = require('../models/Resume');
const { parseResume } = require('../services/ai.service');
const { uploadBufferToCloudinary } = require('../services/cloudinary.service');

exports.uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'A PDF file is required (field name: resume)' });
    }

    const fileBuffer = req.file.buffer;
    const pdfData = await pdfParse(fileBuffer);
    const rawText = pdfData.text;

    // Upload PDF to Cloudinary
    let fileUrl = '';
    try {
      const uploadResult = await uploadBufferToCloudinary(fileBuffer, 'smarthire/resumes', 'raw');
      fileUrl = uploadResult.secure_url;
    } catch (uploadErr) {
      console.warn('[resume] Cloudinary upload failed:', uploadErr.message);
      // Fallback to empty string if Cloudinary fails (resume is still parsed)
    }

    let parsedData = { skills: [], experience: [], education: [], technologies: [] };
    let summary = '';
    try {
      const aiResult = await parseResume(rawText);
      parsedData = {
        skills: aiResult.skills || [],
        experience: aiResult.experience || [],
        education: aiResult.education || [],
        technologies: aiResult.technologies || [],
      };
      summary = aiResult.summary || '';
    } catch (aiErr) {
      console.warn('[resume] AI parsing failed, saving raw text only:', aiErr.message);
    }

    const resume = await Resume.create({
      userId: req.user.id,
      fileUrl: fileUrl,
      rawText,
      parsedData,
      summary,
    });

    res.status(201).json({ resume });
  } catch (err) {
    res.status(500).json({ message: 'Resume upload failed', error: err.message });
  }
};

exports.getResume = async (req, res) => {
  try {
    const resume = await Resume.findById(req.params.id);
    if (!resume) return res.status(404).json({ message: 'Resume not found' });
    res.json({ resume });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch resume', error: err.message });
  }
};

exports.listMyResumes = async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user.id })
      .select('fileUrl summary parsedData.skills createdAt')
      .sort({ createdAt: -1 });
    res.json({ resumes });
  } catch (err) {
    res.status(500).json({ message: 'Failed to list resumes', error: err.message });
  }
};
