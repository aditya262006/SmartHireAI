const WEIGHTS = {
  communication: 0.3,
  confidence: 0.25,
  technical: 0.3,
  professionalism: 0.15,
};

/**
 * Pure function: takes four 0-100 sub-scores, returns the weighted overall score.
 */
function computeOverallScore({ communication, confidence, technical, professionalism }) {
  return (
    communication * WEIGHTS.communication +
    confidence * WEIGHTS.confidence +
    technical * WEIGHTS.technical +
    professionalism * WEIGHTS.professionalism
  );
}

function ratingFor(score) {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 60) return 'Average';
  if (score >= 40) return 'Needs Improvement';
  return 'Poor';
}

/**
 * Derives the Communication sub-score (0-100) from speech metrics.
 */
function computeCommunicationScore(responses) {
  if (!responses.length) return 0;

  // Check if we have any real transcript data
  const hasTranscripts = responses.some(r => r.transcript && r.transcript.trim().length > 0);
  if (!hasTranscripts) return 10; // Minimal score if no audio was captured

  const avgFillerPenalty = responses.reduce((sum, r) => {
    const fillerRatio = (r.speechMetrics?.fillerWordCount || 0) / 50;
    return sum + Math.min(fillerRatio, 1);
  }, 0) / responses.length;

  const avgGrammar = responses.reduce((sum, r) => sum + (r.speechMetrics?.grammarScore || 0), 0) / responses.length;

  const paceScore = responses.reduce((sum, r) => {
    const wpm = r.speechMetrics?.paceWpm || 0;
    if (wpm === 0) return sum; // No audio duration data
    const ideal = 130;
    const deviation = Math.abs(wpm - ideal) / ideal;
    return sum + Math.max(0, 100 - deviation * 100);
  }, 0) / responses.length;

  // Factor in transcript word count (longer, more detailed answers score higher)
  const avgWordCount = responses.reduce((sum, r) => {
    const words = (r.transcript || '').split(/\s+/).filter(w => w.length > 0).length;
    return sum + words;
  }, 0) / responses.length;

  const depthBonus = Math.min(20, avgWordCount / 5); // Up to 20 bonus points for detailed answers

  const score = avgGrammar * 0.35 + paceScore * 0.25 + (1 - avgFillerPenalty) * 100 * 0.25 + depthBonus * 0.15;
  return Math.round(Math.min(100, Math.max(0, score)));
}

/**
 * Derives the Confidence sub-score (0-100) from visual metrics and movement violations.
 * Movement violations (tab switches, face out of frame, excessive movement) penalize confidence.
 */
function computeConfidenceScore(responses, integrityMetrics = {}) {
  if (!responses.length) return 0;

  const avgEyeContact = responses.reduce((sum, r) => sum + (r.visualMetrics?.eyeContactPct || 0), 0) / responses.length;
  const avgEngagement = responses.reduce((sum, r) => sum + (r.visualMetrics?.engagementScore || 0), 0) / responses.length;

  let baseScore = avgEyeContact * 0.5 + avgEngagement * 0.5;

  // Apply integrity/movement penalties
  const tabPenalty = (integrityMetrics.tabSwitchCount || 0) * 5; // -5 per tab switch
  const facePenalty = (integrityMetrics.faceOutOfFrameCount || 0) * 3; // -3 per face disappearance
  const movementPenalty = (integrityMetrics.excessiveMovementCount || 0) * 2; // -2 per excessive movement

  baseScore -= (tabPenalty + facePenalty + movementPenalty);

  return Math.round(Math.min(100, Math.max(0, baseScore)));
}

module.exports = {
  computeOverallScore,
  ratingFor,
  computeCommunicationScore,
  computeConfidenceScore,
  WEIGHTS,
};
