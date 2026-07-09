import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, TimerReset, Sparkles, PlayCircle, Swords, Target, ScanEye } from 'lucide-react';
import { createPoseAnalyzer } from '../services/poseService';
import { addLeaderboardEntry } from '../utils/leaderboard';

const missions = [
  { id: 'sprint', title: 'Solo Sprint', description: 'Do as many squats as you can in 60 seconds.', target: 60, goal: 'Beat the clock', reward: 'Rank up fast' },
  { id: 'endurance', title: 'Endurance Push', description: 'Complete 20 squats in 90 seconds.', target: 90, goal: '20 squats', reward: 'Elite streak' },
];

function MissionPage() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const squatPhaseRef = useRef('standing');
  const squatCycleRef = useRef(false);
  const countdownRef = useRef(false);
  const isRunningRef = useRef(false);
  const [selectedMode, setSelectedMode] = useState('sprint');
  const [playerName, setPlayerName] = useState('You');
  const [reps, setReps] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isRunning, setIsRunning] = useState(false);
  const [hasFinished, setHasFinished] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [poseReady, setPoseReady] = useState(false);
  const [poseAnalyzer, setPoseAnalyzer] = useState(null);
  const [permissionError, setPermissionError] = useState('');
  const [showFocusMode, setShowFocusMode] = useState(false);
  const [angles, setAngles] = useState({ averageKneeAngle: 0, poseConfidence: 0.4, bodyStatus: 'body-lost' });
  const [detectionStatus, setDetectionStatus] = useState('Body Not Detected');
  const [fps, setFps] = useState(0);

  const mission = useMemo(() => missions.find((item) => item.id === selectedMode) || missions[0], [selectedMode]);

  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    const analyzer = createPoseAnalyzer({
      videoRef,
      canvasRef,
      onFrameUpdate: (data) => {
        setAngles(data);
        setFps((value) => (value + 1) % 60);
        const bodyDetected = data.bodyStatus === 'body-detected';
        const averageAngle = data.averageKneeAngle;

        if (!bodyDetected) {
          setDetectionStatus('Body Not Detected');
          return;
        }

        if (averageAngle > 165) {
          setDetectionStatus('Standing');
          if (isRunningRef.current && squatCycleRef.current) {
            setReps((value) => value + 1);
          }
          squatCycleRef.current = false;
          squatPhaseRef.current = 'standing';
        } else if (averageAngle < 110) {
          setDetectionStatus('Squatting');
          squatCycleRef.current = true;
          squatPhaseRef.current = 'squatting';
        } else {
          setDetectionStatus('Standing');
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
          'camera-lost': 'Camera Lost',
        };
        setDetectionStatus(labelMap[status] || 'Body Not Detected');
      },
      onError: (err) => {
        // Surface permission errors and guidance to the UI
        if (err && err.name === 'NotAllowedError') {
          setPermissionError('Camera permission denied. Allow camera access in your browser settings.');
          setDetectionStatus('Permission denied');
        } else {
          setPermissionError(String(err || 'Camera error'));
          setDetectionStatus('Camera error');
        }
      },
    });

    setPoseAnalyzer(analyzer);
    return () => analyzer.stop();
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
      return () => window.clearTimeout(timer);
    }
  }, [countdown]);

  useEffect(() => {
    if (!countdownRef.current) return;
    if (countdown === 0 && !isRunning && !hasFinished) {
      countdownRef.current = false;
      setIsRunning(true);
      setDetectionStatus('Mission Live');
    }
  }, [countdown, isRunning, hasFinished]);

  useEffect(() => {
    if (!showFocusMode || !isCameraOn || !poseAnalyzer) return;

    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      const videoEl = videoRef.current;
      if (!videoEl || cancelled) return;

      try {
        videoEl.muted = true;
        videoEl.setAttribute('playsinline', 'true');
        videoEl.setAttribute('autoplay', '');
      } catch {
        // ignore
      }

      void (async () => {
        try {
          await poseAnalyzer.start();
          if (!cancelled) {
            setPoseReady(true);
          }
        } catch (err) {
          if (!cancelled) {
            setPermissionError(String(err || 'Camera failed to start'));
          }
        }
      })();
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [showFocusMode, isCameraOn, poseAnalyzer]);

  useEffect(() => {
    if (!isRunning) return;
    if (timeLeft <= 0) {
      setIsRunning(false);
      setHasFinished(true);
      const nextEntry = { name: playerName || 'You', reps, time: mission.target, mode: mission.title };
      void addLeaderboardEntry(selectedMode, nextEntry);
      return;
    }

    const interval = window.setInterval(() => setTimeLeft((value) => value - 1), 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, timeLeft, mission.target, playerName, reps, selectedMode]);

  const startMission = async () => {
    setTimeLeft(mission.target);
    setReps(0);
    setHasFinished(false);
    setShowFocusMode(true);
    setIsRunning(false);
    squatPhaseRef.current = 'standing';
    squatCycleRef.current = false;
    setCountdown(5);
    countdownRef.current = true;
    setIsCameraOn(true);
    setDetectionStatus('Get Ready');
    setPermissionError('');
    if (!poseAnalyzer) {
      return;
    }
  };

  const stopMission = () => {
    poseAnalyzer?.stop();
    setIsCameraOn(false);
    setPoseReady(false);
    setDetectionStatus('Body Not Detected');
    setIsRunning(false);
    setShowFocusMode(false);
    setHasFinished(false);
    squatPhaseRef.current = 'standing';
    squatCycleRef.current = false;
    setCountdown(0);
    countdownRef.current = false;
  };

  const returnToOverview = () => {
    stopMission();
  };

  const focusInstruction = countdown > 0
    ? `Get ready — the mission starts in ${countdown}s`
    : !poseReady
      ? 'Position yourself in frame and keep your whole body visible.'
      : detectionStatus === 'Squatting'
        ? 'Great squat! Stand back up smoothly and repeat.'
        : detectionStatus === 'Standing'
          ? 'Stand tall, then squat down smoothly and rise again.'
          : 'Keep your whole body in frame and follow the guide.';

  if (showFocusMode && !hasFinished) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-6xl flex-col justify-center px-4 py-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/80 shadow-glow backdrop-blur-xl">
          <div className="flex flex-col gap-4 border-b border-white/10 p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.35em] text-violet-300">Focus mode</p>
              <h1 className="mt-2 text-2xl font-semibold text-white">{mission.title}</h1>
              <p className="mt-2 text-sm text-slate-400">Only the camera and squat guide stay on screen while you train.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm text-slate-200">{timeLeft}s left</div>
              <div className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm text-slate-200">{countdown > 0 ? `Starting in ${countdown}s` : isRunning ? 'Mission live' : 'Ready'}</div>
              <button onClick={stopMission} className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm font-semibold text-slate-200">End session</button>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            <div className="relative overflow-hidden rounded-[1.5rem] border border-white/10 bg-slate-900/90">
              <video ref={videoRef} autoPlay muted playsInline className="h-[62vh] min-h-[320px] w-full object-cover" />
              <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 hidden" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent" />
              <div className="absolute left-3 top-3 rounded-full border border-white/10 bg-slate-950/70 px-3 py-1 text-sm text-slate-200">{detectionStatus}</div>
              <div className="absolute bottom-4 left-4 right-4 rounded-[1.2rem] border border-white/10 bg-slate-950/70 p-4 backdrop-blur">
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-violet-300">Squat guide</p>
                <p className="mt-1 text-sm text-slate-200">{focusInstruction}</p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-[1.2rem] border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Reps</p>
                <p className="mt-2 text-xl font-semibold text-white">{reps}</p>
              </div>
              <div className="rounded-[1.2rem] border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Camera</p>
                <p className="mt-2 text-xl font-semibold text-white">{poseReady ? 'Live' : 'Waiting'}</p>
              </div>
              <div className="rounded-[1.2rem] border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Detection</p>
                <p className="mt-2 text-xl font-semibold text-white">{Math.round(angles.poseConfidence * 100)}%</p>
              </div>
            </div>

            {permissionError && (
              <div className="mt-4 rounded-[1rem] border border-rose-400/20 bg-rose-500/5 p-3 text-sm text-rose-200">
                <strong>Camera error:</strong> {permissionError}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (hasFinished) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-4xl items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="w-full rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-glow backdrop-blur-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.35em] text-violet-300">Mission complete</p>
          <h1 className="mt-3 text-3xl font-semibold text-white">{mission.title}</h1>
          <p className="mt-2 text-slate-400">Your squat challenge is finished. Here’s the result.</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-[1.2rem] border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Reps</p>
              <p className="mt-2 text-2xl font-semibold text-white">{reps}</p>
            </div>
            <div className="rounded-[1.2rem] border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Time</p>
              <p className="mt-2 text-2xl font-semibold text-white">{mission.target}s</p>
            </div>
            <div className="rounded-[1.2rem] border border-white/10 bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Player</p>
              <p className="mt-2 text-2xl font-semibold text-white">{playerName || 'You'}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={startMission} className="rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white">Try again</button>
            <button onClick={returnToOverview} className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-semibold text-slate-200">Back to overview</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-[2rem] border border-white/10 bg-white/10 p-8 shadow-glow backdrop-blur-2xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.35em] text-violet-300">Mission mode</p>
            <h1 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">Turn squats into a game.</h1>
            <p className="mt-3 max-w-2xl text-lg text-slate-300">Choose a challenge, race the clock, and climb the leaderboard with live squat reps and timed missions.</p>
          </div>
          <div className="rounded-[1.3rem] border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm text-violet-100">
            <div className="flex items-center gap-2"><Trophy size={16} /> Ranked fitness mode</div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-[2rem] border border-white/10 bg-slate-950/70 p-6 shadow-glow backdrop-blur-xl">
          <div className="grid gap-3 md:grid-cols-3">
            {missions.map((item) => (
              <button key={item.id} onClick={() => setSelectedMode(item.id)} className={`rounded-[1.2rem] border p-4 text-left transition ${selectedMode === item.id ? 'border-violet-400/40 bg-violet-500/10 text-white' : 'border-white/10 bg-white/5 text-slate-300'}`}>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {item.id === 'duel' ? <Swords size={16} /> : item.id === 'endurance' ? <Target size={16} /> : <PlayCircle size={16} />} {item.title}
                </div>
                <p className="mt-2 text-sm text-slate-400">{item.description}</p>
              </button>
            ))}
          </div>

          <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.3em] text-violet-300">Current mission</p>
                <h2 className="mt-2 text-2xl font-semibold text-white">{mission.title}</h2>
                <p className="mt-2 text-slate-300">{mission.description}</p>
              </div>
              <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/60 px-4 py-3 text-sm text-slate-300">
                <div className="flex items-center gap-2"><Sparkles size={16} className="text-amber-300" /> {mission.reward}</div>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Goal</p>
                <p className="mt-2 text-xl font-semibold text-white">{mission.goal}</p>
              </div>
              <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Time</p>
                <p className="mt-2 text-xl font-semibold text-white">{mission.target}s</p>
              </div>
              <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/60 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Score</p>
                <p className="mt-2 text-xl font-semibold text-white">{reps} reps</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <input value={playerName} onChange={(event) => setPlayerName(event.target.value)} className="rounded-full border border-white/10 bg-slate-950/70 px-4 py-2 text-sm text-white outline-none" placeholder="Your name" />
              <button onClick={startMission} className="rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white">Start Mission</button>
              <button onClick={stopMission} className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm font-semibold text-slate-200">Stop</button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-slate-300">
                <div className="flex items-center gap-2"><TimerReset size={16} className="text-violet-300" /> {timeLeft}s left</div>
              </div>
              <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-slate-300">
                {countdown > 0 ? `Starting in ${countdown}s` : isRunning ? 'Mission live' : hasFinished ? 'Mission complete' : 'Ready to start'}
              </div>
            </div>

            <div className="mt-6 rounded-[1.5rem] border border-white/10 bg-slate-950/70 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.3em] text-violet-300">Camera mission</p>
                  <p className="mt-1 text-sm text-slate-400">The timer begins after a 5-second countdown, and your first squat counts cleanly once the mission starts.</p>
                </div>
                <div className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm text-slate-200">FPS {fps}</div>
              </div>
              <div className="mt-4 overflow-hidden rounded-[1.25rem] border border-white/10 bg-slate-900/80">
                <video ref={videoRef} autoPlay muted playsInline className="w-full h-56 sm:h-auto object-cover" />
                <canvas ref={canvasRef} className="pointer-events-none absolute hidden" />
              </div>
              {permissionError && (
                <div className="mt-3 rounded-[1rem] border border-rose-400/20 bg-rose-500/5 p-3 text-sm text-rose-200">
                  <strong>Camera error:</strong> {permissionError}
                  <div className="mt-1 text-xs text-slate-400">If you denied permission, open your browser settings and allow camera access for this site, then press Start Mission again.</div>
                </div>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <div className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm text-slate-200">
                  <span className="flex items-center gap-2"><ScanEye size={14} className="text-violet-300" /> {detectionStatus}</span>
                </div>
                <div className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm text-slate-200">
                  {poseReady ? (detectionStatus === 'Camera Lost' ? 'Reconnecting camera' : 'Pose ready') : 'Camera idle'}
                </div>
                <div className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm text-slate-200">
                  {Math.round(angles.poseConfidence * 100)}% detection
                </div>
              </div>
            </div>
          </div>
        </section>

        <aside className="rounded-[2rem] border border-white/10 bg-white/10 p-6 shadow-glow backdrop-blur-xl">
          <div className="flex items-center gap-2 text-violet-200">
            <Trophy size={18} /> <h3 className="text-xl font-semibold text-white">Mission focus</h3>
          </div>
          <div className="mt-5 space-y-3 text-sm text-slate-300">
            <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/60 p-4">
              <p className="font-semibold text-white">Why this is simpler</p>
              <p className="mt-2">The challenge screen now stays focused on your live mission, while the leaderboard lives in its own dedicated page for quick review.</p>
            </div>
            <div className="rounded-[1.2rem] border border-white/10 bg-slate-950/60 p-4">
              <p className="font-semibold text-white">How results work</p>
              <p className="mt-2">When you finish a mission, your score is saved to the leaderboard for that specific mode.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default MissionPage;
