import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  const win = window as unknown as Record<string, unknown>;
  return (
    (win.SpeechRecognition as new () => SpeechRecognitionInstance) ||
    (win.webkitSpeechRecognition as new () => SpeechRecognitionInstance) ||
    null
  );
}

export function useVoiceInterview() {
  const recognitionSupported = Boolean(getSpeechRecognitionCtor());
  const synthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onFinalTranscriptRef = useRef<((text: string) => void) | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (synthesisSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [synthesisSupported]);

  const speak = useCallback(
    (text: string) => {
      if (!synthesisSupported || !text) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.98;
      utterance.pitch = 1;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [synthesisSupported]
  );

  const stopSpeaking = useCallback(() => {
    if (synthesisSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [synthesisSupported]);

  const startRecording = useCallback((onFinalChunk: (text: string) => void) => {
    setVoiceError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('Speech recognition is not supported in this browser. Please use text input.');
      return;
    }

    onFinalTranscriptRef.current = onFinalChunk;

    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            finalText += `${text} `;
          } else {
            interim += text;
          }
        }
        setInterimTranscript(interim);
        if (finalText.trim() && onFinalTranscriptRef.current) {
          onFinalTranscriptRef.current(finalText.trim());
        }
      };

      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setVoiceError('Microphone permission denied. Switch to text input or allow microphone access.');
        } else if (ev.error !== 'aborted') {
          setVoiceError(`Voice input paused (${ev.error}). You can edit or type your answer below.`);
        }
        setIsRecording(false);
      };

      rec.onend = () => {
        setIsRecording(false);
        setInterimTranscript('');
      };

      recognitionRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      setVoiceError('Unable to start microphone recording. Falling back to text mode.');
      setIsRecording(false);
    }
  }, []);

  const stopRecording = useCallback(() => {
    recognitionRef.current?.stop();
    setIsRecording(false);
    setInterimTranscript('');
  }, []);

  return {
    recognitionSupported,
    synthesisSupported,
    isRecording,
    isSpeaking,
    interimTranscript,
    voiceError,
    speak,
    stopSpeaking,
    startRecording,
    stopRecording,
    clearVoiceError: () => setVoiceError(null),
  };
}
