import { Workout } from "@/types"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface PastWorkoutsViewProps {
  selectedCalendarDate: string
  setSelectedCalendarDate: (date: string) => void
  filteredCalendarWorkouts: Workout[]
  deleteHistoryItem: (id: string) => void
  formatTime: (sec: number) => string
}

export default function PastWorkoutsView({
  selectedCalendarDate,
  setSelectedCalendarDate,
  filteredCalendarWorkouts,
  deleteHistoryItem,
  formatTime
}: PastWorkoutsViewProps) {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl shadow-lg space-y-4">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight">Historical Ledger Calendar</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Select a timeline parameter checkpoint node.</p>
        </div>
        <div className="max-w-xs space-y-1.5">
          <Input type="date" value={selectedCalendarDate} onChange={(e) => setSelectedCalendarDate(e.target.value)} className="font-mono text-sm dark:[color-scheme:dark]" />
        </div>
      </div>

      <div className="space-y-4">
        {filteredCalendarWorkouts.length === 0 ? (
          <div className="border border-zinc-200 dark:border-zinc-900 rounded-xl p-8 text-center font-mono text-xs text-zinc-500 italic">
            No completed workout records located inside database partition for this tracking date node.
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredCalendarWorkouts.map((log) => (
              <Card key={log.id} className="bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800 overflow-hidden relative shadow-md text-zinc-100">
                <button onClick={() => log.id && deleteHistoryItem(log.id)} className="absolute top-4 right-4 text-zinc-400 hover:text-red-500">
                  🗑️
                </button>
                <CardHeader className="bg-zinc-50 dark:bg-zinc-900 pb-3 flex flex-row items-center justify-between pr-10">
                  <CardTitle className="text-base font-black uppercase text-yellow-500 tracking-tight">{log.workoutName}</CardTitle>
                  {log.durationSeconds && <span className="text-[10px] font-mono text-zinc-500 bg-zinc-100 dark:bg-zinc-950 px-2 py-1 rounded">⏱️ {formatTime(log.durationSeconds)}</span>}
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  {log.exercises?.map((ex, i) => (
                    <div key={i} className="border-t border-zinc-200 dark:border-zinc-800/80 pt-3 first:border-0 first:pt-0">
                      <span className="font-extrabold text-zinc-800 dark:text-zinc-300 block mb-1 text-xs">{ex.exerciseName.toUpperCase()}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {ex.sets?.map((s, sIdx) => (
                          <span key={sIdx} className="bg-zinc-100 dark:bg-zinc-950 px-2 py-0.5 rounded font-mono text-[10px] text-zinc-400">
                            {ex.trackingType === "Weight + Reps" && `${s.weight}kg × ${s.reps}`}
                            {ex.trackingType === "Time Only" && `${s.timeMinutes}m ${s.timeSeconds}s`}
                            {ex.trackingType === "Reps Only" && `${s.reps}R`}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}