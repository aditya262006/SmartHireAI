import { useEffect, useRef, useState } from 'react';
import { FaceMesh } from '@mediapipe/face_mesh';

// Tracks eye contact, engagement, face presence, and excessive movement.
export function useFaceTracker(videoRef) {
  const [metrics, setMetrics] = useState({
    eyeContactPct: 0,
    engagementScore: 0,
  });
  
  const [warnings, setWarnings] = useState({
    faceOutOfFrame: false,
    excessiveMovement: false
  });

  const trackingData = useRef({ 
    totalFrames: 0, 
    eyeContactFrames: 0, 
    engagedFrames: 0,
    faceOutOfFrameCount: 0,
    excessiveMovementCount: 0
  });

  const lastNosePosition = useRef(null);

  useEffect(() => {
    if (!videoRef.current) return;

    let faceMesh = new FaceMesh({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
    });

    faceMesh.setOptions({
      maxNumFaces: 1,
      refineLandmarks: true, 
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    faceMesh.onResults((results) => {
      trackingData.current.totalFrames++;
      
      if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
        setWarnings(prev => ({ ...prev, faceOutOfFrame: false }));
        const landmarks = results.multiFaceLandmarks[0];
        trackingData.current.engagedFrames++;
        
        const nose = landmarks[1];
        const leftCheek = landmarks[234];
        const rightCheek = landmarks[454];

        if (nose && leftCheek && rightCheek) {
          const faceWidth = Math.abs(rightCheek.x - leftCheek.x);
          const noseOffset = Math.abs(nose.x - (leftCheek.x + faceWidth / 2));
          
          if (noseOffset < faceWidth * 0.15) {
            trackingData.current.eyeContactFrames++;
          }

          // Movement detection
          if (lastNosePosition.current) {
            const dx = nose.x - lastNosePosition.current.x;
            const dy = nose.y - lastNosePosition.current.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // If movement is very large between frames, flag it
            if (distance > 0.1) {
              trackingData.current.excessiveMovementCount++;
              setWarnings(prev => ({ ...prev, excessiveMovement: true }));
              setTimeout(() => setWarnings(prev => ({ ...prev, excessiveMovement: false })), 2000);
            }
          }
          lastNosePosition.current = { x: nose.x, y: nose.y };
        }
      } else {
        // Face missing
        setWarnings(prev => ({ ...prev, faceOutOfFrame: true }));
        trackingData.current.faceOutOfFrameCount++;
        lastNosePosition.current = null;
      }
    });

    let animationFrameId;
    const processFrame = async () => {
      if (videoRef.current && videoRef.current.videoWidth > 0 && !videoRef.current.paused) {
        await faceMesh.send({ image: videoRef.current });
      }
      animationFrameId = requestAnimationFrame(processFrame);
    };

    videoRef.current.addEventListener('loadeddata', () => {
      processFrame();
    });

    return () => {
      cancelAnimationFrame(animationFrameId);
      faceMesh.close();
    };
  }, [videoRef]);

  const getMetricsAndReset = () => {
    const { totalFrames, eyeContactFrames, engagedFrames, faceOutOfFrameCount, excessiveMovementCount } = trackingData.current;
    
    const eyeContactPct = totalFrames > 0 ? Math.round((eyeContactFrames / totalFrames) * 100) : 0;
    const engagementScore = totalFrames > 0 ? Math.round((engagedFrames / totalFrames) * 100) : 0;
    
    setMetrics({ eyeContactPct, engagementScore });
    
    // Reset for next question
    trackingData.current = { 
      totalFrames: 0, 
      eyeContactFrames: 0, 
      engagedFrames: 0,
      faceOutOfFrameCount: 0,
      excessiveMovementCount: 0
    };
    
    return { 
      eyeContactPct, 
      engagementScore,
      faceOutOfFrame: faceOutOfFrameCount > 30 ? 1 : 0, // Approx 1 second of missing face = 1 violation
      excessiveMovement: excessiveMovementCount > 5 ? 1 : 0 
    };
  };

  return { getMetricsAndReset, metrics, warnings };
}
