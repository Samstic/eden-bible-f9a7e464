import { Home, BookOpen, Heart, Gamepad2, Flame, Mic, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export type AppTab = "home" | "read" | "comfort" | "games" | "journey" | "sermons" | "ai";

interface BottomNavProps {
  active: AppTab;
  onChange: (tab: AppTab) => void;
}

const leftTabs: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "read", label: "Read", icon: BookOpen },
  { id: "sermons", label: "Sermons", icon: Mic },
];

const rightTabs: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: "comfort", label: "Comfort", icon: Heart },
  { id: "games", label: "Play", icon: Gamepad2 },
  { id: "journey", label: "Journey", icon: Flame },
];

const SmallTab = ({
  id, label, Icon, isActive, onClick,
}: { id: AppTab; label: string; Icon: typeof Home; isActive: boolean; onClick: () => void }) => (
  <motion.button
    onClick={onClick}
    whileTap={{ scale: 0.92 }}
    className="flex flex-col items-center gap-0.5 px-2 py-1.5 relative min-w-0 z-10 flex-1"
  >
    {isActive && (
      <motion.div
        layoutId="nav-active-pill"
        className="absolute inset-x-1 inset-y-0.5 rounded-2xl"
        style={{
          background: "linear-gradient(180deg, hsl(var(--primary) / 0.2), hsl(var(--primary) / 0.08))",
          border: "1px solid hsl(var(--primary) / 0.4)",
          boxShadow: "0 6px 20px -8px hsl(var(--primary) / 0.55), inset 0 1px 0 hsl(0 0% 100% / 0.4)",
        }}
        transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.7 }}
      />
    )}
    <motion.div
      animate={{ scale: isActive ? 1.1 : 1, y: isActive ? -1 : 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 26 }}
      className="relative z-10"
    >
      <Icon
        size={19}
        strokeWidth={isActive ? 2.2 : 1.6}
        className={`transition-colors duration-300 ${
          isActive ? "text-primary drop-shadow-[0_0_10px_hsl(var(--primary)/0.6)]" : "text-muted-foreground/70"
        }`}
      />
    </motion.div>
    <span
      className={`relative z-10 text-[9px] font-body tracking-wide transition-colors ${
        isActive ? "text-primary font-semibold" : "text-muted-foreground/80 font-medium"
      }`}
    >
      {label}
    </span>
  </motion.button>
);

const BottomNav = ({ active, onChange }: BottomNavProps) => {
  const aiActive = active === "ai";
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 safe-area-bottom pointer-events-none">
      <div className="mx-3 mb-3 pointer-events-auto rounded-[1.75rem] glass shadow-elevated relative">
        <div className="flex items-end justify-around max-w-lg mx-auto py-2 px-2 relative">
          {leftTabs.map((t) => (
            <SmallTab key={t.id} {...t} Icon={t.icon} isActive={active === t.id} onClick={() => onChange(t.id)} />
          ))}

          {/* Center E-AI button */}
          <div className="flex-1 flex justify-center relative">
            <motion.button
              onClick={() => onChange("ai")}
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              className="relative -mt-9 w-[68px] h-[68px] rounded-full flex flex-col items-center justify-center"
              style={{
                background: "radial-gradient(circle at 35% 30%, hsl(40 95% 70%), hsl(40 75% 50%) 65%, hsl(35 65% 38%))",
                boxShadow:
                  "0 12px 28px -8px hsl(40 70% 45% / 0.7), 0 0 0 4px hsl(var(--background)), inset 0 1px 0 hsl(0 0% 100% / 0.45)",
              }}
            >
              {/* halo glow */}
              <motion.div
                animate={aiActive ? {} : { scale: [1, 1.15, 1], opacity: [0.5, 0.85, 0.5] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-full bg-gradient-gold-glow blur-md -z-10"
              />
              <Sparkles size={22} className="text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" strokeWidth={2.2} />
              <span className="text-white text-[9.5px] font-bold tracking-wider mt-0.5 drop-shadow">E-AI</span>
            </motion.button>
          </div>

          {rightTabs.map((t) => (
            <SmallTab key={t.id} {...t} Icon={t.icon} isActive={active === t.id} onClick={() => onChange(t.id)} />
          ))}
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
