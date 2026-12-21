import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Play, Pause, Square, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  computeWordSpans,
  estimateWordDurationMs,
  findWordIndexAtChar,
  pickBestVoice,
  rankVoices,
  wordIndexForRatio,
} from "@/lib/readAloud";

type OpenAIVoice = "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";
const STUDIO_VOICES: { label: string; value: OpenAIVoice }[] = [
  { label: "Nova (warm)", value: "nova" },
  { label: "Alloy (neutral)", value: "alloy" },
  { label: "Echo (male)", value: "echo" },
  { label: "Fable (expressive)", value: "fable" },
  { label: "Onyx (deep)", value: "onyx" },
  { label: "Shimmer (bright)", value: "shimmer" },
];

const RATES = [0.9, 1, 1.15, 1.25] as const;

interface BlogAudioPlayerProps {
  title: string;
  text: string;
  wordCount?: number;
  jumpToWord?: { idx: number; seq: number } | null;
  onWordChange?: (idx: number) => void;
}

type Mode = "openai" | "browser";
type PlaybackState = "idle" | "loading" | "playing" | "paused";

let activeBrowserNarration: {
  utterance: SpeechSynthesisUtterance;
  interrupt: () => void;
} | null = null;

function formatVoiceLabel(v: SpeechSynthesisVoice): string {
  const clean = v.name
    .replace(/Microsoft\s+/i, "")
    .replace(/\s*Online\s*\(Natural\)\s*/i, " (Natural) ")
    .replace(/\s*-\s*English\s*\([^)]+\)/i, "")
    .trim();
  return clean.length > 26 ? clean.slice(0, 25) + "\u2026" : clean;
}

export function BlogAudioPlayer({
  title,
  text,
  wordCount = 0,
  jumpToWord = null,
  onWordChange,
}: BlogAudioPlayerProps) {
  const [state, setState] = useState<PlaybackState>("idle");
  const [progress, setProgress] = useState(0);
  const [studioVoice, setStudioVoice] = useState<OpenAIVoice>("nova");
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedBrowserVoiceName, setSelectedBrowserVoiceName] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("openai");
  const [rate, setRate] = useState<number>(1);

  const spans = useMemo(() => computeWordSpans(text), [text]);
  const stateRef = useRef(state);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const attemptRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackTickRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boundarySeenRef = useRef(false);
  const activeWordIdxRef = useRef(-1);
  const rateRef = useRef(rate);
  const onWordChangeRef = useRef(onWordChange);
  const wordCountRef = useRef(wordCount);
  const spansRef = useRef(spans);

  rateRef.current = rate;
  onWordChangeRef.current = onWordChange;
  wordCountRef.current = wordCount || spans.length;
  spansRef.current = spans;

  const loading = state === "loading";
  const isPlaying = state === "playing";
  const isPaused = state === "paused";
  const browserSupportsSpeech =
    typeof window !== "undefined" &&
    typeof window.speechSynthesis?.speak === "function" &&
    typeof SpeechSynthesisUtterance !== "undefined";

  const setPlaybackState = useCallback((next: PlaybackState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const clearFallbackTimers = useCallback(() => {
    if (fallbackWatchdogRef.current !== null) {
      clearTimeout(fallbackWatchdogRef.current);
      fallbackWatchdogRef.current = null;
    }
    if (fallbackTickRef.current !== null) {
      clearTimeout(fallbackTickRef.current);
      fallbackTickRef.current = null;
    }
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const reportWord = useCallback((idx: number) => {
    activeWordIdxRef.current = idx;
    onWordChangeRef.current?.(idx);
    if (idx >= 0 && spansRef.current.length > 0) {
      setProgress(Math.min(99, Math.round(((idx + 1) / spansRef.current.length) * 100)));
    }
  }, []);

  const cancelAttempt = useCallback(() => {
    attemptRef.current++;
    clearTimer();
    clearFallbackTimers();
    abortRef.current?.abort();
    abortRef.current = null;
    const utterance = utteranceRef.current;
    utteranceRef.current = null;
    if (utterance && activeBrowserNarration?.utterance === utterance) {
      activeBrowserNarration = null;
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
    audioRef.current?.pause();
  }, [clearFallbackTimers, clearTimer]);

  const releaseAudio = useCallback(() => {
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) {
      audio.onplaying = audio.onpause = audio.onended = audio.ontimeupdate = null;
      audio.onerror = audio.onwaiting = audio.onstalled = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    blobUrlRef.current = null;
  }, []);

  const stop = useCallback(() => {
    cancelAttempt();
    if (audioRef.current) audioRef.current.currentTime = 0;
    setPlaybackState("idle");
    setProgress(0);
    setError(null);
    activeWordIdxRef.current = -1;
    onWordChangeRef.current?.(-1);
  }, [cancelAttempt, setPlaybackState]);

  const watchTransition = useCallback((attempt: number, message: string, delay = 12000) => {
    clearTimer();
    timerRef.current = setTimeout(() => {
      if (attemptRef.current !== attempt) return;
      stop();
      setError(message);
    }, delay);
  }, [clearTimer, stop]);

  const resolveBrowserVoice = useCallback((): SpeechSynthesisVoice | null => {
    if (!browserSupportsSpeech) return null;
    const live = window.speechSynthesis.getVoices();
    const pool = live.length > 0 ? live : browserVoices;
    if (selectedBrowserVoiceName) {
      const exact = pool.find((v) => v.name === selectedBrowserVoiceName);
      if (exact) return exact;
    }
    return pickBestVoice(pool);
  }, [browserSupportsSpeech, browserVoices, selectedBrowserVoiceName]);

  const startFallbackProgression = useCallback((attempt: number, startIdx: number) => {
    clearFallbackTimers();
    let cursor = Math.max(0, startIdx);
    const step = () => {
      if (attemptRef.current !== attempt || stateRef.current !== "playing" || boundarySeenRef.current) return;
      const list = spansRef.current;
      if (cursor >= list.length) return;
      reportWord(cursor);
      const delay = estimateWordDurationMs(list[cursor].word, rateRef.current);
      cursor++;
      fallbackTickRef.current = setTimeout(step, delay);
    };
    step();
  }, [clearFallbackTimers, reportWord]);

  const playBrowserVoice = useCallback((startWordIdx = 0) => {
    if (!browserSupportsSpeech) {
      setError("Device voice unavailable here.");
      return;
    }
    cancelAttempt();
    setMode("browser");
    setError(null);
    const list = spansRef.current;
    const safeStart = Math.max(0, Math.min(startWordIdx, Math.max(0, list.length - 1)));
    const charOffset = list[safeStart]?.charStart ?? 0;
    const speakText = charOffset > 0 ? text.slice(charOffset) : text;
    const attempt = attemptRef.current;
    const current = () => attemptRef.current === attempt && utteranceRef.current === utterance;
    const utterance = new SpeechSynthesisUtterance(speakText);
    const ownsSpeech = () => current() && activeBrowserNarration?.utterance === utterance;
    utteranceRef.current = utterance;
    boundarySeenRef.current = false;

    const beginActiveTracking = () => {
      if (!ownsSpeech()) return;
      clearTimer();
      setPlaybackState("playing");
      setError(null);
      reportWord(safeStart);
      clearFallbackTimers();
      fallbackWatchdogRef.current = setTimeout(() => {
        if (ownsSpeech() && stateRef.current === "playing" && !boundarySeenRef.current) {
          startFallbackProgression(attempt, Math.max(safeStart, activeWordIdxRef.current + 1));
        }
      }, 350);
    };

    utterance.onstart = beginActiveTracking;
    utterance.onresume = () => {
      if (!ownsSpeech()) return;
      clearTimer();
      setPlaybackState("playing");
      setError(null);
      if (!boundarySeenRef.current) startFallbackProgression(attempt, Math.max(safeStart, activeWordIdxRef.current));
    };
    utterance.onpause = () => {
      if (!ownsSpeech()) return;
      clearTimer();
      clearFallbackTimers();
      setPlaybackState("paused");
    };
    utterance.onboundary = (event) => {
      if (!ownsSpeech() || (event.name && event.name !== "word")) return;
      boundarySeenRef.current = true;
      clearFallbackTimers();
      const globalChar = charOffset + event.charIndex;
      const idx = findWordIndexAtChar(spansRef.current, globalChar);
      if (idx >= 0) reportWord(idx);
    };
    utterance.onend = () => {
      if (!current()) return;
      clearTimer();
      clearFallbackTimers();
      utteranceRef.current = null;
      if (activeBrowserNarration?.utterance === utterance) activeBrowserNarration = null;
      setPlaybackState("idle");
      setProgress(100);
      activeWordIdxRef.current = -1;
      onWordChangeRef.current?.(-1);
    };
    utterance.onerror = () => {
      if (!current()) return;
      clearFallbackTimers();
      utteranceRef.current = null;
      if (activeBrowserNarration?.utterance === utterance) activeBrowserNarration = null;
      stop();
      setError("Device voice unavailable. Tap Play.");
    };

    setPlaybackState("loading");
    watchTransition(attempt, "Device voice stalled. Tap Play.");
    try {
      const previous = activeBrowserNarration;
      activeBrowserNarration = null;
      previous?.interrupt();
      window.speechSynthesis.cancel();
      activeBrowserNarration = {
        utterance,
        interrupt: () => { stop(); setError("Voice replaced. Tap Play."); },
      };
      const preferred = resolveBrowserVoice();
      if (preferred) utterance.voice = preferred;
      utterance.lang = preferred?.lang || "en-US";
      utterance.rate = rateRef.current;
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      window.speechSynthesis.speak(utterance);
      setTimeout(() => {
        if (ownsSpeech() && stateRef.current === "loading") beginActiveTracking();
      }, 300);
    } catch {
      stop();
      setError("Device voice failed. Tap Play.");
    }
  }, [browserSupportsSpeech, cancelAttempt, clearFallbackTimers, clearTimer, reportWord, resolveBrowserVoice, setPlaybackState, startFallbackProgression, stop, text, watchTransition]);

  const fallbackToBrowserNow = useCallback((startWordIdx = 0) => {
    releaseAudio();
    if (browserSupportsSpeech) {
      playBrowserVoice(startWordIdx);
    } else {
      cancelAttempt();
      setMode("browser");
      setPlaybackState("idle");
      onWordChangeRef.current?.(-1);
      setError("Audio unavailable here.");
    }
  }, [browserSupportsSpeech, cancelAttempt, playBrowserVoice, releaseAudio, setPlaybackState]);

  const playAudio = useCallback((audio: HTMLAudioElement) => {
    const attempt = ++attemptRef.current;
    const current = () => attemptRef.current === attempt && audioRef.current === audio;
    setPlaybackState("loading");
    const started = () => {
      if (!current()) return;
      clearTimer();
      setPlaybackState("playing");
      setError(null);
    };
    const failed = (reason: unknown) => {
      if (!current()) return;
      if ((reason as { name?: string })?.name === "NotAllowedError") {
        cancelAttempt();
        setPlaybackState("idle");
        setError("Audio blocked. Tap Play again.");
      } else {
        fallbackToBrowserNow(0);
      }
    };
    audio.onplaying = started;
    audio.onpause = () => { if (!current()) return; clearTimer(); setPlaybackState("paused"); };
    audio.onended = () => {
      if (!current()) return;
      clearTimer();
      setPlaybackState("idle");
      setProgress(100);
      activeWordIdxRef.current = -1;
      onWordChangeRef.current?.(-1);
    };
    audio.ontimeupdate = () => {
      if (!current() || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      const ratio = audio.currentTime / audio.duration;
      setProgress(Math.min(100, Math.round(ratio * 100)));
      if (spansRef.current.length > 0) {
        const idx = wordIndexForRatio(spansRef.current, ratio);
        activeWordIdxRef.current = idx;
        onWordChangeRef.current?.(idx);
      }
    };
    audio.onerror = () => failed(audio.error);
    audio.onwaiting = () => {
      if (!current() || audio.paused) return;
      setPlaybackState("loading");
      watchTransition(attempt, "Audio stalled. Tap Play again.");
    };
    audio.onstalled = () => { if (audio.readyState < 3) audio.onwaiting?.(new Event("waiting")); };
    watchTransition(attempt, "Audio did not start. Tap Play.");
    try {
      const pending = audio.play();
      if (pending) {
        pending.then(() => {
          if (!current()) {
            if (audioRef.current !== audio || stateRef.current === "idle" || stateRef.current === "paused") audio.pause();
            return;
          }
          if (!audio.paused) started();
        }).catch(failed);
      }
    } catch (reason) { failed(reason); }
  }, [cancelAttempt, clearTimer, fallbackToBrowserNow, setPlaybackState, watchTransition]);

  const fetchAudio = useCallback(async () => {
    cancelAttempt();
    const attempt = attemptRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    const current = () => attemptRef.current === attempt && !controller.signal.aborted;
    setPlaybackState("loading");
    clearTimer();
    timerRef.current = setTimeout(() => { if (current()) fallbackToBrowserNow(0); }, 15000);
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice: studioVoice }),
        signal: controller.signal,
      });
      if (!current()) return;
      if (!response.ok) { fallbackToBrowserNow(0); return; }
      const blob = await response.blob();
      if (!current()) return;
      if (!blob.size) { fallbackToBrowserNow(0); return; }
      clearTimer();
      abortRef.current = null;
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;
      const audio = new Audio(url);
      audio.playbackRate = rateRef.current;
      audioRef.current = audio;
      playAudio(audio);
    } catch {
      if (current()) fallbackToBrowserNow(0);
    }
  }, [cancelAttempt, clearTimer, fallbackToBrowserNow, playAudio, setPlaybackState, studioVoice, text]);

  const togglePlay = useCallback(() => {
    if (!text.trim() || stateRef.current === "loading") return;
    setError(null);
    if (mode === "browser") {
      const utterance = utteranceRef.current;
      if (utterance && (stateRef.current === "playing" || stateRef.current === "paused")) {
        if (activeBrowserNarration?.utterance !== utterance) {
          stop();
          setError("Voice replaced. Tap Play.");
          return;
        }
        const wasPaused = stateRef.current === "paused";
        try {
          if (wasPaused) {
            window.speechSynthesis.resume();
            setPlaybackState("playing");
            if (!boundarySeenRef.current) startFallbackProgression(attemptRef.current, Math.max(0, activeWordIdxRef.current));
          } else {
            clearFallbackTimers();
            window.speechSynthesis.pause();
            setPlaybackState("paused");
          }
        } catch { stop(); setError("Device voice failed. Tap Play."); }
      } else {
        playBrowserVoice(0);
      }
      return;
    }
    const audio = audioRef.current;
    if (!audio) { void fetchAudio(); return; }
    if (stateRef.current === "playing") {
      audio.pause();
    } else {
      if (stateRef.current === "idle" && !error) { audio.currentTime = 0; setProgress(0); }
      playAudio(audio);
    }
  }, [clearFallbackTimers, error, fetchAudio, mode, playAudio, playBrowserVoice, setPlaybackState, startFallbackProgression, stop, text]);

  const restart = useCallback(() => {
    if (!text.trim()) return;
    if (mode === "browser") { playBrowserVoice(0); return; }
    const audio = audioRef.current;
    if (audio) { audio.currentTime = 0; setProgress(0); playAudio(audio); } else { void fetchAudio(); }
  }, [fetchAudio, mode, playAudio, playBrowserVoice, text]);

  useEffect(() => {
    if (!jumpToWord || jumpToWord.idx < 0 || !text.trim()) return;
    if (mode === "openai" && audioRef.current && Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0) {
      const ratio = jumpToWord.idx / Math.max(1, spansRef.current.length);
      audioRef.current.currentTime = ratio * audioRef.current.duration;
      if (stateRef.current !== "playing") playAudio(audioRef.current);
    } else if (browserSupportsSpeech) {
      playBrowserVoice(jumpToWord.idx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpToWord?.seq]);

  useEffect(() => {
    if (!browserSupportsSpeech) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      try {
        const list = synth.getVoices();
        if (list.length > 0) {
          const ranked = rankVoices(list).slice(0, 12);
          setBrowserVoices(ranked);
          setSelectedBrowserVoiceName((prev) => prev || ranked[0]?.name || "");
        }
      } catch { /* Retry on Play. */ }
    };
    loadVoices();
    synth.addEventListener?.("voiceschanged", loadVoices);
    return () => synth.removeEventListener?.("voiceschanged", loadVoices);
  }, [browserSupportsSpeech]);

  useEffect(() => {
    stop();
    releaseAudio();
    return () => {
      cancelAttempt();
      releaseAudio();
      try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
      onWordChangeRef.current?.(-1);
    };
  }, [text, title, studioVoice, stop, cancelAttempt, releaseAudio]);

  useEffect(() => {
    const pageHidden = () => {
      if (document.hidden && (utteranceRef.current || stateRef.current === "loading")) {
        stop();
        setError("Playback stopped. Tap Play.");
      } else if (!document.hidden && audioRef.current && stateRef.current === "playing" && audioRef.current.paused) {
        setPlaybackState("paused");
      }
    };
    const leave = () => stop();
    document.addEventListener("visibilitychange", pageHidden);
    document.addEventListener("freeze", leave);
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", pageHidden);
      document.removeEventListener("freeze", leave);
      window.removeEventListener("pagehide", leave);
    };
  }, [setPlaybackState, stop]);

  const handleRateChange = (nextRate: number) => {
    setRate(nextRate);
    rateRef.current = nextRate;
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    } else if (mode === "browser" && stateRef.current === "playing") {
      playBrowserVoice(Math.max(0, activeWordIdxRef.current));
    }
  };

  const handleBrowserVoiceChange = (voiceName: string) => {
    setSelectedBrowserVoiceName(voiceName);
    if (mode === "browser" && (stateRef.current === "playing" || stateRef.current === "paused")) {
      setTimeout(() => playBrowserVoice(Math.max(0, activeWordIdxRef.current)), 0);
    }
  };

  const statusLabel = loading
    ? "Loading\u2026"
    : error
      ? "Paused"
      : isPlaying
        ? mode === "browser" ? "Reading aloud" : "Playing"
        : isPaused ? "Paused" : "Read aloud";

  return (
    <div className="max-w-full" data-testid="blog-audio-player">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-3 py-1.5 backdrop-blur-sm sm:rounded-full sm:gap-2.5 sm:pl-4 sm:pr-3">
        <Volume2 className="h-4 w-4 shrink-0 text-[#E3B23C]" aria-hidden="true" />
        <span className="text-xs font-medium text-white/85 whitespace-nowrap" title={mode === "browser" ? "Natural device voice with live word tracking" : "Studio narration"}>
          {statusLabel}
        </span>
        <Button
          size="sm"
          className="h-9 w-9 rounded-full bg-[#D3126A] hover:bg-[#b00f58] p-0 disabled:opacity-50"
          onClick={togglePlay}
          disabled={loading || !text.trim()}
          aria-label={isPlaying && !isPaused ? "Pause read aloud" : "Play read aloud"}
          data-testid="button-audio-play"
        >
          {isPlaying && !isPaused ? <Pause className="h-3.5 w-3.5 text-white" /> : <Play className="h-3.5 w-3.5 text-white ml-0.5" />}
        </Button>
        {(isPlaying || isPaused) && (
          <>
            <button
              type="button"
              onClick={restart}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Restart from beginning"
              title="Restart"
              data-testid="button-audio-restart"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={stop}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 hover:text-white transition-colors"
              aria-label="Stop read aloud"
              title="Stop"
              data-testid="button-audio-stop"
            >
              <Square className="h-3 w-3 fill-current" />
            </button>
          </>
        )}
        <div className="flex items-center gap-1.5">
          <select
            value={rate}
            onChange={(e) => handleRateChange(Number(e.target.value))}
            aria-label="Playback speed"
            data-testid="select-audio-rate"
            className="h-8 rounded-full border border-white/15 bg-black/40 px-2.5 text-xs font-medium text-white/90 focus:outline-none focus:ring-2 focus:ring-[#E3B23C]"
          >
            {RATES.map((r) => <option key={r} value={r} className="bg-[#151419] text-white">{r}x</option>)}
          </select>
          {mode === "browser" && browserVoices.length > 0 ? (
            <select
              value={selectedBrowserVoiceName}
              onChange={(e) => handleBrowserVoiceChange(e.target.value)}
              aria-label="Voice"
              data-testid="select-audio-voice"
              className="h-8 max-w-[160px] rounded-full border border-white/15 bg-black/40 px-2.5 text-xs text-white/90 focus:outline-none focus:ring-2 focus:ring-[#E3B23C]"
            >
              {browserVoices.map((v) => <option key={v.name + "-" + v.lang} value={v.name} className="bg-[#151419] text-white">{formatVoiceLabel(v)}</option>)}
            </select>
          ) : (
            <select
              value={studioVoice}
              onChange={(e) => setStudioVoice(e.target.value as OpenAIVoice)}
              aria-label="Voice"
              data-testid="select-audio-voice"
              className="h-8 max-w-[150px] rounded-full border border-white/15 bg-black/40 px-2.5 text-xs text-white/90 focus:outline-none focus:ring-2 focus:ring-[#E3B23C]"
            >
              {STUDIO_VOICES.map((v) => <option key={v.value} value={v.value} className="bg-[#151419] text-white">{v.label}</option>)}
            </select>
          )}
        </div>
        {(isPlaying || isPaused || progress > 0) && (
          <div className="hidden sm:flex items-center gap-2 pl-1">
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
              <div className="h-full rounded-full bg-[#E3B23C] transition-all duration-150" style={{ width: progress + "%" }} />
            </div>
            <span className="text-[11px] tabular-nums text-white/75">{progress}%</span>
          </div>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-[#E3B23C]" role="status">{error}</p>}
    </div>
  );
}
