import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const ENCOURAGEMENTS = [
  "God's mercies are new every morning. 🌅",
  "You are deeply loved today.",
  "Be still and know — He is with you.",
  "His grace is enough for this moment.",
  "Take a breath. You're not alone.",
  "Walk gently today; God walks with you.",
];

const MORNING_HOUR = 9;
const NIGHT_HOUR = 21;
const LAST_KEY = (kind: string) => `eden-notif-${kind}-${new Date().toDateString()}`;

function notify(title: string, body: string) {
  try {
    if (typeof Notification === "undefined") return;
    if (Notification.permission !== "granted") return;
    new Notification(title, { body, icon: "/favicon.ico", badge: "/favicon.ico", tag: title });
  } catch {}
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function useDailyNotifications() {
  const { user } = useAuth();

  useEffect(() => {
    if (typeof Notification === "undefined") return;
    if (Notification.permission === "default") {
      // Ask softly after a short delay so it doesn't fire on first paint
      const t = setTimeout(() => { Notification.requestPermission().catch(() => {}); }, 4000);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(async () => {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const now = new Date();
      const hour = now.getHours();

      // Morning
      if (hour === MORNING_HOUR && !localStorage.getItem(LAST_KEY("morning"))) {
        const msg = ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)];
        notify("Good morning from Eden 🌅", msg);
        localStorage.setItem(LAST_KEY("morning"), "1");
      }

      // Night
      if (hour === NIGHT_HOUR && !localStorage.getItem(LAST_KEY("night"))) {
        notify("Evening reflection 🌙", "End the day in prayer. Rest in His peace.");
        localStorage.setItem(LAST_KEY("night"), "1");
      }

      // Incomplete tasks reminder at 13:00 and 19:00
      if ((hour === 13 || hour === 19) && user && !localStorage.getItem(LAST_KEY(`tasks-${hour}`))) {
        const { data } = await supabase
          .from("daily_tasks")
          .select("bible_read, prayer_done, quiz_completed, ai_chat_used")
          .eq("user_id", user.id)
          .eq("task_date", todayKey())
          .maybeSingle();
        const missing: string[] = [];
        if (!data?.bible_read) missing.push("read a chapter");
        if (!data?.prayer_done) missing.push("pray");
        if (!data?.quiz_completed) missing.push("play a quiz");
        if (missing.length > 0) {
          notify("A gentle nudge 🕊️", `Today, take a moment to ${missing.slice(0, 2).join(" and ")}.`);
        }
        localStorage.setItem(LAST_KEY(`tasks-${hour}`), "1");
      }
    }, 60_000);

    return () => clearInterval(interval);
  }, [user]);
}
