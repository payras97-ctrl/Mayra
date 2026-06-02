/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ConnectionState, WebsiteAction } from '../types';
import { AudioStreamer } from '../utils/AudioStreamer';

export const useLiveSession = () => {
  const [state, setState] = useState<ConnectionState>('disconnected');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<string>('');
  const [websiteAction, setWebsiteAction] = useState<WebsiteAction | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const audioStreamerRef = useRef<AudioStreamer | null>(null);

  const stopSession = useCallback(() => {
    setState('disconnected');
    setErrorMsg(null);
    setTranscription('');

    if (audioStreamerRef.current) {
      audioStreamerRef.current.cleanup();
      audioStreamerRef.current = null;
    }

    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
        wsRef.current.close();
      }
      wsRef.current = null;
    }
  }, []);

  const startSession = useCallback(async () => {
    stopSession();
    setState('connecting');
    setErrorMsg(null);
    setTranscription('Sliding into Roxy\'s DM...');

    try {
      // Setup websocket url matching the host
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/live`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      const streamer = new AudioStreamer(
        (chunk) => {
          // Send PCM16 16kHz base64 direct to proxy server websocket
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'audio', data: chunk }));
          }
        },
        (isSpeaking) => {
          // Visualiser will transition speaking <-> listening
          setState((prev) => {
            if (prev === 'disconnected' || prev === 'error' || prev === 'connecting') return prev;
            return isSpeaking ? 'speaking' : 'idle';
          });
        }
      );
      audioStreamerRef.current = streamer;

      ws.onopen = () => {
        setTranscription('Knocking on Roxy\'s cozy door...');
      };

      ws.onmessage = async (event) => {
        try {
          const msg = JSON.parse(event.data);

          switch (msg.type) {
            case 'ready':
              setState('idle');
              setTranscription('Tell me everything, handsome. I\'m all ears.');
              // Initiate microphone stream
              try {
                await streamer.startRecording();
                streamer.initPlayback();
              } catch (recErr: any) {
                console.error('Mic initialization failure:', recErr);
                setErrorMsg('Roxy needs your microphone to whisper!');
                setState('error');
                stopSession();
              }
              break;

            case 'audio':
              // Play incoming 24kHz response chunk
              streamer.playResponseChunk(msg.data);
              break;

            case 'transcription':
              // Subtle captions display
              setTranscription(msg.data);
              break;

            case 'interrupted':
              // Instant stop on user voice interrupt/barge-in
              streamer.stopPlayback();
              setState('listening');
              setTranscription('Ooh, interruption? Bold. What is it?');
              break;

            case 'turnComplete':
              // Model is finished outputting speech
              setState('idle');
              break;

            case 'toolCall':
              if (msg.toolCall && msg.toolCall.functionCalls) {
                const call = msg.toolCall.functionCalls[0];
                if (call.name === 'openWebsite') {
                  const { url, siteName } = call.arguments;
                  setWebsiteAction({
                    id: call.id,
                    url: url,
                    siteName: siteName || 'Website'
                  });

                  // Return instant response to WebSocket
                  ws.send(JSON.stringify({
                    type: 'toolResponse',
                    id: call.id,
                    name: call.name,
                    response: { success: true, url, opened: true }
                  }));
                }
              }
              break;

            case 'sessionClosed':
              setState('disconnected');
              setTranscription('Roxy went offline. Tap to connect again!');
              break;

            case 'error':
              setErrorMsg(msg.error || 'Roxy got tongue-tied.');
              setState('error');
              stopSession();
              break;
          }
        } catch (parseErr) {
          console.error('Failed to parse WebSocket packet:', parseErr);
        }
      };

      ws.onclose = (e) => {
        console.log('WS connection closed:', e);
        // Turn state back to disconnected
        setState((prev) => {
          if (prev === 'connecting') {
            setErrorMsg('Could not connect. Is the server API key set?');
            return 'error';
          }
          if (prev !== 'error') {
            return 'disconnected';
          }
          return prev;
        });
      };

      ws.onerror = (err) => {
        console.error('Socket error:', err);
        setErrorMsg('Connection error.');
        setState('error');
        stopSession();
      };

    } catch (conErr: any) {
      console.error('Failed to start LiveSession:', conErr);
      setErrorMsg(conErr.message || 'Roxy is sleeping.');
      setState('error');
      stopSession();
    }
  }, [stopSession]);

  useEffect(() => {
    return () => {
      // Safe cleanup
      if (audioStreamerRef.current) {
        audioStreamerRef.current.cleanup();
      }
    };
  }, []);

  const closeWebsiteAction = useCallback(() => {
    setWebsiteAction(null);
  }, []);

  return {
    state,
    errorMsg,
    transcription,
    websiteAction,
    startSession,
    stopSession,
    closeWebsiteAction
  };
};
