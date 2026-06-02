/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ExternalLink, Sparkles, X } from 'lucide-react';
import { WebsiteAction } from '../types';

interface WebsiteOpenerProps {
  action: WebsiteAction | null;
  onClose: () => void;
}

export const WebsiteOpener: React.FC<WebsiteOpenerProps> = ({ action, onClose }) => {
  const [countdown, setCountdown] = useState<number>(5);

  useEffect(() => {
    if (!action) return;

    // Reset countdown for each new action
    setCountdown(5);

    // Try opening the URL immediately (might get blocked by pop-up blockers)
    const newWindow = window.open(action.url, '_blank', 'noopener,noreferrer');
    
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          // Retry opening if the first one might have failed/blocked
          if (!newWindow) {
            window.open(action.url, '_blank', 'noopener,noreferrer');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [action]);

  if (!action) return null;

  return (
    <div className="fixed inset-0 bg-[#0c0d12]/80 backdrop-blur-md flex items-center justify-center z-50 p-4 transition-all animate-fade-in">
      <div className="w-full max-w-sm bg-gradient-to-b from-zinc-900 to-black border border-pink-500/30 rounded-3xl p-6 shadow-[0_0_50px_rgba(236,72,153,0.15)] relative overflow-hidden">
        {/* Decorative ambient background */}
        <div className="absolute -top-12 -left-12 w-24 h-24 bg-pink-500/20 rounded-full blur-2xl" />
        <div className="absolute -bottom-12 -right-12 w-24 h-24 bg-cyan-500/20 rounded-full blur-2xl" />

        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-colors p-1 bg-zinc-800/50 rounded-full"
        >
          <X size={16} />
        </button>

        <div className="flex flex-col items-center text-center mt-2 relative z-10">
          <div className="w-12 h-12 bg-pink-500/10 border border-pink-500/20 rounded-full flex items-center justify-center mb-4 text-pink-400">
            <Sparkles size={24} className="animate-pulse" />
          </div>

          <h3 className="font-sans text-xl font-semibold text-white tracking-tight">
            Sliding over to {action.siteName}!
          </h3>
          
          <p className="font-sans text-sm text-zinc-400 mt-2 max-w-[280px]">
            Roxy is dispatching you to <span className="text-zinc-300 font-mono text-xs">{action.url}</span>
          </p>

          <div className="mt-6 flex flex-col items-center w-full">
            <a
              href={action.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white font-sans font-medium text-sm py-3 px-6 rounded-2xl shadow-lg ring-2 ring-pink-400/20 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
            >
              Take Me There! <ExternalLink size={16} />
            </a>

            <p className="font-mono text-zinc-500 text-[10px] uppercase tracking-wider mt-4">
              {countdown > 0 ? `Auto-opening in ${countdown}s...` : "Redirecting!"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
