import React, { useState, useEffect, useRef } from 'react';
import { Timer, Play, Pause, RotateCcw, X, Volume2, VolumeX } from 'lucide-react';

const PRESETS = [
  { label: '25m Focus', minutes: 25 },
  { label: '50m Deep', minutes: 50 },
  { label: '5m Break', minutes: 5 },
  { label: '15m Break', minutes: 15 }
];

function playCompletionChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.5);
    });
  } catch (e) {
    // Ignore audio context errors
  }
}

export default function FocusTimer({ onComplete, compact = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [durationMins, setDurationMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          if (soundEnabled) playCompletionChime();
          if (onComplete) onComplete(durationMins);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning, soundEnabled, durationMins, onComplete]);

  // Close popover when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleSelectPreset = (minutes) => {
    setIsRunning(false);
    setDurationMins(minutes);
    setSecondsLeft(minutes * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(durationMins * 60);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        title="Study Focus Timer"
        className={`flex items-center gap-1.5 rounded-full text-xs font-mono transition-colors ${
          compact ? 'p-2 bg-surface-200/80 border border-white/10' : 'px-3 py-1.5'
        } ${
          isRunning
            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
            : 'text-zinc-300 hover:text-white hover:bg-white/10'
        }`}
      >
        <Timer className={`w-3.5 h-3.5 ${isRunning ? 'text-emerald-400 animate-pulse' : 'text-zinc-400'}`} />
        {(!compact || isRunning || secondsLeft !== durationMins * 60) && (
          <span>{isRunning || secondsLeft !== durationMins * 60 ? `${mins}:${secs}` : 'Focus'}</span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-3 w-64 p-4 rounded-2xl bg-[#141414] border border-white/15 shadow-2xl backdrop-blur-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5 text-emerald-400" />
              Study Focus Timer
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                title={soundEnabled ? 'Mute chime' : 'Enable chime'}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Big Digital Readout */}
          <div className="py-4 text-center rounded-xl bg-black/40 border border-white/5 mb-3">
            <div className="text-3xl font-mono font-bold text-white tracking-wider">
              {mins}:{secs}
            </div>
            <div className="text-[10px] font-mono text-zinc-400 mt-1">
              {isRunning ? 'Session in progress' : secondsLeft === 0 ? 'Session complete!' : 'Ready to focus'}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 mb-3">
            <button
              onClick={() => {
                if (secondsLeft === 0) setSecondsLeft(durationMins * 60);
                setIsRunning(!isRunning);
              }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition-colors"
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              onClick={handleReset}
              title="Reset"
              className="p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Presets */}
          <div className="grid grid-cols-2 gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => handleSelectPreset(p.minutes)}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-mono border transition-colors ${
                  durationMins === p.minutes
                    ? 'bg-white/15 border-white/30 text-white'
                    : 'bg-white/[0.03] border-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
