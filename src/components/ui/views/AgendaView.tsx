import { Workout, ExerciseTrackingType } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import SchedulePrescriptionModal from "@/components/ui/SchedulePrescriptionModal";
import ExerciseRow from "@/components/ui/ExerciseRow";

interface AgendaViewProps {
  userName: string;
  todayDayName: string;
  sessionsCompletedTodayCount: number;
  loading: boolean;
  todayAgenda: Workout | null;
  hasMutatedBlueprint: boolean;
  sessionStartTime: number | null;
  setSessionStartTime: (time: number | null) => void;
  elapsedTime: number;
  formatTime: (sec: number) => string;
  syncAppEngine: () => void;
  setActiveView: (view: "current" | "sandbox" | "profile" | "calendar") => void;
  clearCurrentRoutine: () => void;
  handleCommitVerification: () => void;
  setSwappingExerciseIndex: (idx: number | null) => void;
  setSwapName: (name: string) => void;
  setSwapTrackingType: (type: ExerciseTrackingType) => void;
  deleteExerciseFromAgenda: (idx: number) => void;
  renderDynamicInputs: (
    type: ExerciseTrackingType,
    exIdx: number,
    setIdx: number,
    currentSet: any,
    isCustom: boolean
  ) => React.ReactNode;
  toggleSetCheckbox: (exIdx: number, setIdx: number) => void;
  updateInputVal: (
    exIdx: number,
    setIdx: number,
    key: string,
    val: number
  ) => void;
}

export default function AgendaView({
  userName,
  todayDayName,
  sessionsCompletedTodayCount,
  loading,
  todayAgenda,
  hasMutatedBlueprint,
  sessionStartTime,
  setSessionStartTime,
  elapsedTime,
  formatTime,
  syncAppEngine,
  setActiveView,
  clearCurrentRoutine,
  handleCommitVerification,
  setSwappingExerciseIndex,
  setSwapName,
  setSwapTrackingType,
  deleteExerciseFromAgenda,
  renderDynamicInputs,
  toggleSetCheckbox,
  updateInputVal,
}: AgendaViewProps) {
  if (sessionsCompletedTodayCount >= 2) {
    return (
      <div className="border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/10 rounded-xl p-8 sm:p-12 text-center space-y-8 shadow-2xl animate-fadeIn">
        <div className="space-y-3">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-500/20 border border-red-300 dark:border-red-500/50 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-6">
            ✕
          </div>
          <h2 className="text-2xl font-black uppercase tracking-tight text-red-700 dark:text-red-400">
            Total Logging Capacity Full
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 text-sm max-w-md mx-auto">
            You have completed your maximum 2 session logs for today. Agenda
            pipelines are locked.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-fadeIn">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl shadow-lg">
        <div>
          {/* Change user?.displayName to userName */}
          <h1 className="text-2xl font-black uppercase tracking-tight">
            Welcome back, {userName || "Athlete"}!
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium mt-0.5">
            Operative Track Interval Mode // {todayDayName}
          </p>
        </div>
        <SchedulePrescriptionModal onPrescriptionAdded={syncAppEngine} />
      </div>

      <section className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-bold tracking-widest font-mono uppercase text-yellow-500 flex items-center gap-2">
            <span className="w-2 h-2 bg-yellow-500 rounded-full" />
            TARGET WORKOUT SESSION
            {hasMutatedBlueprint && (
              <span className="text-[10px] font-mono bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 px-2 py-0.5 border border-orange-200 dark:border-orange-500/30 rounded uppercase">
                Altered Swap Variant
              </span>
            )}
          </h2>
          <Button
            variant="link"
            size="sm"
            onClick={() => setActiveView("sandbox")}
            className="text-xs font-mono text-yellow-500/80 hover:text-yellow-500 p-0"
          >
            🎛️ Go to Sandbox instead
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-zinc-400 dark:text-zinc-500 font-mono text-xs animate-pulse">
            Syncing partitions...
          </div>
        ) : !todayAgenda ? (
          <div className="border border-dashed border-zinc-300 dark:border-zinc-800 rounded-xl p-12 text-center bg-zinc-50 dark:bg-zinc-950/40">
            <p className="text-zinc-600 dark:text-zinc-400 font-bold uppercase text-sm tracking-tight">
              No Active Routine Programmed
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-600 mt-1 max-w-xs mx-auto">
              Deploy a template frame using Schedule or jump straight over into
              Sandbox Mode.
            </p>
          </div>
        ) : (
          <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden text-zinc-900 dark:text-zinc-100">
            <CardHeader className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800/60 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-xl font-black text-yellow-500 uppercase tracking-tight">
                  {todayAgenda.workoutName}
                </CardTitle>
                <CardDescription className="text-zinc-500 font-mono text-[11px] uppercase tracking-wider mt-0.5">
                  {sessionStartTime
                    ? "Metrics Capture Active"
                    : "Waiting for interaction..."}
                </CardDescription>
              </div>
              <div className="flex gap-2 w-full sm:w-auto items-center">
                {!sessionStartTime ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-yellow-200 text-yellow-600 dark:border-yellow-500/40 dark:text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-950/20 font-mono font-bold text-xs uppercase h-9 px-4 transition-colors w-full sm:w-auto"
                    onClick={() => setSessionStartTime(Date.now())}
                  >
                    Start Clock
                  </Button>
                ) : (
                  <div className="flex items-center gap-2 h-9 px-4 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded font-mono font-bold text-yellow-600 dark:text-yellow-500 text-xs">
                    <span className="w-1.5 h-1.5 bg-yellow-500 rounded-full animate-pulse" />
                    {formatTime(elapsedTime)}
                  </div>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white font-mono font-bold text-xs uppercase h-9 px-3 transition-colors"
                  onClick={clearCurrentRoutine}
                >
                  Clear
                </Button>
                <Button
                  size="sm"
                  className="bg-yellow-500 hover:bg-yellow-600 text-black font-black text-xs uppercase tracking-wider h-9 px-4 rounded transition-colors"
                  onClick={handleCommitVerification}
                >
                  Commit
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-8 bg-white/50 dark:bg-zinc-900/50">
              {todayAgenda.exercises.map((ex, exIdx) => (
                <div
                  key={exIdx}
                  className="bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200 dark:border-zinc-800/60 p-4 rounded-xl relative space-y-4"
                >
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h4 className="font-black text-zinc-800 dark:text-zinc-200 text-sm tracking-tight uppercase">
                        {ex.exerciseName}
                      </h4>
                      <p className="text-[10px] font-mono text-zinc-500 uppercase">
                        {ex.trackingType}
                      </p>
                    </div>
                    <div className="flex gap-2 items-center">
                      <button
                        type="button"
                        onClick={() => {
                          setSwappingExerciseIndex(exIdx);
                          setSwapName(ex.exerciseName);
                          setSwapTrackingType(ex.trackingType);
                        }}
                        className="text-[10px] font-mono font-bold border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 hover:text-yellow-500 hover:border-yellow-500/40 px-2 py-1 rounded"
                      >
                        🔄 Swap
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExerciseFromAgenda(exIdx)}
                        className="text-[10px] font-mono font-bold border border-zinc-300 dark:border-red-900/50 bg-white dark:bg-zinc-900 text-zinc-500 hover:text-red-500 hover:border-red-500/40 px-2 py-1 rounded"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                  <ExerciseRow
                    ex={ex}
                    exIdx={exIdx}
                    updateInputVal={updateInputVal}
                    toggleSetCheckbox={toggleSetCheckbox}
                    renderDynamicInputs={(t, ei, si, cs) =>
                      renderDynamicInputs(t, ei, si, cs, false)
                    }
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
