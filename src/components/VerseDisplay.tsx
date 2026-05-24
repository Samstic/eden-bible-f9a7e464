import { BibleVerse, Mood, moodEmojis, moodLabels, versesByMood } from "@/data/bibleVerses";
import { motion } from "framer-motion";
import { RefreshCw, ArrowLeft, Share2, Sparkles, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

interface VerseDisplayProps {
  mood: Mood;
  onBack: () => void;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-comfort`;

const shuffle = <T,>(arr: T[]) => [...arr].sort(() => Math.random() - 0.5);

const VerseDisplay = ({ mood, onBack }: VerseDisplayProps) => {
  const pool = versesByMood[mood] || [];
  const [verses, setVerses] = useState<BibleVerse[]>(() => shuffle(pool).slice(0, 3));
  const [verse, setVerse] = useState<BibleVerse>(verses[0] || pool[0]);
  const [aiInterpretation, setAiInterpretation] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const handleNewVerse = () => {
    const next = shuffle(pool).slice(0, 3);
    setVerses(next);
    setVerse(next[0] || pool[0]);
    setAiInterpretation(null);
  };

  // Auto-fetch AI interpretation when verse changes (so users see related verses without clicking)
  useEffect(() => {
    fetchInterpretation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verse.reference]);


  const handleShare = async () => {
    const text = `"${verse.text}" — ${verse.reference}`;
    if (navigator.share) {
      await navigator.share({ text });
    } else {
      await navigator.clipboard.writeText(text);
      toast.success("Verse copied to clipboard!");
    }
  };

  const fetchInterpretation = async () => {
    if (loadingAi) return;
    setLoadingAi(true);
    setAiInterpretation("");
    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: `I'm feeling ${moodLabels[mood].toLowerCase()}. Please give me a warm, 3-4 sentence interpretation of "${verse.text}" (${verse.reference}) speaking directly to my heart, and suggest one related verse with its reference.`,
            },
          ],
        }),
      });
      if (!resp.ok || !resp.body) {
        toast.error("Couldn't fetch interpretation");
        setLoadingAi(false);
        return;
      }
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const c = parsed.choices?.[0]?.delta?.content;
            if (c) { acc += c; setAiInterpretation(acc); }
          } catch {}
        }
      }
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-lg mx-auto"
    >
      <button onClick={onBack} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6 font-body">
        <ArrowLeft size={18} />
        <span>Choose another mood</span>
      </button>

      <div className="text-center mb-4">
        <span className="text-4xl">{moodEmojis[mood]}</span>
        <p className="text-muted-foreground font-body mt-1">Feeling {moodLabels[mood].toLowerCase()}</p>
      </div>

      <motion.div
        key={verse.reference}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="bg-card rounded-2xl p-8 shadow-warm border border-border"
      >
        <p className="font-display text-xl sm:text-2xl leading-relaxed text-foreground italic mb-4">
          "{verse.text}"
        </p>
        <p className="text-primary font-body font-semibold text-lg mb-6">— {verse.reference}</p>
        <div className="bg-gradient-golden rounded-xl p-4">
          <p className="font-body text-foreground/80 leading-relaxed">{verse.reflection}</p>
        </div>

        {aiInterpretation !== null && (
          <div className="mt-4 bg-primary/5 border border-primary/20 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={14} className="text-primary" />
              <span className="font-body text-[11px] text-primary font-semibold uppercase tracking-wider">
                Eden's interpretation
              </span>
            </div>
            <div className="prose prose-sm max-w-none font-body text-foreground/85 [&_p]:mb-1.5">
              <ReactMarkdown>{aiInterpretation || "…"}</ReactMarkdown>
            </div>
          </div>
        )}
      </motion.div>

      {/* More related verses you can tap */}
      {verses.length > 1 && (
        <div className="mt-5">
          <p className="font-body text-[11px] uppercase tracking-wider text-muted-foreground mb-2 text-center">
            More verses for you
          </p>
          <div className="grid grid-cols-1 gap-2">
            {verses.filter((v) => v.reference !== verse.reference).map((v) => (
              <button
                key={v.reference}
                onClick={() => { setVerse(v); setAiInterpretation(null); }}
                className="text-left bg-card/70 backdrop-blur-sm border border-border rounded-xl p-3 hover:border-primary/40 hover:shadow-soft transition-all"
              >
                <p className="font-display text-sm italic text-foreground/90 line-clamp-2">"{v.text}"</p>
                <p className="font-body text-[11px] text-primary mt-1">— {v.reference}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3 justify-center mt-6">
        <Button variant="outline" size="lg" onClick={handleNewVerse} className="gap-2 font-body">
          <RefreshCw size={16} />
          Another verse
        </Button>
        <Button variant="outline" size="lg" onClick={fetchInterpretation} disabled={loadingAi} className="gap-2 font-body">
          {loadingAi ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          AI interpretation
        </Button>
        <Button size="lg" onClick={handleShare} className="gap-2 font-body bg-primary text-primary-foreground hover:bg-primary/90">
          <Share2 size={16} />
          Share
        </Button>
      </div>
    </motion.div>
  );
};

export default VerseDisplay;
