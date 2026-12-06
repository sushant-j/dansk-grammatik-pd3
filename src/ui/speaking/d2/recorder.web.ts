/**
 * Record the learner's answer in the browser with MediaRecorder. The audio
 * stays in this tab's memory as an object URL: it is never uploaded or
 * saved, and is gone when the page closes (or forgetRecording frees it).
 *
 * Starting a recording stops any clip or read-aloud that is playing, so the
 * examiner's voice doesn't end up on the recording. The browser's own format
 * is used (WebM/Opus in Chrome and Firefox, MP4/AAC in Safari).
 */

import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import { stopClip } from '../../vocab/clips';
import type { Recorder, RecorderState } from './recorder';

export type { Recorder, RecorderState } from './recorder';

const supported =
  typeof window !== 'undefined' &&
  typeof window.MediaRecorder !== 'undefined' &&
  typeof navigator !== 'undefined' &&
  !!navigator.mediaDevices?.getUserMedia;

export function useRecorder(onDone: (url: string, seconds: number) => void): Recorder {
  const [state, setState] = useState<RecorderState>('idle');
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<{ recorder: MediaRecorder; stream: MediaStream; startedAt: number } | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const alive = useRef(true);

  const release = () => {
    rec.current?.stream.getTracks().forEach((tr) => tr.stop());
    rec.current = null;
  };

  const stop = useCallback(() => {
    const r = rec.current;
    if (r && r.recorder.state !== 'inactive') r.recorder.stop();
  }, []);

  const start = useCallback(() => {
    if (!supported || rec.current) return;
    stopClip();
    void Speech.stop();
    void (async () => {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        if (alive.current) setState((e as Error)?.name === 'NotAllowedError' || (e as Error)?.name === 'SecurityError' ? 'denied' : 'error');
        return;
      }
      if (!alive.current) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        stream.getTracks().forEach((tr) => tr.stop());
        setState('error');
        return;
      }
      const chunks: Blob[] = [];
      const startedAt = Date.now();
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const secs = (Date.now() - startedAt) / 1000;
        release();
        if (alive.current) setState('idle');
        // Still handed over if the question changed mid-recording: the take belongs to the question it was made for.
        if (chunks.length) done.current(URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType || chunks[0].type })), secs);
      };
      recorder.onerror = () => {
        release();
        if (alive.current) setState('error');
      };
      rec.current = { recorder, stream, startedAt };
      setSeconds(0);
      setState('recording');
      recorder.start();
    })();
  }, []);

  useEffect(() => {
    if (state !== 'recording') return;
    const id = setInterval(() => rec.current && setSeconds((Date.now() - rec.current.startedAt) / 1000), 250);
    return () => clearInterval(id);
  }, [state]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      const r = rec.current;
      if (r && r.recorder.state !== 'inactive') r.recorder.stop();
      release();
    };
  }, []);

  return { supported, state, seconds, start, stop };
}

export function forgetRecording(url: string) {
  URL.revokeObjectURL(url);
}
