"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  Search,
  Sparkles,
  Volume2,
} from "lucide-react";
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import {
  classifyHandGesture,
  GESTURE_LABELS,
  type GestureKey,
} from "@/lib/handGesture";

type LangCode = "en" | "bn" | "hi";

interface PhraseCard {
  id: string;
  category: string;
  phrases: Record<LangCode, string>;
}

const LANG_CONFIG: Record<
  LangCode,
  { name: string; speechLang: string; label: string }
> = {
  en: { name: "English", speechLang: "en-US", label: "EN" },
  bn: { name: "বাংলা", speechLang: "bn-IN", label: "BN" },
  hi: { name: "हिन्दी", speechLang: "hi-IN", label: "HI" },
};

const DEFAULT_CARDS: PhraseCard[] = [
  {
    id: "1",
    category: "Urgent",
    phrases: {
      en: "Please help me, I need urgent assistance",
      bn: "দয়া করে আমাকে সাহায্য করুন, আমার জরুরি সাহায্য দরকার",
      hi: "कृपया मेरी मदद करें, मुझे तुरंत सहायता चाहिए",
    },
  },
  {
    id: "2",
    category: "Daily Needs",
    phrases: {
      en: "I need a glass of water please",
      bn: "আমার এক গ্লাস জল লাগবে",
      hi: "मुझे एक गिलास पानी चाहिए",
    },
  },
  {
    id: "3",
    category: "Polite",
    phrases: {
      en: "Thank you so much for your help",
      bn: "আপনার সাহায্যের জন্য অনেক ধন্যবাদ",
      hi: "आपकी मदद के लिए बहुत-बहुत धन्यवाद",
    },
  },
  {
    id: "4",
    category: "Clarification",
    phrases: {
      en: "Please speak slowly or write it down",
      bn: "দয়া করে ধীরে বলুন বা লিখে দিন",
      hi: "कृपया धीरे बोलें या लिखकर दें",
    },
  },
];

const CATEGORIES = ["All", "Urgent", "Daily Needs", "Polite", "Clarification", "Custom"];

export default function SahayataBridgePage() {
  const [lang, setLang] = useState<LangCode>("en");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [cards, setCards] = useState<PhraseCard[]>(DEFAULT_CARDS);

  const [customText, setCustomText] = useState("");
  const [customCategory, setCustomCategory] = useState("Custom");

  const [isListening, setIsListening] = useState(false);
  const [captions, setCaptions] = useState<string[]>([]);

  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isLoadingCamera, setIsLoadingCamera] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [detectedGesture, setDetectedGesture] = useState<GestureKey | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number>(-1);
  const lastSpokenRef = useRef<{ gesture: GestureKey | null; time: number }>({
    gesture: null,
    time: 0,
  });

  const speakText = (text: string, targetLang: LangCode = lang) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANG_CONFIG[targetLang].speechLang;
    window.speechSynthesis.speak(utterance);
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customText.trim();
    if (!trimmed) return;

    const newCard: PhraseCard = {
      id: Date.now().toString(),
      category: customCategory,
      phrases: {
        en: trimmed,
        bn: trimmed,
        hi: trimmed,
      },
    };

    setCards((prev) => [newCard, ...prev]);
    setCustomText("");
    speakText(trimmed, lang);
  };

  const toggleLiveCaptions = () => {
    if (typeof window === "undefined") return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setCaptions((prev) => [
        "Live speech recognition is not supported in this browser. Try Chrome.",
        ...prev,
      ]);
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = LANG_CONFIG[lang].speechLang;
    recognition.interimResults = false;
    recognition.continuous = true;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const lastResult = event.results[event.results.length - 1];
      const transcript = lastResult?.[0]?.transcript?.trim();
      if (transcript) {
        setCaptions((prev) => [transcript, ...prev.slice(0, 14)]);
      }
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    lastTimestampRef.current = -1;
    setIsCameraOn(false);
    setIsLoadingCamera(false);
    setDetectedGesture(null);
  };

  const detectLoop = () => {
    const video = videoRef.current;
    const landmarker = handLandmarkerRef.current;
    if (!video || !landmarker || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(detectLoop);
      return;
    }

    try {
      const nowMs = Math.floor(performance.now());
      if (nowMs > lastTimestampRef.current) {
        lastTimestampRef.current = nowMs;
        const result = landmarker.detectForVideo(video, nowMs);
        const firstHand = result.landmarks?.[0];
        const gesture = firstHand ? classifyHandGesture(firstHand) : null;
        setDetectedGesture(gesture);

        if (gesture) {
          const now = Date.now();
          const sameGestureRecently =
            lastSpokenRef.current.gesture === gesture &&
            now - lastSpokenRef.current.time < 3000;
          const anyGestureRecently = now - lastSpokenRef.current.time < 1800;

          if (!sameGestureRecently && !anyGestureRecently) {
            lastSpokenRef.current = { gesture, time: now };
            speakText(GESTURE_LABELS[gesture].phrases[lang], lang);
          }
        }
      }
    } catch {
      // Ignore transient frame errors while video stream warms up
    }

    rafRef.current = requestAnimationFrame(detectLoop);
  };

  const toggleCamera = async () => {
    if (isCameraOn) {
      stopCamera();
      return;
    }

    setCameraError("");
    setIsLoadingCamera(true);
    try {
      if (!handLandmarkerRef.current) {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numHands: 1,
          minHandDetectionConfidence: 0.5,
        });
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      lastTimestampRef.current = -1;
      setIsCameraOn(true);
      setIsLoadingCamera(false);
      rafRef.current = requestAnimationFrame(detectLoop);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : "Webcam access failed or model blocked. Please allow camera permission and check network.";
      setCameraError(message);
      stopCamera();
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
      recognitionRef.current?.stop();
    };
  }, []);

  const filteredCards = cards.filter((card) => {
    const matchesCategory =
      selectedCategory === "All" || card.category === selectedCategory;
    const text = card.phrases[lang].toLowerCase();
    const matchesQuery =
      !searchQuery.trim() || text.includes(searchQuery.trim().toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <main className="min-h-screen bg-slate-950 text-white px-4 py-6 max-w-5xl mx-auto">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-600 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Sahayata Bridge</h1>
            <p className="text-xs text-slate-400">
              Speech &amp; hearing accessibility communication bridge
            </p>
          </div>
        </div>

        {/* Language Switcher */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-xl">
          {(Object.keys(LANG_CONFIG) as LangCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${
                lang === code
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {LANG_CONFIG[code].name}
            </button>
          ))}
        </div>
      </header>

      {/* Search & Category Filter */}
      <section className="mt-6 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search phrases..."
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                selectedCategory === cat
                  ? "bg-indigo-600 border-indigo-500 text-white"
                  : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Phrase Cards Grid */}
      <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {filteredCards.map((card) => {
          const phrase = card.phrases[lang];
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => speakText(phrase, lang)}
              className="group text-left bg-slate-900 hover:bg-slate-900/90 border border-slate-800 hover:border-indigo-500/60 rounded-2xl p-5 transition flex flex-col justify-between gap-4"
            >
              <div>
                <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md bg-slate-800 text-indigo-300 mb-3">
                  {card.category}
                </span>
                <p className="text-lg font-semibold leading-snug text-white">
                  {phrase}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Tap to speak ({LANG_CONFIG[lang].name})</span>
                <Volume2 className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition" />
              </div>
            </button>
          );
        })}
      </section>

      {/* Add Custom Phrase */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mt-8">
        <h2 className="font-bold text-lg mb-3 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-indigo-400" />
          Add Custom Phrase Card
        </h2>
        <form onSubmit={handleAddCard} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="Type a custom phrase..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <select
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            {CATEGORIES.filter((c) => c !== "All").map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 text-sm transition"
          >
            <Plus className="w-4 h-4" />
            Add &amp; Speak
          </button>
        </form>
      </section>

      {/* Live Captions */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="font-bold text-lg">Live Captions</h2>
            <p className="text-xs text-slate-400">
              Convert spoken words into readable text ({LANG_CONFIG[lang].name})
            </p>
          </div>
          <button
            type="button"
            onClick={toggleLiveCaptions}
            className={`px-4 py-2.5 rounded-xl font-semibold flex items-center gap-2 text-sm transition ${
              isListening
                ? "bg-red-600 hover:bg-red-500 text-white"
                : "bg-indigo-600 hover:bg-indigo-500 text-white"
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-4 h-4" />
                Stop Listening
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                Start Listening
              </>
            )}
          </button>
        </div>

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 min-h-[110px] space-y-2">
          {captions.length === 0 ? (
            <p className="text-sm text-slate-500">
              No captions yet. Click &ldquo;Start Listening&rdquo; to see live speech text.
            </p>
          ) : (
            captions.map((line, idx) => (
              <p
                key={`${idx}-${line}`}
                className={
                  idx === 0
                    ? "text-base font-semibold text-white"
                    : "text-sm text-slate-400"
                }
              >
                {line}
              </p>
            ))
          )}
        </div>
      </section>

      {/* Camera Hand Gesture (v1 Core Gestures) */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="font-bold text-lg">Camera Hand Gesture</h2>
            <p className="text-xs text-slate-400">
              Show a hand gesture to speak ({LANG_CONFIG[lang].name})
            </p>
          </div>
          <button
            type="button"
            disabled={isLoadingCamera}
            onClick={toggleCamera}
            className={`px-4 py-2.5 rounded-xl font-semibold flex items-center gap-2 text-sm transition disabled:opacity-60 ${
              isCameraOn
                ? "bg-red-600 hover:bg-red-500 text-white"
                : "bg-indigo-600 hover:bg-indigo-500 text-white"
            }`}
          >
            {isCameraOn ? (
              <>
                <CameraOff className="w-5 h-5" />
                Stop Camera
              </>
            ) : (
              <>
                <Camera className="w-5 h-5" />
                {isLoadingCamera ? "Loading Camera..." : "Start Camera"}
              </>
            )}
          </button>
        </div>

        {cameraError && (
          <p className="text-sm text-amber-300 bg-amber-950/50 border border-amber-700/50 rounded-xl p-3 mb-3">
            {cameraError}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <div className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover -scale-x-100 ${
                isCameraOn ? "block" : "hidden"
              }`}
            />
            {!isCameraOn && (
              <p className="text-slate-400 text-sm px-4 text-center">
                {isLoadingCamera
                  ? "Starting camera & loading hand model..."
                  : 'Camera is off. Click "Start Camera" and allow webcam access.'}
              </p>
            )}
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-slate-400">
                Detected Gesture
              </span>
              <span className="text-sm font-semibold text-indigo-300">
                {detectedGesture
                  ? `${GESTURE_LABELS[detectedGesture].emoji} ${GESTURE_LABELS[detectedGesture].name}`
                  : "None"}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {(Object.keys(GESTURE_LABELS) as GestureKey[]).map((key) => {
                const g = GESTURE_LABELS[key];
                const phrase = g.phrases[lang];
                const isMatched = detectedGesture === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => speakText(phrase, lang)}
                    className={`flex items-center justify-between text-left px-3 py-2 rounded-xl border text-sm transition ${
                      isMatched
                        ? "bg-indigo-950/80 border-indigo-400 text-white"
                        : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <span className="font-medium">
                      {g.emoji} {g.name}
                    </span>
                    <span className="text-xs text-slate-400 truncate max-w-[190px]">
                      {phrase}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
