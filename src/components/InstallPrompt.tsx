import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";
import { useAuth } from "@/contexts/AuthContext";

const DISMISS_KEY = "pwa-install-dismissed-v2";
const AUTOSHOWN_KEY = "pwa-install-autoshown";

const InstallPrompt = () => {
  const { user } = useAuth();
  const { canPrompt, isIOS, available, promptInstall } = useInstallPrompt();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!available) return;
    if (sessionStorage.getItem(DISMISS_KEY)) return;
    // Auto-show once per user session right after login
    if (user && !sessionStorage.getItem(AUTOSHOWN_KEY)) {
      const t = setTimeout(() => {
        setVisible(true);
        sessionStorage.setItem(AUTOSHOWN_KEY, "1");
      }, 1500);
      return () => clearTimeout(t);
    }
    // Otherwise auto-show when prompt becomes available
    if (canPrompt) setVisible(true);
  }, [user, canPrompt, available]);

  const install = async () => {
    if (canPrompt) {
      await promptInstall();
    }
    setVisible(false);
  };

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setVisible(false);
  };

  if (!visible || !available) return null;

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[200] w-[92%] max-w-sm rounded-2xl border border-border/60 bg-card/95 backdrop-blur-xl shadow-2xl p-4 flex items-center gap-3 animate-in slide-in-from-bottom-5">
      <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center flex-shrink-0">
        <Download size={18} className="text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-display text-sm text-foreground">Install Eden Bible</p>
        <p className="font-body text-xs text-muted-foreground">
          {isIOS && !canPrompt
            ? "Tap Share → Add to Home Screen."
            : "Add to your home screen for the full app experience."}
        </p>
      </div>
      {canPrompt && (
        <Button size="sm" onClick={install} className="rounded-lg">Install</Button>
      )}
      <button onClick={dismiss} aria-label="Dismiss" className="text-muted-foreground hover:text-foreground">
        <X size={16} />
      </button>
    </div>
  );
};

export default InstallPrompt;
