import { useEffect, useRef, useState } from "react";
import { Mood } from "@/data/bibleVerses";
import MoodSelector from "./MoodSelector";
import VerseDisplay from "./VerseDisplay";
import { motion } from "framer-motion";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, ArrowLeft } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { toast } from "@/hooks/use-toast";

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-comfort`;

const ComfortPage = () => {
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);
  const [feeling, setFeeling] = useState("");
  const [loading, setLoading] = useState(false);
  const [aiReply, setAiReply] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  // Auto-search related verses as the user types (debounced)
  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    if (feeling.trim().length < 8) return;
    debounceRef.current = window.setTimeout(() => { requestComfort(); }, 1100);
    return () => { if (debounceRef.current) window.clearTimeout(debounceRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feeling]);


  const requestComfort = async () => {
    const text = feeling.trim();
    if (!text || loading) return;
    setLoading(true);
    setAiReply("");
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
              content: `I'm feeling this right now: "${text}". Please comfort me. Share 4 relevant Bible verses with references (different books if possible), each followed by a short, gentle 1-2 sentence interpretation. End with a brief one-sentence prayer for me.`,
            },
          ],
        }),
      });
      if (!resp.ok || !resp.body) {
        toast({ title: "Could not reach Eden right now", variant: "destructive" });
        setLoading(false);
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
            if (c) {
              acc += c;
              setAiReply(acc);
            }
          } catch {}
        }
      }
    } catch (e) {
      toast({ title: "Connection error", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (aiReply !== null && !selectedMood) {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-md mx-auto">
        <button
          onClick={() => { setAiReply(null); setFeeling(""); }}
          className="flex items-center gap-1 text-primary font-body text-sm mb-4 hover:underline"
        >
          <ArrowLeft size={16} /> Find more comfort
        </button>
        <div className="bg-card border border-border rounded-2xl p-5 shadow-soft">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={16} className="text-primary" />
            <span className="font-body text-[11px] text-primary font-semibold uppercase tracking-wider">
              A word for you
            </span>
          </div>
          <div className="prose prose-sm max-w-none font-body text-foreground/90 [&_p]:mb-2 [&_strong]:text-primary">
            <ReactMarkdown>{aiReply || "…"}</ReactMarkdown>
          </div>
          {loading && (
            <div className="flex items-center gap-2 mt-3 text-muted-foreground">
              <Loader2 size={14} className="animate-spin" />
              <span className="font-body text-xs">Eden is listening…</span>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-md mx-auto">
      {!selectedMood ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <h2 className="font-display text-2xl text-center mb-1 text-foreground">Find Comfort</h2>
          <p className="text-center text-muted-foreground font-body mb-6 text-sm">
            How are you feeling? Let God speak to your heart 💛
          </p>

          {/* Free-text feeling */}
          <div className="bg-card border border-border rounded-2xl p-4 mb-6 shadow-soft">
            <label className="font-body text-[11px] uppercase tracking-wider text-primary font-semibold">
              Or tell Eden in your own words
            </label>
            <Textarea
              value={feeling}
              onChange={(e) => setFeeling(e.target.value.slice(0, 280))}
              placeholder="A sentence or two about how you're feeling..."
              className="mt-2 bg-background border-border font-body text-sm rounded-xl resize-none"
              rows={3}
            />
            <div className="flex items-center justify-between mt-2">
              <span className="font-body text-[10px] text-muted-foreground">{feeling.length}/280</span>
              <Button
                onClick={requestComfort}
                disabled={!feeling.trim() || loading}
                size="sm"
                className="rounded-xl gap-1.5"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                Comfort me
              </Button>
            </div>
          </div>

          <div className="relative my-6 flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="font-body text-[10px] uppercase tracking-wider text-muted-foreground">or pick a mood</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <MoodSelector onSelect={setSelectedMood} />
        </motion.div>
      ) : (
        <VerseDisplay mood={selectedMood} onBack={() => setSelectedMood(null)} />
      )}
    </div>
  );
};

export default ComfortPage;
