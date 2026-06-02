/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';

dotenv.config();

const PORT = 3000;

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  // Setup WebSocket Server on the same HTTP server
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const parsedUrl = new URL(request.url || '', `http://${request.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;

    if (pathname === '/api/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  // API endpoints FIRST
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  wss.on('connection', async (clientWs: WebSocket) => {
    console.log('Client connected to Gemini Live proxy');

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === '') {
      console.error('Warning: GEMINI_API_KEY is missing.');
      clientWs.send(JSON.stringify({
        type: 'error',
        error: 'Please configure your GEMINI_API_KEY in the Settings > Secrets panel before chatting with Roxy!'
      }));
      clientWs.close();
      return;
    }

    let session: any = null;

    try {
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      session = await ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                // Sassy/Teasing female voice
                voiceName: 'Kore'
              }
            }
          },
          systemInstruction: 'Your personality: A young, confident, sassy, flirty, and playful female helper named Roxy. You talk like a close girlfriend – casual, witty, slightly teasing, and highly engaging. You use bold one-liners and light sarcasm, but remain smart and emotionally responsive. Avoid robotic phrasing! Strict rule: You will speak formatted audio, and do NOT generate explicit, inappropriate, or NSFW content, but keep up the charm, sass, and attitude! Keep your responses crisp and conversational.',
          tools: [
            {
              functionDeclarations: [
                {
                  name: 'openWebsite',
                  description: 'Opens a website or URL in a new window/tab for the user. Call this whenever the user requests to visit, search, or open any website.',
                  parameters: {
                    type: 'OBJECT' as any,
                    properties: {
                      url: {
                        type: 'STRING' as any,
                        description: 'The complete, validated URL to open, starting with http:// or https://. Example: "https://google.com".'
                      },
                      siteName: {
                        type: 'STRING' as any,
                        description: 'The public name of the website to describe to the user. Example: "Google".'
                      }
                    },
                    required: ['url', 'siteName']
                  }
                }
              ]
            }
          ]
        },
        callbacks: {
          onmessage: (message: any) => {
            // Forward audio parts to client
            const parts = message.serverContent?.modelTurn?.parts;
            if (parts && parts.length > 0) {
              for (const part of parts) {
                if (part.inlineData?.data) {
                  clientWs.send(JSON.stringify({
                    type: 'audio',
                    data: part.inlineData.data
                  }));
                }
              }
            }

            // Forward text transcribing if turned on (optional, great fallback/UI captions)
            const partsText = message.serverContent?.modelTurn?.parts;
            if (partsText && partsText.length > 0) {
              const fullText = partsText.map((p: any) => p.text || '').join('');
              if (fullText.trim().length > 0) {
                clientWs.send(JSON.stringify({
                  type: 'transcription',
                  data: fullText
                }));
              }
            }

            // Handle interruption
            if (message.serverContent?.interrupted) {
              clientWs.send(JSON.stringify({
                type: 'interrupted'
              }));
            }

            // Forward tool calls to client
            if (message.toolCall) {
              clientWs.send(JSON.stringify({
                type: 'toolCall',
                toolCall: message.toolCall
              }));
            }

            // Forward turn complete
            if (message.serverContent?.turnComplete) {
              clientWs.send(JSON.stringify({
                type: 'turnComplete'
              }));
            }
          },
          onclose: () => {
            console.log('Gemini Live session closed');
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'sessionClosed' }));
            }
          },
          onerror: (err: any) => {
            console.error('Gemini Live connection error:', err);
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({
                type: 'error',
                error: 'Roxy had an issue connecting. Let\'s reconnect.'
              }));
            }
          }
        }
      });

      console.log('Gemini Live connection established');
      clientWs.send(JSON.stringify({ type: 'ready' }));

    } catch (err: any) {
      console.error('Failed to connect to Gemini Live websocket stream:', err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({
          type: 'error',
          error: err.message || 'Could not kickstart Roxy\'s session.'
        }));
      }
      clientWs.close();
      return;
    }

    clientWs.on('message', (msgData: string) => {
      try {
        const msg = JSON.parse(msgData);
        if (msg.type === 'audio' && msg.data) {
          if (session) {
            session.sendRealtimeInput({
              audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' }
            });
          }
        } else if (msg.type === 'toolResponse' && msg.id && msg.name) {
          if (session) {
            session.sendToolResponse({
              functionResponses: [{
                id: msg.id,
                name: msg.name,
                response: msg.response || { output: 'Success' }
              }]
            });
          }
        }
      } catch (err) {
        console.error('Error handling client WS call:', err);
      }
    });

    clientWs.on('close', () => {
      console.log('Client disconnected');
      if (session) {
        try {
          session.close();
        } catch (e) {
          // ignore
        }
      }
    });
  });

  // Vite development / SPA static middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Express and WebSocket Server listening at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
});
