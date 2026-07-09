import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Camera, CameraOff, Pause, Play, RotateCcw, Sparkles, TrendingUp, Activity, ScanEye, CircleAlert } from 'lucide-react';
import { createPoseAnalyzer } from '../services/poseService';
import { estimateCalories, formatTime, getTrackingLabel } from '../utils/pose';

function WorkoutPage() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [poseReady, setPoseReady] = useState(false);
  const [feedback, setFeedback] = useState('Preparing your squat analysis.');
  const [status, setStatus] = useState('Standby');
  const [angles, setAngles] = useState({ leftKneeAngle: 0, rightKneeAngle: 0, hipAngle: 0, averageKneeAngle: 0, confidence: 0.4, poseConfidence: 0.4, bodyStatus: 'body-lost', visibleCount: 0, requiredCount: 9 });
  const [reps, setReps] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [calories, setCalories] = useState(0);
  const [isInSquat, setIsInSquat] = useState(false);
  const [lastState, setLastState] = useState('standing');
  const [fps, setFps] = useState(0);
  const [poseAnalyzer, setPoseAnalyzer] = useState(null);
  const [showSummary, setShowSummary] = useState(false);
  const [detectionError, setDetectionError] = useState('');
  const [detectionStatus, setDetectionStatus] = useState('Body Not Detected');
  const [isReadyForAnalysis, setIsReadyForAnalysis] = useState(false);
  const squatPhaseRef = useRef('standing');

  useEffect(() => {
    const analyzer = createPoseAnalyzer({
      videoRef,
      canvasRef,
      onFrameUpdate: (data) => {
        setAngles(data);
        setFps((value) => (value + 1) % 60);

        const bodyDetected = data.bodyStatus === 'body-detected';
        const averageAngle = data.averageKneeAngle;

        setIsReadyForAnalysis(bodyDetected);
        if (bodyDetected) {
          setDetectionStatus('Body Detected');
          setFeedback('✅ Ready. Begin your squat when comfortable.');
        } else {
          setDetectionStatus('Body Not Detected');
          setFeedback('⚠ Please stand fully inside the guide.');
        }

        if (!bodyDetected) {
          squatPhaseRef.current = 'standing';
          setIsInSquat(false);
          setStatus('Preparing');
          return;
        }

        if (averageAngle > 165) {
          setStatus('Standing');
          if (squatPhaseRef.current === 'squatting') {
            setReps((value) => value + 1);
            setIsInSquat(false);
            setLastState('standing');
            setFeedback('✔ Rep counted.');
          }
          squatPhaseRef.current = 'standing';
        } else if (averageAngle < 110) {
          setStatus('Squatting');
          setIsInSquat(true);
          setLastState('squatting');
          squatPhaseRef.current = 'squatting';
          setFeedback('✔ Squatting');
        } else {
          setStatus('Standing');
          setFeedback('✔ Standing');
        }
      },
      onPoseReady: () => setPoseReady(true),
      onStatusChange: (status) => {
        const labelMap = {
          'body-detected': 'Body Detected',
          'move-back': 'Move Back',
          'move-forward': 'Move Forward',
          'center-yourself': 'Center Yourself',
          'body-lost': 'Body Lost',
        };
        setDetectionStatus(labelMap[status] || 'Body Not Detected');
      },
      onError: (error) => {
        setDetectionError(error?.message || 'Camera access is unavailable.');
        setFeedback('Camera permission is needed for pose analysis.');
      },
    });

    setPoseAnalyzer(analyzer);
    return () => analyzer.stop();
  }, []);

  useEffect(() => {
    if (!isCameraOn || isPaused || !isReadyForAnalysis) return;
    const interval = setInterval(() => {
      setSeconds((value) => value + 1);
      setCalories(estimateCalories(seconds + 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [isCameraOn, isPaused, seconds, isReadyForAnalysis]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!feedback || feedback.includes('Preparing') || feedback.includes('Reset complete')) return;

    const utterance = new SpeechSynthesisUtterance(feedback);
    utterance.rate = 1.04;
    utterance.pitch = 1.08;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, [feedback]);

  const startCamera = async () => {
    setDetectionError('');
    setFeedback('Starting camera and pose analysis...');
    setIsCameraOn(true);
    await poseAnalyzer?.start();
    setPoseReady(true);
  };

  const stopCamera = () => {
    poseAnalyzer?.stop();
    setIsCameraOn(false);
    setPoseReady(false);
    setFeedback('Camera paused.');
    setDetectionStatus('Body Not Detected');
  };

  const resetWorkout = () => {
    setSeconds(0);
    setCalories(0);
    setReps(0);
    setStatus('Standby');
    setFeedback('Reset complete. Start fresh.');
    setIsInSquat(false);
    setLastState('standing');
    setIsReadyForAnalysis(false);
    squatPhaseRef.current = 'standing';
  };

  const togglePause = () => {
    setIsPaused((value) => !value);
    setFeedback(isPaused ? 'Timer resumed.' : 'Timer paused.');
  };

  const openSummary = () => setShowSummary(true);

  const insights = useMemo(() => [
    { label: 'Current Knee Angle', value: `${Math.round(angles.averageKneeAngle)}°` },
    { label: 'Repetitions', value: reps },
    { label: 'Workout Timer', value: formatTime(seconds) },
    { label: 'Calories Burned', value: `${calories} kcal` },
    { label: 'Confidence', value: `${Math.round(angles.confidence * 100)}%` },
    { label: 'Pose Confidence', value: `${Math.round(angles.poseConfidence * 100)}%` },
  ], [angles.averageKneeAngle, angles.confidence, angles.poseConfidence, calories, reps, seconds]);

  const detectionTone = useMemo(() => {
    if (detectionStatus === 'Body Detected') return 'bg-emerald-500/15 text-emerald-300';
    if (detectionStatus === 'Body Lost' || detectionStatus === 'Body Not Detected') return 'bg-rose-500/15 text-rose-300';
    return 'bg-amber-500/15 text-amber-300';
  }, [detectionStatus]);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-white/10 bg-white/10 p-4 backdrop-blur-xl">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-violet-300">Squat Coach</p>
          <h2 className="text-xl font-semibold text-white">Exercise: Squat</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={startCamera} className="rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-900/25">
            <span className="flex items-center gap-2"><Camera size={16} /> Start Camera</span>
          </button>
          <button onClick={stopCamera} className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-slate-200">
            <span className="flex items-center gap-2"><CameraOff size={16} /> Stop Camera</span>
          </button>
          <button onClick={resetWorkout} className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-slate-200">
            <span className="flex items-center gap-2"><RotateCcw size={16} /> Reset Counter</span>
          </button>
          <button onClick={togglePause} className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-medium text-slate-200">
            <span className="flex items-center gap-2">{isPaused ? <Play size={16} /> : <Pause size={16} />} {isPaused ? 'Resume' : 'Pause Timer'}</span>
          </button>
          <button onClick={openSummary} className="rounded-full border border-violet-400/20 bg-violet-500/10 px-4 py-2 text-sm font-medium text-violet-100">
            <span className="flex items-center gap-2"><TrendingUp size={16} /> Summary</span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-slate-950/70 p-4 shadow-glow backdrop-blur-xl">
          <div className="relative overflow-hidden rounded-[1.5rem] border border-white/10 bg-slate-900/80">
            <video ref={videoRef} className="aspect-video w-full object-cover" playsInline muted />
            <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 aspect-video w-full" />
            {!isCameraOn && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-center text-slate-300">
                <div className="max-w-sm rounded-2xl border border-white/10 bg-white/10 px-6 py-8 backdrop-blur">
                  <Sparkles size={28} className="mx-auto text-violet-300" />
                  <p className="mt-3 text-lg font-semibold text-white">Enable your camera to begin</p>
                  <p className="mt-2 text-sm text-slate-400">The pose model will analyze your squat form right inside the browser.</p>
                </div>
              </div>
            )}
            <div className="absolute left-4 top-4 rounded-full border border-white/10 bg-slate-950/70 px-3 py-1 text-sm text-slate-300">
              {poseReady ? 'Pose ready' : 'Waiting for pose'}
            </div>
            <div className="absolute right-4 top-4 rounded-full border border-white/10 bg-slate-950/70 px-3 py-1 text-sm text-slate-300">
              FPS {fps}
            </div>
            <div className="absolute left-4 top-16 flex gap-2">
              <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/80 px-3 py-2 backdrop-blur">
                <p className="text-[10px] uppercase tracking-[0.28em] text-slate-500">Reps</p>
                <p className="text-lg font-semibold text-white">{reps}</p>
              </div>
              <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/80 px-3 py-2 backdrop-blur">
                <p className="text-[10px] uppercase tracking-[0.28em] text-slate-500">Timer</p>
                <p className="text-lg font-semibold text-white">{formatTime(seconds)}</p>
              </div>
              <div className="rounded-[1.1rem] border border-white/10 bg-slate-950/80 px-3 py-2 backdrop-blur">
                <p className="text-[10px] uppercase tracking-[0.28em] text-slate-500">Mode</p>
                <p className="text-lg font-semibold text-white">{status}</p>
              </div>
            </div>
            <div className="absolute bottom-4 left-4 rounded-[1.25rem] border border-white/10 bg-slate-950/80 p-3 backdrop-blur">
              <div className="flex items-center gap-2 text-sm">
                <ScanEye size={16} className="text-violet-300" />
                <span className="font-semibold text-white">AI Status</span>
              </div>
              <div className={`mt-2 rounded-full px-3 py-1 text-sm ${detectionTone}`}>
                {detectionStatus}
              </div>
              <div className="mt-2 text-sm text-slate-400">
                Detection {Math.round(angles.poseConfidence * 100)}% • {getTrackingLabel(angles.poseConfidence)}
              </div>
            </div>
            <div className="absolute bottom-4 right-4 rounded-[1.25rem] border border-white/10 bg-slate-950/80 p-3 backdrop-blur">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <CircleAlert size={16} className="text-amber-300" />
                <span>Full body guide</span>
              </div>
              <p className="mt-2 max-w-[180px] text-sm text-slate-400">Stand inside the guide and keep your whole body visible before analysis begins.</p>
            </div>
          </div>
        </motion.section>

        <motion.aside initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-4">
          <div className="rounded-[1.7rem] border border-white/10 bg-white/10 p-5 shadow-glow backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Workout Information</h3>
              <div className={`rounded-full px-3 py-1 text-sm ${isReadyForAnalysis ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                {isReadyForAnalysis ? 'Ready' : 'Waiting'}
              </div>
            </div>
            <div className="mt-5 grid gap-3">
              {insights.map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/10 bg-slate-950/60 p-3">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{item.label}</p>
                  <p className="mt-1 text-xl font-semibold text-white">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[1.7rem] border border-white/10 bg-gradient-to-br from-violet-500/15 to-fuchsia-500/10 p-5 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-violet-200">
              <Activity size={18} /> <p className="text-sm font-semibold">Performance</p>
            </div>
            <div className="mt-4 h-2 rounded-full bg-white/10">
              <div className="h-2 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500" style={{ width: `${Math.max(12, Math.min(100, angles.confidence * 100))}%` }} />
            </div>
            <p className="mt-3 text-sm text-slate-300">{isReadyForAnalysis ? 'Squat analysis is now enabled for this session.' : 'Your body must be fully visible before squat analysis begins.'}</p>
          </div>
        </motion.aside>
      </div>

      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] border border-white/10 bg-white/10 p-5 shadow-glow backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-violet-300">Live feedback</p>
            <h3 className="text-xl font-semibold text-white">Real-time squat cues</h3>
          </div>
          <div className="rounded-full border border-white/10 bg-slate-950/60 px-3 py-1 text-sm text-slate-300">
            {feedback}
          </div>
        </div>
        {detectionError && (
          <div className="mt-4 rounded-2xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-200">
            {detectionError}
          </div>
        )}
        <div className="mt-5 grid gap-3 md:grid-cols-4">
          {[
            { message: '✔ Great Squat', tone: 'text-emerald-300' },
            { message: '✔ Keep Going', tone: 'text-emerald-300' },
            { message: '⚠ Bend Lower', tone: 'text-amber-300' },
            { message: '⚠ Straighten Your Back', tone: 'text-amber-300' },
          ].map((item) => (
            <div key={item.message} className="rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-sm text-slate-200">
              <span className={item.tone}>{item.message}</span>
            </div>
          ))}
        </div>
      </motion.section>

      {showSummary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md rounded-[2rem] border border-white/10 bg-slate-900/90 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-violet-300">Workout summary</p>
                <h3 className="text-xl font-semibold text-white">Session recap</h3>
              </div>
              <button onClick={() => setShowSummary(false)} className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm text-slate-200">Close</button>
            </div>
            <div className="mt-5 grid gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                <p className="text-sm text-slate-400">Repetitions</p>
                <p className="text-2xl font-semibold text-white">{reps}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                <p className="text-sm text-slate-400">Duration</p>
                <p className="text-2xl font-semibold text-white">{formatTime(seconds)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
                <p className="text-sm text-slate-400">Calories</p>
                <p className="text-2xl font-semibold text-white">{calories} kcal</p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default WorkoutPage;
