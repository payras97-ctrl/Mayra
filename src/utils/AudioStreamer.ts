/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Helper to convert Float32Array to 16-bit PCM ArrayBuffer
 */
function floatTo16BitPCM(float32Array: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(float32Array.length * 2);
  const view = new DataView(buffer);
  let offset = 0;
  for (let i = 0; i < float32Array.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  return buffer;
}

/**
 * Convert ArrayBuffer to Base64 String
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Convert Base64 String to ArrayBuffer
 */
function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Convert 16-bit PCM ArrayBuffer to Float32Array
 */
function pcm16ToFloat32(arrayBuffer: ArrayBuffer): Float32Array {
  const dataView = new DataView(arrayBuffer);
  const length = arrayBuffer.byteLength / 2;
  const float32 = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const int16 = dataView.getInt16(i * 2, true); // little endian
    float32[i] = int16 / 32768;
  }
  return float32;
}

export class AudioStreamer {
  private recordCtx: AudioContext | null = null;
  private playCtx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  
  private nextStartTime = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  
  constructor(
    private onAudioChunk: (base64PCM16: string) => void,
    private onSpeakingStateChange?: (speaking: boolean) => void
  ) {}

  async startRecording() {
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      this.recordCtx = new AudioCtxClass({ sampleRate: 16000 });
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      this.source = this.recordCtx.createMediaStreamSource(this.stream);
      // script processor node for chunks of 2048 samples
      this.processor = this.recordCtx.createScriptProcessor(2048, 1, 1);
      
      this.processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        // Convert inputData to 16-bit PCM 16kHz
        const pcmData = floatTo16BitPCM(inputData);
        const base64 = arrayBufferToBase64(pcmData);
        this.onAudioChunk(base64);
      };

      this.source.connect(this.processor);
      this.processor.connect(this.recordCtx.destination);
    } catch (err) {
      console.error("Failed to start audio recording:", err);
      throw err;
    }
  }

  stopRecording() {
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.recordCtx) {
      if (this.recordCtx.state !== 'closed') {
        this.recordCtx.close();
      }
      this.recordCtx = null;
    }
  }

  initPlayback() {
    if (!this.playCtx) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      this.playCtx = new AudioCtxClass({ sampleRate: 24000 });
      this.nextStartTime = 0;
    }
    if (this.playCtx.state === "suspended") {
      this.playCtx.resume();
    }
  }

  playResponseChunk(base64PCM16: string) {
    this.initPlayback();
    if (!this.playCtx) return;

    try {
      const buffer = base64ToArrayBuffer(base64PCM16);
      const floatData = pcm16ToFloat32(buffer);

      const audioBuf = this.playCtx.createBuffer(1, floatData.length, 24000);
      audioBuf.copyToChannel(floatData, 0);

      const source = this.playCtx.createBufferSource();
      source.buffer = audioBuf;
      source.connect(this.playCtx.destination);

      const currentTime = this.playCtx.currentTime;
      if (this.nextStartTime < currentTime) {
        this.nextStartTime = currentTime + 0.05; // 50ms drift protection
      }

      source.start(this.nextStartTime);
      this.activeSources.push(source);

      if (this.onSpeakingStateChange) {
        this.onSpeakingStateChange(true);
      }

      source.onended = () => {
        this.activeSources = this.activeSources.filter((s) => s !== source);
        if (this.activeSources.length === 0 && this.onSpeakingStateChange) {
          this.onSpeakingStateChange(false);
        }
      };

      this.nextStartTime += audioBuf.duration;
    } catch (err) {
      console.error("Failed to play audio chunk:", err);
    }
  }

  stopPlayback() {
    this.activeSources.forEach((src) => {
      try {
        src.stop();
      } catch (err) {
        // ignore already stopped
      }
    });
    this.activeSources = [];
    this.nextStartTime = 0;
    if (this.onSpeakingStateChange) {
      this.onSpeakingStateChange(false);
    }
  }

  cleanup() {
    this.stopRecording();
    this.stopPlayback();
    if (this.playCtx) {
      if (this.playCtx.state !== 'closed') {
        this.playCtx.close();
      }
      this.playCtx = null;
    }
  }
}
