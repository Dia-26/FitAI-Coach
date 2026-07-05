import { useState } from "react";
import { useLocation } from "wouter";
import { EXERCISE_META, type ExerciseMeta } from "@/exercises/registry";
import type { WorkoutConfig, WorkoutMode } from "@/exercises/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  ChevronRight,
  Timer,
  Repeat,
  Infinity,
  Camera,
  Info,
} from "lucide-react";

const TIMER_OPTIONS = [
  { label: "30s", seconds: 30 },
  { label: "1 min", seconds: 60 },
  { label: "90s", seconds: 90 },
  { label: "2 min", seconds: 120 },
  { label: "3 min", seconds: 180 },
];

const DIFFICULTY_COLOR: Record<string, string> = {
  Beginner: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  Intermediate: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  Advanced: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

function ExerciseCard({
  meta,
  selected,
  onSelect,
}: {
  meta: ExerciseMeta;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "relative text-left rounded-2xl border p-5 transition-all duration-200 w-full",
        "hover:shadow-md hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        selected
          ? "border-primary bg-primary/5 shadow-md shadow-primary/10"
          : "border-border bg-card",
      )}
    >
      {selected && (
        <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
          <svg className="w-3 h-3 text-primary-foreground" fill="currentColor" viewBox="0 0 12 12">
            <path d="M10 3L5 8.5 2 5.5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}

      <div className="flex items-start gap-3">
        <span className="text-3xl shrink-0 mt-0.5">{meta.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-base">{meta.name}</h3>
            <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full", DIFFICULTY_COLOR[meta.difficulty])}>
              {meta.difficulty}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1 leading-snug">{meta.description}</p>
          <div className="flex flex-wrap gap-1 mt-2.5">
            {meta.muscles.map((m) => (
              <span key={m} className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground font-medium">
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>
    </button>
  );
}

export function ExerciseSelect() {
  const [, navigate] = useLocation();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<WorkoutMode>("reps");
  const [targetReps, setTargetReps] = useState(15);
  const [timerSeconds, setTimerSeconds] = useState(60);

  const selectedMeta = EXERCISE_META.find((e) => e.id === selectedId);

  const handleSelect = (id: string) => {
    const meta = EXERCISE_META.find((e) => e.id === id)!;
    setSelectedId(id);
    setTargetReps(meta.defaultTargetReps);
  };

  const handleStart = () => {
    if (!selectedId) return;
    const config: WorkoutConfig = {
      exerciseId: selectedId as WorkoutConfig["exerciseId"],
      mode,
      targetReps: mode === "reps" ? targetReps : 0,
      duration: mode === "timer" ? timerSeconds : 0,
    };
    sessionStorage.setItem("workoutConfig", JSON.stringify(config));
    navigate("/workout/session");
  };

  return (
    <div className="space-y-8 max-w-3xl">
      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Start a Workout</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Choose an exercise, set your target, and go.
        </p>
      </div>

      {/* ── Exercise grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {EXERCISE_META.map((meta) => (
          <ExerciseCard
            key={meta.id}
            meta={meta}
            selected={selectedId === meta.id}
            onSelect={() => handleSelect(meta.id)}
          />
        ))}
      </div>

      {/* ── Config panel (appears after selection) ── */}
      {selectedMeta && (
        <div className="rounded-2xl border bg-card p-6 space-y-6 shadow-sm animate-in fade-in-0 slide-in-from-bottom-2 duration-200">
          <div>
            <h2 className="font-semibold text-base">Configure: {selectedMeta.name}</h2>
            <p className="text-sm text-muted-foreground mt-0.5">{selectedMeta.setupTip}</p>
          </div>

          {/* Mode selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Mode</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { value: "reps", label: "Reps", icon: Repeat },
                  { value: "timer", label: "Timer", icon: Timer },
                  { value: "free", label: "Free", icon: Infinity },
                ] as const
              ).map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMode(value)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border py-3 px-2 text-sm font-medium transition-all",
                    mode === value
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border text-muted-foreground hover:bg-secondary/60",
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Reps slider */}
          {mode === "reps" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Target Reps
                </p>
                <span className="text-lg font-bold tabular-nums text-primary">{targetReps}</span>
              </div>
              <Slider
                min={1}
                max={50}
                step={1}
                value={[targetReps]}
                onValueChange={([v]) => setTargetReps(v)}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1</span>
                <span>50</span>
              </div>
            </div>
          )}

          {/* Timer options */}
          {mode === "timer" && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Duration</p>
              <div className="flex flex-wrap gap-2">
                {TIMER_OPTIONS.map((opt) => (
                  <button
                    key={opt.seconds}
                    type="button"
                    onClick={() => setTimerSeconds(opt.seconds)}
                    className={cn(
                      "rounded-lg border px-4 py-2 text-sm font-medium transition-all",
                      timerSeconds === opt.seconds
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border text-muted-foreground hover:bg-secondary/60",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Camera tip */}
          <div className="flex items-start gap-3 rounded-xl bg-secondary/50 px-4 py-3 text-sm">
            <Camera className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
            <div>
              <span className="font-medium">Camera tip: </span>
              <span className="text-muted-foreground">{selectedMeta.cameraTip}</span>
            </div>
          </div>

          {/* Start button */}
          <Button onClick={handleStart} size="lg" className="w-full gap-2">
            Start Workout
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      )}

      {!selectedId && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Info className="w-4 h-4" />
          Select an exercise above to configure your workout.
        </div>
      )}
    </div>
  );
}
