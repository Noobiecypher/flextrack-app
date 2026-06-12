import { Workout, ExerciseTrackingType } from "@/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

interface SandboxViewProps {
  sessionsCompletedTodayCount: number
  customWorkoutName: string
  setCustomWorkoutName: (name: string) => void
  selectedGhostWorkoutId: string
  setSelectedGhostWorkoutId: (id: string) => void
  historyLogs: Workout[]
  sessionStartTime: number | null
  setSessionStartTime: (time: number | null) => void
  elapsedTime: number
  formatTime: (sec: number) => string
  isScratchpadOpen: boolean
  setIsScratchpadOpen: (open: boolean) => void
  scratchpadText: string
  setScratchpadText: (text: string) => void
  handleParseScratchpad: () => void
  newExerciseName: string
  setNewExerciseName: (name: string) => void
  newExerciseType: ExerciseTrackingType
  setNewExerciseType: (type: ExerciseTrackingType) => void
  pushExerciseToCustomStack: () => void
  customSessionExercises: any[]
  activeGhostWorkout: Workout | undefined
  addSetToCustomExercise: (idx: number) => void
  deleteExerciseFromCustomStack: (idx: number) => void
  toggleCustomSetCheckbox: (exIdx: number, setIdx: number) => void
  commitCustomScratchWorkout: () => void
  renderDynamicInputs: (type: ExerciseTrackingType, exIdx: number, setIdx: number, currentSet: any, isCustom: boolean) => React.ReactNode
  setActiveView: (view: "current" | "sandbox" | "profile" | "calendar") => void
  resetTimer: () => void
}

export default function SandboxView({
  sessionsCompletedTodayCount,
  customWorkoutName,
  setCustomWorkoutName,
  selectedGhostWorkoutId,
  setSelectedGhostWorkoutId,
  historyLogs,
  sessionStartTime,
  setSessionStartTime,
  elapsedTime,
  formatTime,
  isScratchpadOpen,
  setIsScratchpadOpen,
  scratchpadText,
  setScratchpadText,
  handleParseScratchpad,
  newExerciseName,
  setNewExerciseName,
  newExerciseType,
  setNewExerciseType,
  pushExerciseToCustomStack,
  customSessionExercises,
  activeGhostWorkout,
  addSetToCustomExercise,
  deleteExerciseFromCustomStack,
  toggleCustomSetCheckbox,
  commitCustomScratchWorkout,
  renderDynamicInputs,
  setActiveView,
  resetTimer
}: SandboxViewProps) {
  if (sessionsCompletedTodayCount >= 2) {
    return (
      <div className="border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/10 rounded-xl p-8 sm:p-12 text-center space-y-4 shadow-xl animate-fadeIn">
        <h3 className="text-lg font-black uppercase text-red-700 dark:text-red-400">Sandbox Metrics Locked</h3>
        <p className="text-zinc-600 dark:text-zinc-400 text-xs max-w-sm mx-auto font-medium">Sandbox compilation overridden for the remainder of this calendar day.</p>
      </div>
    )
  }

  return (
    <section className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-bold tracking-widest font-mono uppercase text-yellow-500 flex items-center gap-2">
          <span className="w-2 h-2 bg-yellow-500 rounded-full" />
          Freeform Sandbox Board
        </h2>
        <Button size="sm" variant="ghost" className="text-zinc-500 font-mono text-[10px] uppercase" onClick={() => { resetTimer(); setSelectedGhostWorkoutId(""); setActiveView("current"); }}>Abort & Return</Button>
      </div>

      <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xl overflow-hidden">
        <CardHeader className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800/60 py-4 flex flex-col md:flex-row justify-between gap-4">
          <div className="space-y-3 flex-1">
            <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-bold">Freestyle Header Identifier</label>
            <Input value={customWorkoutName} onChange={e => setCustomWorkoutName(e.target.value)} className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800 font-black text-yellow-500 text-sm" />
          </div>

          <div className="space-y-3 flex-1 md:max-w-xs">
            <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-bold">👻 Ghost Target</label>
            <select value={selectedGhostWorkoutId} onChange={e => setSelectedGhostWorkoutId(e.target.value)} className="w-full h-10 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-xs rounded px-2 text-zinc-700 dark:text-zinc-300">
              <option value="">No Faded Target Active</option>
              {historyLogs.map(log => (
                <option key={log.id} value={log.id}>{log.workoutName} ({new Date(log.date || "").toLocaleDateString()})</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 self-start md:self-end">
            {!sessionStartTime ? (
              <Button size="sm" variant="outline" className="border-yellow-200 text-yellow-600 dark:border-yellow-500/40 dark:text-yellow-500 h-10 px-4" onClick={() => setSessionStartTime(Date.now())}>Start Clock</Button>
            ) : (
              <div className="flex items-center gap-2 h-10 px-4 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded font-mono font-bold text-yellow-600 dark:text-yellow-500 text-xs">
                {formatTime(elapsedTime)}
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950">
            <button type="button" onClick={() => setIsScratchpadOpen(!isScratchpadOpen)} className="w-full text-left px-4 py-3 bg-zinc-100 dark:bg-zinc-900 flex justify-between items-center text-xs font-bold font-mono text-zinc-600 dark:text-zinc-400 uppercase">
              <span>📝 Quick-Paste Plaintext Parser Console</span>
              <span>{isScratchpadOpen ? "▲ Close" : "▼ Expand"}</span>
            </button>
            {isScratchpadOpen && (
              <div className="p-4 space-y-3">
                <textarea value={scratchpadText} onChange={e => setScratchpadText(e.target.value)} placeholder="Bench Press 3*10 @ 50" rows={4} className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded p-2.5 font-mono text-xs" />
                <Button onClick={handleParseScratchpad} className="bg-yellow-500 hover:bg-yellow-600 text-black text-xs font-bold uppercase w-full">Execute Parse</Button>
              </div>
            )}
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <Input placeholder="Exercise Item Name" value={newExerciseName} onChange={e => setNewExerciseName(e.target.value)} className="bg-white dark:bg-zinc-900 text-xs" />
              <select value={newExerciseType} onChange={e => setNewExerciseType(e.target.value as ExerciseTrackingType)} className="bg-white dark:bg-zinc-900 text-xs px-2 rounded">
                <option value="Weight + Reps">Weight + Reps</option>
                <option value="Distance + Time">Distance + Time</option>
                <option value="Time Only">Time Only</option>
                <option value="Reps Only">Reps Only</option>
              </select>
              <Button onClick={pushExerciseToCustomStack} className="bg-yellow-500 text-black text-xs font-bold uppercase">Inject Block</Button>
            </div>
          </div>

          {customSessionExercises.length > 0 && (
            <div className="space-y-4 pt-2">
              {customSessionExercises.map((ex, exIdx) => {
                const ghostExercise = activeGhostWorkout?.exercises?.find(ge => ge.exerciseName.toLowerCase() === ex.exerciseName.toLowerCase())
                return (
                  <div key={exIdx} className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-4 rounded-xl space-y-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-black text-xs uppercase text-zinc-800 dark:text-zinc-200 flex items-center gap-2">{ex.exerciseName}</h4>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => addSetToCustomExercise(exIdx)} className="text-[10px] font-mono border border-zinc-300 dark:border-zinc-800 px-2 py-0.5 rounded">➕ Set</button>
                        <button type="button" onClick={() => deleteExerciseFromCustomStack(exIdx)} className="text-[10px] font-mono text-red-500 border border-zinc-300 dark:border-zinc-800 px-2 py-0.5 rounded">🗑️</button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {ex.sets.map((set: any, setIdx: number) => {
                        const ghostSet = ghostExercise?.sets?.[setIdx]
                        return (
                          <div key={setIdx} className="grid grid-cols-5 items-center gap-2 bg-white dark:bg-zinc-900/40 p-2 rounded-lg border">
                            <span className="text-[10px] font-mono text-zinc-500 text-center">SET {setIdx + 1}</span>
                            {renderDynamicInputs(ex.trackingType, exIdx, setIdx, set, true)}
                            <div className="flex justify-center">
                              <input type="checkbox" checked={set.completed} onChange={() => toggleCustomSetCheckbox(exIdx, setIdx)} className="w-4 h-4 accent-yellow-500" />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
              <Button onClick={commitCustomScratchWorkout} className="w-full bg-yellow-500 text-black uppercase font-black text-xs py-5">Commit Sandbox Session</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  )
}