import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { auth, db } from "@/firebase/config";
import { signOut } from "firebase/auth";
import {
  collection,
  query,
  where,
  getDocs,
  deleteDoc,
  doc,
  addDoc,
  updateDoc,
} from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Login from "@/pages/Login";

import { Workout, ExerciseTrackingType } from "@/types";
import { useWorkoutTimer } from "@/hooks/useWorkoutTimer";

// Sub View modules imported here
import AgendaView from "@/components/ui/views/AgendaView";
import SandboxView from "@/components/ui/views/SandboxView";
import PastWorkoutsView from "@/components/ui/views/PastWorkoutsView";
import UserProfileView from "@/components/ui/views/userProfileView";

type ActiveView = "current" | "sandbox" | "profile" | "calendar";

export default function App() {
  const { user } = useAuth();
  const [historyLogs, setHistoryLogs] = useState<Workout[]>([]);
  const [todayAgenda, setTodayAgenda] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<ActiveView>("current");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);

  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [selectedChartExercise, setSelectedChartExercise] =
    useState<string>("");
  const [swappingExerciseIndex, setSwappingExerciseIndex] = useState<
    number | null
  >(null);
  const [swapName, setSwapName] = useState("");
  const [swapTrackingType, setSwapTrackingType] =
    useState<ExerciseTrackingType>("Weight + Reps");
  const [hasMutatedBlueprint, setHasMutatedBlueprint] = useState(false);
  const [showReconciliationModal, setShowReconciliationModal] = useState(false);
  const [sessionsCompletedTodayCount, setSessionsCompletedTodayCount] =
    useState<number>(0);
  const [customSessionExercises, setCustomSessionExercises] = useState<any[]>(
    []
  );
  const [customWorkoutName, setCustomWorkoutName] = useState(
    "Custom Sandbox Session"
  );
  const [newExerciseName, setNewExerciseName] = useState("");
  const [newExerciseType, setNewExerciseType] =
    useState<ExerciseTrackingType>("Weight + Reps");
  const [scratchpadText, setScratchpadText] = useState("");
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);
  const [selectedGhostWorkoutId, setSelectedGhostWorkoutId] =
    useState<string>("");

  const {
    sessionStartTime,
    setSessionStartTime,
    elapsedTime,
    formatTime,
    resetTimer,
  } = useWorkoutTimer();
  const todayDayName = new Date().toLocaleDateString("en-US", {
    weekday: "long",
  });

  const userWorkoutStreak = useMemo(() => {
    if (historyLogs.length === 0) return 0;
    const uniqueDates = Array.from(
      new Set(
        historyLogs
          .filter((log) => log.date)
          .map((log) => (log.date || "").split("T")[0])
      )
    ).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    if (uniqueDates.length === 0) return 0;

    const todayStr = new Date().toISOString().split("T")[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    let startingNodeDate = uniqueDates.includes(todayStr)
      ? todayStr
      : uniqueDates.includes(yesterdayStr)
      ? yesterdayStr
      : null;

    if (!startingNodeDate) return 0;

    let streakCounter = 0,
      cursorDate = new Date(startingNodeDate);

    while (true) {
      if (uniqueDates.includes(cursorDate.toISOString().split("T")[0])) {
        streakCounter++;
        cursorDate.setDate(cursorDate.getDate() - 1);
      } else break;
    }

    return streakCounter;
  }, [historyLogs]);

  useEffect(() => {
    const root = window.document.documentElement;
    isDarkMode ? root.classList.add("dark") : root.classList.remove("dark");
  }, [isDarkMode]);

  const triggerTimerIfInactive = () => {
    if (sessionsCompletedTodayCount >= 2) return;
    if (!sessionStartTime) setSessionStartTime(Date.now());
  };

  const deleteExerciseFromAgenda = (exIdx: number) => {
    if (!todayAgenda) return;
    setTodayAgenda({
      ...todayAgenda,
      exercises: todayAgenda.exercises.filter((_, i) => i !== exIdx),
    });
    setHasMutatedBlueprint(true);
  };

  const deleteExerciseFromCustomStack = (exIdx: number) => {
    setCustomSessionExercises((prev) => prev.filter((_, i) => i !== exIdx));
  };

  const handleParseScratchpad = () => {
    if (sessionsCompletedTodayCount >= 2) return alert("Action denied.");
    if (!scratchpadText.trim()) return;
    const lines = scratchpadText.split("\n"),
      parsedExercises: any[] = [];
    lines.forEach((line) => {
      if (!line.trim()) return;
      const match = line.match(
        /(.+?)\s+(\d+)\s*[xX\*]\s*(\d+)(?:\s*(?:@|at)?\s*(\d+(?:\.\d+)?))?/i
      );
      if (match) {
        parsedExercises.push({
          exerciseName: match[1].trim(),
          trackingType: "Weight + Reps",
          sets: Array.from({ length: parseInt(match[2]) }).map(() => ({
            weight: match[4] ? parseFloat(match[4]) : 0,
            reps: parseInt(match[3]),
            completed: false,
          })),
        });
      }
    });
    setCustomSessionExercises((prev) => [...prev, ...parsedExercises]);
    setScratchpadText("");
    setIsScratchpadOpen(false);
  };

  const syncAppEngine = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const snapshot = await getDocs(
        query(collection(db, "workouts"), where("userId", "==", user.uid))
      );
      const logs: Workout[] = [],
        todayDateStr = new Date().toISOString().split("T")[0];
      let targetedRoutineMatch: Workout | null = null,
        todayCompletedCount = 0;

      snapshot.forEach((docSnap) => {
        const item = { id: docSnap.id, ...docSnap.data() } as Workout;
        if (item.isCompletedLog) {
          logs.push(item);
          if (item.date?.startsWith(todayDateStr)) todayCompletedCount++;
        } else if (item.date === todayDayName) {
          targetedRoutineMatch = {
            ...item,
            exercises: item.exercises.map((ex) => ({
              ...ex,
              sets: (ex.sets?.length ? ex.sets : [{}]).map((s) => ({
                completed: false,
                weight: s.weight || 0,
                reps: s.reps || 0,
              })),
            })),
          };
        }
      });
      logs.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      setHistoryLogs(logs);
      setTodayAgenda(targetedRoutineMatch);
      setSessionsCompletedTodayCount(todayCompletedCount);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) syncAppEngine();
  }, [user]);

  const pushExerciseToCustomStack = () => {
    if (sessionsCompletedTodayCount >= 2 || !newExerciseName.trim()) return;
    setCustomSessionExercises((prev) => [
      ...prev,
      {
        exerciseName: newExerciseName.trim(),
        trackingType: newExerciseType,
        sets: [{ weight: 0, reps: 0, completed: false }],
      },
    ]);
    setNewExerciseName("");
  };

  const addSetToCustomExercise = (exIdx: number) => {
    setCustomSessionExercises((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? {
              ...ex,
              sets: [...ex.sets, { weight: 0, reps: 0, completed: false }],
            }
          : ex
      )
    );
  };

  const updateCustomInputVal = (
    exIdx: number,
    setIdx: number,
    key: string,
    value: number
  ) => {
    triggerTimerIfInactive();
    setCustomSessionExercises((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? {
              ...ex,
              sets: ex.sets.map((s: any, si: number) =>
                si === setIdx ? { ...s, [key]: value } : s
              ),
            }
          : ex
      )
    );
  };

  const toggleCustomSetCheckbox = (exIdx: number, setIdx: number) => {
    triggerTimerIfInactive();
    setCustomSessionExercises((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? {
              ...ex,
              sets: ex.sets.map((s: any, si: number) =>
                si === setIdx ? { ...s, completed: !s.completed } : s
              ),
            }
          : ex
      )
    );
  };

  const commitCustomScratchWorkout = async () => {
    if (sessionsCompletedTodayCount >= 2 || !customSessionExercises.length)
      return;
    try {
      await addDoc(collection(db, "workouts"), {
        userId: user?.uid,
        workoutName: customWorkoutName.trim(),
        date: new Date().toISOString(),
        durationSeconds: elapsedTime,
        isCompletedLog: true,
        exercises: customSessionExercises
          .map((ex) => ({
            exerciseName: ex.exerciseName,
            trackingType: ex.trackingType,
            sets: ex.sets.filter((s: any) => s.completed),
          }))
          .filter((ex) => ex.sets.length > 0),
      });
      setCustomSessionExercises([]);
      resetTimer();
      setActiveView("current");
      syncAppEngine();
    } catch (err) {
      console.error(err);
    }
  };

  const executeExerciseSubstitution = () => {
    if (!todayAgenda || swappingExerciseIndex === null || !swapName.trim())
      return;
    const updated = { ...todayAgenda };
    updated.exercises[swappingExerciseIndex] = {
      ...updated.exercises[swappingExerciseIndex],
      exerciseName: swapName.trim(),
      trackingType: swapTrackingType,
      sets: updated.exercises[swappingExerciseIndex].sets.map((s) => ({
        ...s,
        completed: false,
      })),
    };
    setTodayAgenda(updated);
    setHasMutatedBlueprint(true);
    setSwappingExerciseIndex(null);
    setSwapName("");
  };

  const updateInputVal = (
    exIdx: number,
    setIdx: number,
    key: string,
    value: number
  ) => {
    if (!todayAgenda) return;
    triggerTimerIfInactive();
    const updated = { ...todayAgenda };
    updated.exercises[exIdx].sets[setIdx] = {
      ...updated.exercises[exIdx].sets[setIdx],
      [key]: value,
    };
    setTodayAgenda(updated);
  };

  const toggleSetCheckbox = (exIdx: number, setIdx: number) => {
    if (!todayAgenda) return;
    triggerTimerIfInactive();
    const updated = { ...todayAgenda };
    updated.exercises[exIdx].sets[setIdx].completed =
      !updated.exercises[exIdx].sets[setIdx].completed;
    setTodayAgenda(updated);
  };

  const finalizeSessionLog = async (shouldOverwrite: boolean) => {
    if (!user || !todayAgenda) return;
    try {
      await addDoc(collection(db, "workouts"), {
        userId: user.uid,
        workoutName: todayAgenda.workoutName,
        date: new Date().toISOString(),
        durationSeconds: elapsedTime,
        isCompletedLog: true,
        exercises: todayAgenda.exercises
          .map((ex) => ({
            exerciseName: ex.exerciseName,
            trackingType: ex.trackingType,
            sets: ex.sets.filter((s) => s.completed),
          }))
          .filter((ex) => ex.sets.length > 0),
      });
      if (shouldOverwrite && todayAgenda.id) {
        await updateDoc(doc(db, "workouts", todayAgenda.id), {
          exercises: todayAgenda.exercises.map((ex) => ({
            exerciseName: ex.exerciseName,
            trackingType: ex.trackingType,
            sets: Array.from({ length: ex.sets.length }).map(() => ({
              weight: 0,
              reps: 0,
              completed: false,
            })),
          })),
        });
      }
      setShowReconciliationModal(false);
      resetTimer();
      syncAppEngine();
    } catch (err) {
      console.error(err);
    }
  };

  const clearCurrentRoutine = async () => {
    if (!todayAgenda?.id || !window.confirm("Clear this routine?")) return;
    await deleteDoc(doc(db, "workouts", todayAgenda.id));
    setTodayAgenda(null);
    resetTimer();
    syncAppEngine();
  };

  const deleteHistoryItem = async (id: string) => {
    if (!window.confirm("Remove log entry?")) return;
    await deleteDoc(doc(db, "workouts", id));
    syncAppEngine();
  };

  const generateHeatmapMatrix = () => {
    const dayMap: any = {};
    historyLogs.forEach((log) => {
      if (log.date)
        dayMap[log.date.split("T")[0]] =
          (dayMap[log.date.split("T")[0]] || 0) + 1;
    });
    return Array.from({ length: 140 }).map((_, i) => {
      const d = new Date(Date.now() - (139 - i) * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];
      return { dateStr: d, intensity: dayMap[d] || 0 };
    });
  };

  const generateChartPoints = () => {
    return historyLogs
      .filter(
        (log) =>
          log.date &&
          (log.exercises || []).some(
            (e) => e.exerciseName === selectedChartExercise
          )
      )
      .map((log) => {
        const ex = (log.exercises || []).find(
          (e) => e.exerciseName === selectedChartExercise
        );

        return {
          dateLabel: new Date(log.date || "").toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          }),
          rawDate: new Date(log.date || "").getTime(),
          weight: Math.max(...(ex?.sets?.map((s) => s.weight || 0) || [0])),
        };
      })
      .sort((a, b) => a.rawDate - b.rawDate);
  };

  const renderDynamicInputs = (
    type: ExerciseTrackingType,
    exIdx: number,
    setIdx: number,
    currentSet: any,
    isCustom = false
  ) => {
    const style =
      "h-8 text-xs text-center bg-background border-input text-foreground focus:border-primary focus:ring-1 focus:ring-primary rounded-md transition-all duration-300";
    const upd = (k: string, v: number) =>
      isCustom
        ? updateCustomInputVal(exIdx, setIdx, k, v)
        : updateInputVal(exIdx, setIdx, k, v);
    return type === "Weight + Reps" ? (
      <>
        <Input
          type="number"
          placeholder="kg"
          value={currentSet.weight || ""}
          className={style}
          onChange={(e) => upd("weight", parseFloat(e.target.value) || 0)}
        />
        <Input
          type="number"
          placeholder="Reps"
          value={currentSet.reps || ""}
          className={style}
          onChange={(e) => upd("reps", parseInt(e.target.value) || 0)}
        />
      </>
    ) : (
      <div className="col-span-2 text-center text-xs text-muted-foreground">
        Custom params loaded
      </div>
    );
  };

  if (!user) return <Login />;

  return (
    <div className="min-h-screen bg-background text-foreground flex overflow-hidden transition-colors duration-300 relative">
      {/* 1. BACKDROP OVERLAY: Fades in smoothly, clicks to close */}
      <div
        className={`fixed inset-0 z-40 bg-background/80 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${
          isSidebarOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setIsSidebarOpen(false)}
      />

      {/* 2. SLIDING SIDEBAR CONSOLE PANEL */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-72 bg-card border-r border-border p-6 flex flex-col justify-between transition-transform duration-300 ease-out transform ${
          isSidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              <span className="font-mono font-black tracking-wider text-sm text-foreground">
                CONSOLE
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:bg-foreground hover:text-background p-1.5 h-auto transition-all"
              onClick={() => setIsSidebarOpen(false)}
            >
              ✕
            </Button>
          </div>

          <nav className="space-y-2">
            {(["current", "sandbox", "calendar", "profile"] as const).map(
              (v) => {
                const labels = {
                  current: "⚡ Current Agenda",
                  sandbox: "🛠️ Workout Sandbox",
                  calendar: "📅 Past Logs",
                  profile: "👤 Operator Profile",
                };
                return (
                  <button
                    key={v}
                    onClick={() => {
                      setActiveView(v);
                      setIsSidebarOpen(false);
                    }}
                    className={`w-full text-left p-3 rounded-lg text-xs font-bold tracking-wider uppercase font-mono transition-all duration-300 border border-transparent ${
                      activeView === v
                        ? "bg-primary text-primary-foreground hover:bg-primary-foreground hover:text-primary hover:border-primary shadow-sm"
                        : "text-muted-foreground hover:bg-foreground hover:text-background"
                    }`}
                  >
                    {labels[v]}
                  </button>
                );
              }
            )}
          </nav>
        </div>

        <div className="border-t border-border pt-4 space-y-3">
          <div className="text-[10px] text-muted-foreground font-mono px-1">
            OPERATIVE:{" "}
            <span className="text-foreground block truncate">
              {user?.email}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full text-xs text-destructive border-destructive/40 hover:bg-destructive hover:text-destructive-foreground transition-all duration-300"
            onClick={() => signOut(auth)}
          >
            TERMINATE SESSION
          </Button>
        </div>
      </aside>

      {/* 3. MAIN APPLICATION CONTENT FRAME (Blurs & Squeezes when sidebar opens) */}
      <div
        className={`flex flex-col flex-1 min-h-screen w-full transition-all duration-300 ease-in-out origin-center ${
          isSidebarOpen
            ? "blur-none scale-[0.99] opacity-90 pointer-events-none"
            : "blur-none scale-100 opacity-100"
        }`}
      >
        {/* HUD Bar Navigation */}
        <header className="border-b border-border bg-card h-16 flex justify-between items-center px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="text-muted-foreground hover:bg-foreground hover:text-background transition-all duration-300 font-bold text-lg p-1.5 rounded"
            >
              ☰
            </button>
            <span className="text-xl md:text-2xl font-black tracking-wider text-primary drop-shadow-sm transition-all duration-300 hover:scale-105 cursor-default">
              ⚡ FlexTracker
            </span>
          </div>

          <div className="flex items-center gap-5">
            {/* Clickable Streak Navigation Link */}
            <button
              onClick={() => setActiveView("profile")}
              className="flex items-center gap-2 group focus:outline-none select-none transition-transform active:scale-95"
              title="View Analytics & Consistency Radar"
            >
              {userWorkoutStreak > 0 ? (
                /* Lit Flame State: Gradient Fill + Glow */
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    className="w-5 h-5 animate-pulse drop-shadow-[0_2px_6px_rgba(249,115,22,0.5)] transition-all group-hover:scale-105"
                  >
                    <path
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      fill="url(#headerFlameGradient)"
                    />
                    <path
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      fill="#ffffff"
                      opacity="0.25"
                    />
                    <defs>
                      <linearGradient
                        id="headerFlameGradient"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor="#ff7a00" />
                        <stop offset="100%" stopColor="#ffbc00" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span className="text-base font-bold text-orange-500 font-mono transition-colors group-hover:text-orange-400">
                    {userWorkoutStreak}
                  </span>
                </>
              ) : (
                /* Unlit Streak State */
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2.25"
                    stroke="currentColor"
                    className="w-5 h-5 text-muted-foreground transition-colors group-hover:text-foreground"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z"
                    />
                  </svg>
                  <span className="text-base font-medium text-muted-foreground font-mono transition-colors group-hover:text-foreground">
                    0
                  </span>
                </>
              )}
            </button>

            {/* System Action Node Channels */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="text-[11px] font-mono font-semibold text-muted-foreground hover:bg-foreground hover:text-background transition-all duration-300 bg-muted px-2.5 py-1 rounded border border-border"
            >
              {isDarkMode ? "☀️ LIGHT" : "🌙 DARK"}
            </button>
          </div>
        </header>

        {/* View Router Mount Controller */}
        <main className="flex-1 p-6 max-w-6xl w-full mx-auto">
          {activeView === "current" && (
            <AgendaView
              userName={user?.displayName || "Athlete"}
              todayDayName={todayDayName}
              sessionsCompletedTodayCount={sessionsCompletedTodayCount}
              loading={loading}
              todayAgenda={todayAgenda}
              hasMutatedBlueprint={hasMutatedBlueprint}
              sessionStartTime={sessionStartTime}
              setSessionStartTime={setSessionStartTime}
              elapsedTime={elapsedTime}
              formatTime={formatTime}
              syncAppEngine={syncAppEngine}
              setActiveView={setActiveView}
              clearCurrentRoutine={clearCurrentRoutine}
              handleCommitVerification={() => {
                if (hasMutatedBlueprint) setShowReconciliationModal(true);
                else finalizeSessionLog(false);
              }}
              setSwappingExerciseIndex={setSwappingExerciseIndex}
              setSwapName={setSwapName}
              setSwapTrackingType={setSwapTrackingType}
              deleteExerciseFromAgenda={deleteExerciseFromAgenda}
              renderDynamicInputs={renderDynamicInputs}
              toggleSetCheckbox={toggleSetCheckbox}
              updateInputVal={updateInputVal}
            />
          )}

          {activeView === "sandbox" && (
            <SandboxView
              sessionsCompletedTodayCount={sessionsCompletedTodayCount}
              customWorkoutName={customWorkoutName}
              setCustomWorkoutName={setCustomWorkoutName}
              selectedGhostWorkoutId={selectedGhostWorkoutId}
              setSelectedGhostWorkoutId={setSelectedGhostWorkoutId}
              historyLogs={historyLogs}
              sessionStartTime={sessionStartTime}
              setSessionStartTime={setSessionStartTime}
              elapsedTime={elapsedTime}
              formatTime={formatTime}
              isScratchpadOpen={isScratchpadOpen}
              setIsScratchpadOpen={setIsScratchpadOpen}
              scratchpadText={scratchpadText}
              setScratchpadText={setScratchpadText}
              handleParseScratchpad={handleParseScratchpad}
              newExerciseName={newExerciseName}
              setNewExerciseName={setNewExerciseName}
              newExerciseType={newExerciseType}
              setNewExerciseType={setNewExerciseType}
              pushExerciseToCustomStack={pushExerciseToCustomStack}
              customSessionExercises={customSessionExercises}
              activeGhostWorkout={historyLogs.find(
                (l) => l.id === selectedGhostWorkoutId
              )}
              addSetToCustomExercise={addSetToCustomExercise}
              deleteExerciseFromCustomStack={deleteExerciseFromCustomStack}
              toggleCustomSetCheckbox={toggleCustomSetCheckbox}
              commitCustomScratchWorkout={commitCustomScratchWorkout}
              renderDynamicInputs={renderDynamicInputs}
              setActiveView={setActiveView}
              resetTimer={resetTimer}
            />
          )}

          {activeView === "calendar" && (
            <PastWorkoutsView
              selectedCalendarDate={selectedCalendarDate}
              setSelectedCalendarDate={setSelectedCalendarDate}
              filteredCalendarWorkouts={historyLogs.filter(
                (l) => l.date?.split("T")[0] === selectedCalendarDate
              )}
              deleteHistoryItem={deleteHistoryItem}
              formatTime={formatTime}
            />
          )}

          {activeView === "profile" && (
            <UserProfileView
              generateHeatmapMatrix={generateHeatmapMatrix}
              distinctWeightedExercises={Array.from(
                new Set(
                  historyLogs
                    .flatMap((l) => l.exercises || [])
                    .map((e) => e.exerciseName)
                )
              )}
              selectedChartExercise={selectedChartExercise}
              setSelectedChartExercise={setSelectedChartExercise}
              chartData={generateChartPoints()}
              isDarkMode={isDarkMode}
              userWorkoutStreak={userWorkoutStreak}
            />
          )}
        </main>
      </div>

      {/* MODAL 1: SWAP CONTROL */}
      {swappingExerciseIndex !== null && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-card p-6 rounded-lg max-w-xs w-full space-y-4 border border-border shadow-2xl">
            <h3 className="text-primary font-bold uppercase">Swap Setup</h3>
            <Input
              value={swapName}
              onChange={(e) => setSwapName(e.target.value)}
              className="text-xs bg-background text-foreground border-input focus:border-primary focus:ring-1 focus:ring-primary transition-all duration-300"
            />
            <Button
              size="sm"
              onClick={executeExerciseSubstitution}
              className="w-full bg-primary text-primary-foreground hover:bg-primary-foreground hover:text-primary border border-transparent hover:border-primary font-bold transition-all duration-300"
            >
              Apply
            </Button>
          </div>
        </div>
      )}

      {/* MODAL 2: CORE BLUEPRINT RECONCILIATION */}
      {showReconciliationModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-card p-6 rounded-xl max-w-sm w-full text-center space-y-4 border border-border shadow-2xl">
            <h3 className="text-primary font-black">
              MUTATE MASTER BLUEPRINT?
            </h3>
            <p className="text-xs text-muted-foreground">
              Save structural changes to templates permanently?
            </p>
            <div className="flex gap-2">
              <Button
                className="w-full bg-muted text-foreground hover:bg-foreground hover:text-background border border-transparent transition-all duration-300"
                variant="outline"
                onClick={() => finalizeSessionLog(false)}
              >
                Just This Session
              </Button>
              <Button
                className="w-full bg-primary text-primary-foreground hover:bg-primary-foreground hover:text-primary border border-transparent hover:border-primary font-bold transition-all duration-300"
                onClick={() => finalizeSessionLog(true)}
              >
                Mutate Master
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
