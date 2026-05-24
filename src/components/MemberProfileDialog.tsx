import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Sparkles, Flame, BookOpen, Gamepad2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  userId: string | null;
  onClose: () => void;
}

interface MemberData {
  username: string | null;
  avatar_url: string | null;
  chapters_read: number;
  games_won: number;
}

const MemberProfileDialog = ({ userId, onClose }: Props) => {
  const [data, setData] = useState<MemberData | null>(null);
  const [manna, setManna] = useState(0);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    setData(null);
    (async () => {
      const [prof, lb, prog] = await Promise.all([
        supabase.from("profiles").select("username, avatar_url, chapters_read, games_won").eq("id", userId).maybeSingle(),
        supabase.from("leaderboard_entries").select("total_manna").eq("user_id", userId).eq("is_bot", false).maybeSingle(),
        supabase.from("user_progress").select("daily_streak").eq("user_id", userId).maybeSingle(),
      ]);
      setData((prof.data as MemberData) || { username: null, avatar_url: null, chapters_read: 0, games_won: 0 });
      setManna(lb.data?.total_manna || 0);
      setStreak(prog.data?.daily_streak || 0);
      setLoading(false);
    })();
  }, [userId]);

  const name = data?.username || "Friend";
  const initials = name.slice(0, 2).toUpperCase();

  const stats = [
    { label: "Manna", value: manna, icon: Sparkles },
    { label: "Streak", value: `${streak}d`, icon: Flame },
    { label: "Chapters", value: data?.chapters_read ?? 0, icon: BookOpen },
    { label: "Games", value: data?.games_won ?? 0, icon: Gamepad2 },
  ];

  return (
    <Dialog open={!!userId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-lg text-center">Circle Member</DialogTitle>
        </DialogHeader>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <Avatar className="w-20 h-20 border-2 border-primary/30 mb-2">
              <AvatarImage src={data?.avatar_url || undefined} alt={name} />
              <AvatarFallback className="text-base font-display bg-primary/10 text-primary">{initials}</AvatarFallback>
            </Avatar>
            <p className="font-display text-lg text-foreground">{name}</p>
            <p className="font-body text-xs text-muted-foreground mb-4">Spiritual journey</p>
            <div className="grid grid-cols-2 gap-2 w-full">
              {stats.map((s) => (
                <div key={s.label} className="bg-card border border-border rounded-xl px-3 py-2.5 flex items-center gap-2">
                  <s.icon size={16} className="text-primary" />
                  <div>
                    <p className="font-display text-base text-foreground leading-none">{s.value}</p>
                    <p className="font-body text-[10px] text-muted-foreground mt-0.5">{s.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default MemberProfileDialog;
