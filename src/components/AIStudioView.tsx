import React, { useState } from 'react';
import { ArrowRight, Mic, MicOff, ShieldAlert, Sparkles, Volume2 } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import type { PollDraftPrefill } from './CreatePollView';

type AiTab = 'poll' | 'post' | 'writing' | 'comment' | 'ads' | 'moderation' | 'image';

interface AIStudioViewProps {
  defaultCountry: string;
  onUseInCreatePoll: (draft: PollDraftPrefill) => void;
}

export const AIStudioView: React.FC<AIStudioViewProps> = ({
  defaultCountry,
  onUseInCreatePoll,
}) => {
  const [tab, setTab] = useState<AiTab>('poll');
  const [input, setInput] = useState('');
  const [secondary, setSecondary] = useState('English');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<unknown>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const handleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setError('Voice-to-text requires a browser with Web Speech API support.');
      return;
    }
    setError(null);
    const rec = new Rec();
    rec.lang = 'en-US';
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  const handleSpeakResult = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setError('Text-to-speech is unavailable in this browser.');
      return;
    }
    const text =
      typeof result === 'string'
        ? result
        : result
        ? JSON.stringify(result)
        : input;
    if (!text.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.slice(0, 800));
    window.speechSynthesis.speak(utter);
  };

  const runAi = async () => {
    setError(null);
    setResult(null);
    setImageUrl(null);
    if (!input.trim()) {
      setError('Enter a topic or text first.');
      return;
    }
    setLoading(true);
    try {
      let endpoint = '/api/ai/poll-generator';
      let payload: Record<string, unknown> = {};

      if (tab === 'poll') {
        endpoint = '/api/ai/poll-generator';
        payload = { topic: input, country: defaultCountry, language: secondary, optionCount: 4 };
      } else if (tab === 'post') {
        endpoint = '/api/ai/post-creator';
        payload = { topic: input, tone: 'Executive', language: secondary };
      } else if (tab === 'writing') {
        endpoint = '/api/ai/writing-assistant';
        payload = { text: input, action: secondary === 'English' ? 'neutral' : 'translate', targetLanguage: secondary };
      } else if (tab === 'comment') {
        endpoint = '/api/ai/comment-assist';
        payload = { comment: input };
      } else if (tab === 'ads') {
        endpoint = '/api/ai/ad-assistant';
        payload = { product: input, audience: defaultCountry, ctaLabel: 'Learn More' };
      } else if (tab === 'moderation') {
        endpoint = '/api/ai/moderation-check';
        payload = { content: input, contentType: 'poll' };
      } else if (tab === 'image') {
        endpoint = '/api/ai/image-generator';
        payload = { prompt: input };
      }

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await resp.json();
      if (!resp.ok) {
        setError(body.error || 'AI request failed.');
        return;
      }
      if (tab === 'image') {
        setImageUrl(body.dataUrl);
      } else {
        setResult(body.result);
      }
    } catch {
      setError('Could not reach the WEOPINION AI backend.');
    } finally {
      setLoading(false);
    }
  };

  const tabs: { id: AiTab; label: string }[] = [
    { id: 'poll', label: 'Poll Generator' },
    { id: 'post', label: 'Post Creator' },
    { id: 'writing', label: 'Translate & Edit' },
    { id: 'comment', label: 'Comment Assist' },
    { id: 'ads', label: 'Ad Assistant' },
    { id: 'moderation', label: 'Safety Check' },
    { id: 'image', label: 'Image Generator' },
  ];

  const pollDraft =
    tab === 'poll' && result && typeof result === 'object'
      ? (result as {
          title?: string;
          question?: string;
          description?: string;
          category?: string;
          hashtags?: string[];
          options?: string[];
        })
      : null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          WEOPINION AI Studio
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          All AI tools run securely through WEOPINION backend APIs. Review and approve every output before publication.
        </p>
      </div>

      {/* Interactive segmented tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 rounded-lg bg-slate-200/70 dark:bg-[#0B1630] border border-slate-200 dark:border-slate-800 w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setResult(null);
              setError(null);
              setImageUrl(null);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ai-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {tab === 'poll' && 'Poll Topic'}
                {tab === 'post' && 'Community Post Topic'}
                {tab === 'writing' && 'Draft Text to Improve / Translate'}
                {tab === 'comment' && 'Comment Draft (Grammar & Constructive Tone Check)'}
                {tab === 'ads' && 'Product or Campaign Description'}
                {tab === 'moderation' && 'Content to Evaluate for Safety & Fraud Risk'}
                {tab === 'image' && 'Visual Prompt for Poll or Campaign Artwork'}
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleVoiceInput}
                  title="Voice-to-Text input"
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                    listening
                      ? 'border-rose-500 text-rose-600 dark:text-rose-400'
                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {listening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                  {listening ? 'Listening…' : 'Voice'}
                </button>
                <button
                  type="button"
                  onClick={handleSpeakResult}
                  title="Read aloud (Text-to-Speech)"
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" />
                  Listen
                </button>
              </div>
            </div>
            <textarea
              id="ai-input"
              rows={3}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                tab === 'poll'
                  ? 'e.g., Public trust in digital health records across urban clinics'
                  : 'Enter or dictate your prompt...'
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="ai-lang" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {tab === 'writing' ? 'Target Language / Mode' : 'Language (38 Supported)'}
            </label>
            <select
              id="ai-lang"
              value={secondary}
              onChange={(e) => setSecondary(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.nativeName} ({l.name})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={loading}
              onClick={runAi}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              {loading ? 'Generating...' : 'Generate'}
            </button>
          </div>
        </div>

        {tab === 'moderation' && (
          <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" aria-hidden="true" />
            <span>
              AI risk scores assist moderators only and never permanently suspend accounts without human review and appeal.
            </span>
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        {imageUrl && (
          <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 max-w-lg">
            <img src={imageUrl} alt="Generated campaign artwork" className="w-full h-auto" />
          </div>
        )}

        {result !== null && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] p-5 space-y-3">
            {pollDraft ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {pollDraft.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => onUseInCreatePoll(pollDraft)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Use in Create Poll
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200">{pollDraft.question}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{pollDraft.description}</p>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                  {pollDraft.options?.map((o, i) => (
                    <li key={i} className="px-3 py-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630]">
                      {o}
                    </li>
                  ))}
                </ul>
              </div>
            ) : typeof result === 'string' ? (
              <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line">{result}</p>
            ) : (
              <pre className="text-xs font-mono text-slate-700 dark:text-slate-200 whitespace-pre-wrap overflow-x-auto">
                {JSON.stringify(result, null, 2)}
              </pre>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
