"use client";

import React, { useState, useRef } from "react";
import {
  Volume2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  AlertTriangle,
  Globe,
  Plus,
} from "lucide-react";

type LangCode = "en" | "bn" | "hi";
type Category = "All" | "Basic" | "Medical" | "Travel" | "Custom";

type PhraseCard = {
  id: string;
  emoji: string;
  category: Exclude<Category, "All">;
  labels: Record<LangCode, string>;
  urgent?: boolean;
};

const LANG_CONFIG: Record<
  LangCode,
  { name: string; speechCode: string; placeholder: string; prompt: string }
> = {
  en: {
    name: "English",
    speechCode: "en-US",
    placeholder: "Type anything to speak aloud...",
    prompt: "Tap a phrase card or type below",
  },
  bn: {
    name: "বাংলা",
    speechCode: "bn-IN",
    placeholder: "যা বলতে চান তা লিখুন...",
    prompt: "কার্ডে ট্যাপ করুন বা নিচে লিখুন",
  },
  hi: {
    name: "हिन्दी",
    speechCode: "hi-IN",
    placeholder: "जो बोलना चाहते हैं यहाँ लिखें...",
    prompt: "कार्ड पर टैप करें या नीचे लिखें",
  },
};

const INITIAL_PHRASES: PhraseCard[] = [
  // Basic
  {
    id: "1",
    emoji: "💧",
    category: "Basic",
    labels: { en: "I need water", bn: "আমার জল লাগবে", hi: "मुझे पानी चाहिए" },
  },
  {
    id: "2",
    emoji: "🍚",
    category: "Basic",
    labels: { en: "I am hungry", bn: "আমার খিদে পেয়েছে", hi: "मुझे भूख लगी है" },
  },
  {
    id: "3",
    emoji: "✅",
    category: "Basic",
    labels: { en: "Yes, okay", bn: "হ্যাঁ, ঠিক আছে", hi: "हाँ, ठीक है" },
  },
  {
    id: "4",
    emoji: "❌",
    category: "Basic",
    labels: { en: "No, thank you", bn: "না, ধন্যবাদ", hi: "नहीं, धन्यवाद" },
  },
  {
    id: "5",
    emoji: "🚻",
    category: "Basic",
    labels: {
      en: "I need to use the washroom",
      bn: "ওয়াশরুমে যেতে হবে",
      hi: "मुझे वॉशरूम जाना है",
    },
  },
  {
    id: "6",
    emoji: "🙏",
    category: "Basic",
    labels: { en: "Thank you", bn: "ধন্যবাদ", hi: "धन्यवाद" },
  },
  {
    id: "7",
    emoji: "🔁",
    category: "Basic",
    labels: {
      en: "Please repeat slowly",
      bn: "দয়া করে ধীরে আবার বলুন",
      hi: "कृपया धीरे से दोहराएँ",
    },
  },
  {
    id: "8",
    emoji: "🚨",
    category: "Basic",
    labels: {
      en: "Please help me, emergency!",
      bn: "আমাকে সাহায্য করুন, জরুরি!",
      hi: "कृपया मेरी मदद करें, इमरजेंसी है!",
    },
    urgent: true,
  },

  // Medical
  {
    id: "9",
    emoji: "🩺",
    category: "Medical",
    labels: {
      en: "I am not feeling well",
      bn: "আমার শরীর ভালো লাগছে না",
      hi: "मेरी तबीयत ठीक नहीं है",
    },
  },
  {
    id: "10",
    emoji: "💊",
    category: "Medical",
    labels: {
      en: "I need my medicine",
      bn: "আমার ওষুধ লাগবে",
      hi: "मुझे अपनी दवाई चाहिए",
    },
  },
  {
    id: "11",
    emoji: "🤕",
    category: "Medical",
    labels: {
      en: "I have pain",
      bn: "আমার ব্যথা করছে",
      hi: "मुझे दर्द हो रहा है",
    },
  },
  {
    id: "12",
    emoji: "🏥",
    category: "Medical",
    labels: {
      en: "Please take me to a doctor",
      bn: "দয়া করে ডাক্তারের কাছে নিয়ে চলুন",
      hi: "कृपया मुझे डॉक्टर के पास ले चलें",
    },
    urgent: true,
  },

  // Travel
  {
    id: "13",
    emoji: "🚌",
    category: "Travel",
    labels: {
      en: "Where is the bus or auto stand?",
      bn: "বাস বা অটো স্ট্যান্ড কোথায়?",
      hi: "बस या ऑटो स्टैंड कहाँ है?",
    },
  },
  {
    id: "14",
    emoji: "🛑",
    category: "Travel",
    labels: {
      en: "Please stop here",
      bn: "দয়া করে এখানে থামুন",
      hi: "कृपया यहाँ रोकें",
    },
  },
  {
    id: "15",
    emoji: "🔋",
    category: "Travel",
    labels: {
      en: "My phone battery is low",
      bn: "আমার ফোনের চার্জ খুব কম",
      hi: "मेरे फोन की बैटरी कम है",
    },
  },
  {
    id: "16",
    emoji: "🏠",
    category: "Travel",
    labels: {
      en: "I want to go home",
      bn: "আমি বাড়ি যেতে চাই",
      hi: "मैं घर जाना चाहता हूँ",
    },
  },
];

const CATEGORIES: Category[] = ["All", "Basic", "Medical", "Travel", "Custom"];

export default function AccessibilityBridge() {
  const [lang, setLang] = useState<LangCode>("en");
  const [selectedCategory, setSelectedCategory] = useState<Category>("All");
  const [phrases, setPhrases] = useState<PhraseCard[]>(INITIAL_PHRASES);
  const [newPhraseText, setNewPhraseText] = useState("");
  const [activeDisplay, setActiveDisplay] = useState(LANG_CONFIG.en.prompt);
  const [customText, setCustomText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [liveCaption, setLiveCaption] = useState("");
  const recognitionRef = useRef<any>(null);

  const handleLanguageChange = (nextLang: LangCode) => {
    setLang(nextLang);
    setActiveDisplay(LANG_CONFIG[nextLang].prompt);
  };

  const speakText = (text: string, speakLang: LangCode = lang) => {
    setActiveDisplay(text);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANG_CONFIG[speakLang].speechCode;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const handleAddCustomPhrase = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPhraseText.trim();
    if (!trimmed) return;

    const created: PhraseCard = {
      id: `custom-${Date.now()}`,
      emoji: "⭐",
      category: "Custom",
      labels: {
        en: trimmed,
        bn: trimmed,
        hi: trimmed,
      },
    };

    setPhrases((prev) => [created, ...prev]);
    setNewPhraseText("");
    setSelectedCategory("Custom");
    speakText(trimmed, lang);
  };

  const toggleListening = () => {
    if (typeof window === "undefined") return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Live Captions is not supported in this browser. Try Google Chrome or Edge.");
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = LANG_CONFIG[lang].speechCode;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setLiveCaption(transcript);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognition.start();
    recognitionRef.current = recognition;
    setIsListening(true);
  };

  const handleSendCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customText.trim()) return;
    speakText(customText.trim(), lang);
    setCustomText("");
  };

  const visiblePhrases =
    selectedCategory === "All"
      ? phrases
      : phrases.filter((item) => item.category === selectedCategory);

  return (
    <main className="min-h-screen bg-slate-950 text-white p-4 md:p-8 max-w-5xl mx-auto">
      <header className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="text-amber-400 w-6 h-6" />
            Sahayata Bridge
          </h1>
          <p className="text-slate-400 text-sm">Speech & Hearing Accessibility App</p>
        </div>

        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <Globe className="w-4 h-4 text-slate-400 ml-2 mr-1" />
          {(Object.keys(LANG_CONFIG) as LangCode[]).map((code) => (
            <button
              key={code}
              onClick={() => handleLanguageChange(code)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${
                lang === code ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              {LANG_CONFIG[code].name}
            </button>
          ))}
        </div>
      </header>

      <section className="bg-slate-900 border-2 border-indigo-500/50 rounded-2xl p-6 mb-6 shadow-lg">
        <div className="flex items-center justify-between text-xs uppercase tracking-wider text-indigo-400 mb-2">
          <span>Active Output ({LANG_CONFIG[lang].name})</span>
          <button
            onClick={() => speakText(activeDisplay, lang)}
            className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded-lg"
          >
            <Volume2 className="w-4 h-4" /> Speak Again
          </button>
        </div>
        <p className="text-2xl md:text-4xl font-bold leading-snug text-white break-words">
          {activeDisplay}
        </p>
      </section>

      {/* Category Filter + Add Custom Phrase */}
      <section className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold border transition ${
                  selectedCategory === cat
                    ? "bg-indigo-600 border-indigo-500 text-white"
                    : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <form onSubmit={handleAddCustomPhrase} className="flex gap-2 w-full sm:w-auto">
            <input
              type="text"
              value={newPhraseText}
              onChange={(e) => setNewPhraseText(e.target.value)}
              placeholder="Save a new phrase card..."
              className="flex-1 sm:w-56 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 py-1.5 rounded-xl text-sm font-semibold flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add Card
            </button>
          </form>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {visiblePhrases.length === 0 ? (
            <div className="col-span-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400">
              No cards in this category yet. Add a custom card above!
            </div>
          ) : (
            visiblePhrases.map((item) => {
              const phrase = item.labels[lang];
              return (
                <button
                  key={item.id}
                  onClick={() => speakText(phrase, lang)}
                  className={`p-4 rounded-2xl border text-left transition active:scale-95 flex flex-col justify-between min-h-[115px] ${
                    item.urgent
                      ? "bg-red-950/60 border-red-500/60 hover:bg-red-900/60"
                      : "bg-slate-900 border-slate-800 hover:border-indigo-500"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-3xl">{item.emoji}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {item.category}
                    </span>
                  </div>
                  <span className="font-semibold text-base leading-snug flex items-center gap-1">
                    {item.urgent && <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />}
                    {phrase}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Instant Type-to-Speak */}
      <form onSubmit={handleSendCustom} className="flex gap-2 mb-8">
        <input
          type="text"
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          placeholder={LANG_CONFIG[lang].placeholder}
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-lg focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          className="bg-indigo-600 hover:bg-indigo-500 px-5 py-3 rounded-xl font-semibold flex items-center gap-2"
        >
          <Send className="w-5 h-5" />
          <span>Speak</span>
        </button>
      </form>

      {/* Live Captions */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-bold text-lg">Live Captions</h2>
            <p className="text-xs text-slate-400">
              Real-time captions for nearby speech ({LANG_CONFIG[lang].name})
            </p>
          </div>
          <button
            onClick={toggleListening}
            className={`px-4 py-2.5 rounded-xl font-semibold flex items-center gap-2 transition ${
              isListening
                ? "bg-red-600 hover:bg-red-500 text-white animate-pulse"
                : "bg-emerald-600 hover:bg-emerald-500 text-white"
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            {isListening ? "Stop Mic" : "Start Listening"}
          </button>
        </div>

        <div className="min-h-[90px] bg-slate-950 rounded-xl p-4 border border-slate-800 flex items-center">
          <p className="text-xl md:text-2xl font-medium text-emerald-300">
            {liveCaption ||
              (isListening
                ? "Listening... speak now"
                : "Captions will appear here when mic is on")}
          </p>
        </div>
      </section>
    </main>
  );
}