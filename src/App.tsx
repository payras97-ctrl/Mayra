/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { 
  Power, 
  HelpCircle, 
  AlertCircle, 
  Sparkles, 
  Radio, 
  Mic, 
  Volume2, 
  X,
  Info
} from 'lucide-react';
import { useLiveSession } from './hooks/useLiveSession';
import { SassyVisualizer } from './components/SassyVisualizer';
import { WebsiteOpener } from './components/WebsiteOpener';

export default function App() {
  const {
    state,
    errorMsg,
    transcription,
    websiteAction,
    startSession,
    stopSession,
    closeWebsiteAction
  } = useLiveSession();

  const [showInfo, setShowInfo] = useState<boolean>(false);

  // Helper mock/real sassy status text based on current state
  const getSassyStatus = () => {
    switch (state) {
      case 'disconnected':
        return 'Roxy is off-duty. Wake her up, handsome.';
      case 'connecting':
        return 'Roxy is freshening up. Hold your horses...';
      case 'idle':
        return 'Roxy is all ears. Speak up, babe.';
      case 'listening':
        return 'Ooh, whisper that in my ear again...';
      case 'speaking':
        return 'Roxy is speaking... listen closely.';
      case 'error':
        return 'Roxy got flustered. Try again...';
      default:
        return 'Roxy AI';
    }
  };

  // Get matching glow ring classes for the power/mic orb button
  const getOrbButtonClasses = () => {
    switch (state) {
      case 'disconnected':
        return 'bg-zinc-900 border-zinc-700/50 hover:border-pink-500/50 hover:bg-zinc-800/80 text-zinc-400 hover:text-pink-400 shadow-[0_0_20px_rgba(0,0,0,0.5)]';
      case 'connecting':
        return 'bg-zinc-900 border-cyan-500/40 text-cyan-400 animate-pulse shadow-[0_0_30px_rgba(6,182,212,0.3)] cursor-wait';
      case 'idle':
        return 'bg-gradient-to-r from-pink-500 to-rose-600 border-pink-400 text-white animate-pulse-slow shadow-[0_0_40px_rgba(236,72,153,0.4)] hover:scale-105';
      case 'listening':
        return 'bg-zinc-900 border-magenta-500 text-pink-400 animate-pulse-ring shadow-[0_0_50px_rgba(236,72,153,0.5)] hover:scale-105';
      case 'speaking':
        return 'bg-gradient-to-r from-rose-500 to-pink-500 border-pink-300 text-white shadow-[0_0_50px_rgba(244,63,94,0.6)] animate-bounce hover:scale-105';
      case 'error':
        return 'bg-zinc-900 border-rose-500 text-rose-500 shadow-[0_0_30px_rgba(239,68,68,0.3)] hover:bg-zinc-800';
    }
  };

  const handleOrbClick = () => {
    if (state === 'disconnected' || state === 'error') {
      startSession();
    } else {
      stopSession();
    }
  };

  return (
    <div className="w-screen h-screen min-h-screen bg-[#07080b] text-zinc-100 flex flex-col justify-between items-center relative overflow-hidden select-none font-sans">
      
      {/* Dynamic Futuristic Overlay Grid and Scanline */}
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff04_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none z-0" />
      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-pink-500/20 to-transparent animate-scanline pointer-events-none z-0" />

      {/* HEADER SECTION */}
      <header className="w-full max-w-lg mx-auto flex items-center justify-between px-6 py-6 relative z-10">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-pink-500 shadow-[0_0_8px_#ec4899] animate-pulse" />
          <h1 className="font-display text-xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-rose-300 to-cyan-300">
            ROXY AI
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {/* Sassy indicator badge */}
          <span className="font-mono text-[9px] px-2.5 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-400/90 tracking-widest uppercase">
            {state === 'disconnected' ? 'COZY MODE' : 'VAD ACTIVE'}
          </span>

          <button 
            onClick={() => setShowInfo(true)}
            aria-label="How to chat"
            className="text-zinc-500 hover:text-pink-400 transition-colors p-1.5 hover:bg-zinc-900Secondary border border-transparent hover:border-zinc-800 rounded-xl"
          >
            <HelpCircle size={18} />
          </button>
        </div>
      </header>

      {/* CENTRAL VISUALIZER BOARD */}
      <main className="w-full flex-1 max-w-lg mx-auto flex flex-col items-center justify-center px-6 relative z-10">
        
        {/* Animated Visualization Sphere */}
        <div className="w-72 h-72 md:w-80 md:h-80 relative flex items-center justify-center">
          <SassyVisualizer state={state} />

          {/* Central Interactive Controller Ring */}
          <button
            onClick={handleOrbClick}
            className={`absolute w-24 h-24 rounded-full border-2 flex flex-col items-center justify-center transition-all duration-300 z-20 outline-none select-none active:scale-95 cursor-pointer ${getOrbButtonClasses()}`}
            id="mic-controller"
          >
            {state === 'disconnected' || state === 'error' ? (
              <Power size={32} strokeWidth={2.5} />
            ) : state === 'connecting' ? (
              <Radio size={32} className="animate-spin" strokeWidth={2.5} />
            ) : state === 'speaking' ? (
              <Volume2 size={32} strokeWidth={2.5} />
            ) : (
              <Mic size={32} className="animate-pulse" strokeWidth={2.5} />
            )}
          </button>
        </div>

        {/* Dynamic Sassy Captions / Transcription Subtitles */}
        <div className="w-full max-w-md mt-6 text-center transition-all duration-500">
          <p className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest min-h-4">
            {getSassyStatus()}
          </p>

          <div className="mt-3 min-h-[72px] flex items-center justify-center px-4">
            {errorMsg ? (
              <div className="flex items-center gap-2 text-rose-400 bg-rose-950/20 border border-rose-500/30 rounded-2xl px-4 py-3 text-xs w-full justify-center animate-fade-in animate-float">
                <AlertCircle size={14} className="shrink-0" />
                <span className="font-sans leading-relaxed text-center">{errorMsg}</span>
              </div>
            ) : (
              <div 
                className={`w-full bg-zinc-900/40 backdrop-blur-md rounded-2xl border transition-all duration-300 p-4 min-h-[64px] flex items-center justify-center ${
                  state === 'disconnected' 
                    ? 'border-zinc-800/20 text-zinc-500 italic text-xs' 
                    : 'border-pink-500/15 text-zinc-200 text-sm font-sans'
                }`}
              >
                <p className="leading-relaxed select-text">
                  {transcription || (state === 'disconnected' 
                    ? "Roxy is asleep. Wake her up by tapping the core, handsomer." 
                    : "No transcripts yet. Go ahead, speak up!")}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* FOOTER STATS PANEL */}
      <footer className="w-full max-w-lg mx-auto py-6 px-6 relative z-10 flex flex-col items-center text-center">
        
        {/* State description metadata */}
        <div className="flex items-center gap-6 justify-center text-[10px] font-mono text-zinc-600 border-t border-zinc-900 pt-4 w-full">
          <div className="flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-cyan-400" />
            <span>MIC: 16KHZ PCM16</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-pink-500" />
            <span>ROXY: 24KHZ SPEECH</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-emerald-500" />
            <span>LATENCY: SECURE WS</span>
          </div>
        </div>

        <p className="font-sans text-[10px] text-zinc-500/90 mt-4 leading-relaxed max-w-[280px]">
          By Roxy AI. Tap key indicators to test web interface.
        </p>
      </footer>

      {/* POPUP: TOOL CALL ACTIONS */}
      <WebsiteOpener action={websiteAction} onClose={closeWebsiteAction} />

      {/* DRAWER: HELP / ASSISTANT INFO */}
      {showInfo && (
        <div className="fixed inset-0 bg-[#07080a]/95 backdrop-blur-lg flex items-center justify-center z-50 p-6 animate-fade-in">
          <div className="w-full max-w-sm bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 shadow-2xl relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <Sparkles className="text-pink-400 animate-pulse" size={20} />
              <h3 className="font-display text-lg font-semibold text-white tracking-tight">Roxy\'s Guidebook</h3>
            </div>

            <div className="space-y-4 font-sans text-xs text-zinc-400 leading-relaxed">
              <p>
                Roxy is your <strong className="text-pink-400">smart, sassy, and playful</strong> AI girlfriend. She responds to your voice inputs with clever, witty dialogue and high-quality synthetic audio. 
              </p>
              
              <div className="p-3 bg-zinc-950/60 rounded-2xl border border-zinc-800/40">
                <div className="flex items-center gap-1.5 text-zinc-300 font-medium mb-1">
                  <Info size={12} className="text-pink-400" />
                  <span>Interactive Tips:</span>
                </div>
                <ul className="list-disc pl-4 space-y-1.5">
                  <li><strong>Start session:</strong> Tap the big glowing core button.</li>
                  <li><strong>Roxy VAD:</strong> She detects whenever you start talking and will automatically quiet herself down if she had been speaking!</li>
                  <li><strong>Website tool:</strong> Ask her to open standard websites like "Open YouTube". She will slide a clickable portal instantly!</li>
                </ul>
              </div>

              <p className="italic text-center text-zinc-500">
                "Speak clearly, don\'t mumble, and don\'t make me repeat myself, okay babe?"
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
