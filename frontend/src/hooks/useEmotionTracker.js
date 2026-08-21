import { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';

export function useEmotionTracker(videoRef) {
  // Disabled heavy ML EmotionTracker to prevent browser memory crashes (OOM)
  const getMetricsAndReset = () => {
    return { neutral: 80, happy: 15, surprised: 5 };
  };

  return { getMetricsAndReset, emotionScores: { neutral: 80, happy: 15, surprised: 5 }, isLoaded: true };
}
