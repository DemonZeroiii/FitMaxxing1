import { Pose } from '@mediapipe/pose';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import { POSE_LANDMARKS, calculateAngle, average, clamp } from '../utils/pose';

function isLandmarkVisible(landmark) {
  return !!landmark && landmark.visibility > 0.2;
}

function getLandmarkConfidence(landmark) {
  return landmark && typeof landmark.visibility === 'number' ? landmark.visibility : 0;
}

function smoothLandmark(previous, current) {
  if (!previous || !current) return current;
  return {
    x: previous.x * 0.3 + current.x * 0.7,
    y: previous.y * 0.3 + current.y * 0.7,
    z: previous.z * 0.3 + current.z * 0.7,
    visibility: Math.max(previous.visibility || 0, current.visibility || 0),
  };
}

export function createPoseAnalyzer({ videoRef, canvasRef, onFrameUpdate, onPoseReady, onStatusChange, onError }) {
  let pose;
  let stream;
  let isRunning = false;
  let lastFrame = 0;
  let activeLandmarks = null;
  let lostFrames = 0;
  let lastStatus = 'idle';
  let reconnectTimer = null;

  const drawCanvas = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const { videoWidth, videoHeight } = video;
    if (!videoWidth || !videoHeight) return;

    canvas.width = videoWidth;
    canvas.height = videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
    ctx.restore();
  };

  const drawGuide = (ctx, width, height) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(width * 0.2, height * 0.15, width * 0.6, height * 0.7, 26);
    ctx.stroke();

    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(width * 0.5, height * 0.18);
    ctx.lineTo(width * 0.5, height * 0.82);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.3, width * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const updateStatus = (status) => {
    if (status !== lastStatus) {
      lastStatus = status;
      if (onStatusChange) onStatusChange(status);
    }
  };

  const reportCameraLoss = () => {
    if (!isRunning) return;
    updateStatus('camera-lost');
    if (onFrameUpdate) {
      onFrameUpdate({
        leftKneeAngle: 0,
        rightKneeAngle: 0,
        hipAngle: 0,
        averageKneeAngle: 90,
        confidence: 0,
        poseConfidence: 0,
        landmarks: activeLandmarks || [],
        bodyStatus: 'camera-lost',
        visibleCount: 0,
        requiredCount: 0,
      });
    }
  };

  const reconnectCamera = async () => {
    if (!isRunning) return;

    clearTimeout(reconnectTimer);
    reconnectTimer = null;

    if (stream) {
      try {
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        // ignore cleanup errors
      }
    }
    if (pose) {
      try {
        pose.close();
      } catch {
        // ignore cleanup errors
      }
    }

    const video = videoRef.current;
    if (video?.srcObject) {
      video.srcObject.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    }

    isRunning = false;
    try {
      await start();
    } catch {
      // reconnect failures are handled by the caller
    }
  };

  const onResults = (results) => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    drawCanvas();
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
    ctx.restore();
    drawGuide(ctx, canvas.width, canvas.height);

    if (!results.poseLandmarks) {
      lostFrames += 1;
      if (lostFrames > 8) {
        updateStatus('body-lost');
      }
      return;
    }

    lostFrames = 0;
    const landmarks = results.poseLandmarks.map((landmark, index) => {
      if (activeLandmarks && activeLandmarks[index]) {
        return smoothLandmark(activeLandmarks[index], landmark);
      }
      return landmark;
    });
    activeLandmarks = landmarks;

    const requiredLandmarks = [
      landmarks[POSE_LANDMARKS.NOSE],
      landmarks[POSE_LANDMARKS.LEFT_SHOULDER],
      landmarks[POSE_LANDMARKS.RIGHT_SHOULDER],
      landmarks[POSE_LANDMARKS.LEFT_HIP],
      landmarks[POSE_LANDMARKS.RIGHT_HIP],
      landmarks[POSE_LANDMARKS.LEFT_KNEE],
      landmarks[POSE_LANDMARKS.RIGHT_KNEE],
      landmarks[POSE_LANDMARKS.LEFT_ANKLE],
      landmarks[POSE_LANDMARKS.RIGHT_ANKLE],
    ];

    const visibleCount = requiredLandmarks.filter(isLandmarkVisible).length;
    const confidenceScores = requiredLandmarks.map(getLandmarkConfidence);
    const averageConfidence = average(confidenceScores);

    let poseStatus = 'body-detected';
    if (visibleCount < requiredLandmarks.length || averageConfidence < 0.5) {
      poseStatus = 'body-lost';
    } else if (averageConfidence < 0.7) {
      poseStatus = 'move-back';
    } else if (averageConfidence < 0.85) {
      poseStatus = 'center-yourself';
    }

    updateStatus(poseStatus);

    drawConnectors(ctx, landmarks, Pose.POSE_CONNECTIONS, { color: '#ffffff', lineWidth: 2 });
    drawLandmarks(ctx, landmarks, { color: '#7c3aed', lineWidth: 1, radius: 3 });

    const leftKneeAngle = calculateAngle(landmarks[POSE_LANDMARKS.LEFT_HIP], landmarks[POSE_LANDMARKS.LEFT_KNEE], landmarks[POSE_LANDMARKS.LEFT_ANKLE]);
    const rightKneeAngle = calculateAngle(landmarks[POSE_LANDMARKS.RIGHT_HIP], landmarks[POSE_LANDMARKS.RIGHT_KNEE], landmarks[POSE_LANDMARKS.RIGHT_ANKLE]);
    const hipAngle = calculateAngle(landmarks[POSE_LANDMARKS.LEFT_SHOULDER], landmarks[POSE_LANDMARKS.LEFT_HIP], landmarks[POSE_LANDMARKS.LEFT_KNEE]);
    const averageKneeAngle = average([leftKneeAngle, rightKneeAngle]);

    const smoothed = clamp(averageKneeAngle, 0, 180);
    const normalizedConfidence = clamp(1 - Math.abs(90 - smoothed) / 180, 0.1, 0.99);
    const bodyConfidence = clamp(averageConfidence, 0.1, 0.99);

    onFrameUpdate({
      leftKneeAngle,
      rightKneeAngle,
      hipAngle,
      averageKneeAngle: smoothed,
      confidence: normalizedConfidence,
      poseConfidence: bodyConfidence,
      landmarks,
      bodyStatus: poseStatus,
      visibleCount,
      requiredCount: requiredLandmarks.length,
    });

    if (onPoseReady) onPoseReady(true);
  };

  const start = async () => {
    const video = videoRef.current;
    if (!video || isRunning) return;

    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      if (onError) onError(new Error('Camera requires a secure HTTPS context.'));
      return;
    }

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }

    isRunning = true;
    clearTimeout(reconnectTimer);
    reconnectTimer = null;

    pose = new Pose({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    });

    pose.setOptions({
      modelComplexity: 2,
      smoothLandmarks: true,
      enableSegmentation: false,
      smoothSegmentation: false,
      minDetectionConfidence: 0.8,
      minTrackingConfidence: 0.8,
    });

    pose.onResults(onResults);

    const handleVideoIssue = () => {
      if (!isRunning) return;
      reportCameraLoss();
      if (!reconnectTimer) {
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null;
          void reconnectCamera();
        }, 1800);
      }
    };

    video.addEventListener('stalled', handleVideoIssue);
    video.addEventListener('error', handleVideoIssue);

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      video.srcObject = stream;
      video.muted = true;
      video.setAttribute('playsinline', 'true');
      video.setAttribute('autoplay', 'true');
      video.load();
      await video.play();

      const processFrame = async () => {
        if (!isRunning || !pose || !video.videoWidth || !video.videoHeight) {
          return;
        }
        if (Date.now() - lastFrame > 120) {
          await pose.send({ image: video });
          lastFrame = Date.now();
        }
        requestAnimationFrame(processFrame);
      };

      requestAnimationFrame(processFrame);
    } catch (error) {
      isRunning = false;
      if (onError) onError(error);
    }
  };

  const stop = () => {
    isRunning = false;
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
    if (pose) {
      pose.close();
    }
    const video = videoRef.current;
    if (video) {
      video.removeEventListener('stalled', reportCameraLoss);
      video.removeEventListener('error', reportCameraLoss);
    }
    if (video?.srcObject) {
      video.srcObject.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    }
    if (video) {
      video.pause();
      video.removeAttribute('src');
    }
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
  };

  return { start, stop };
}
