import { useState, useEffect, useRef } from "react"
import { db } from "@/firebase/config"
import { collection, query, where, getDocs } from "firebase/firestore"
import { useAuth } from "@/context/AuthContext"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Exercise, Workout, ExerciseTrackingType } from "@/types"

interface ExerciseRowProps {
  ex: Exercise
  exIdx: number
  updateInputVal: (exIdx: number, setIdx: number, key: string, value: number) => void
  toggleSetCheckbox: (exIdx: number, setIdx: number) => void
  renderDynamicInputs: (type: ExerciseTrackingType, exIdx: number, setIdx: number, currentSet: any) => React.ReactNode
}

export default function ExerciseRow({ ex, exIdx, updateInputVal, toggleSetCheckbox, renderDynamicInputs }: ExerciseRowProps) {
  const { user } = useAuth()
  const [lastPerformance, setLastPerformance] = useState<string | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null)
  const [stopwatchActive, setStopwatchActive] = useState(false)
  const [stopwatchTime, setStopwatchTime] = useState(0)

  const stopwatchIntervalRef = useRef<any>(null)
  const restTimerTimeoutRef = useRef<any>(null)

  useEffect(() => {
    if (stopwatchActive) {
      stopwatchIntervalRef.current = setInterval(() => {
        setStopwatchTime((prev) => prev + 1)
      }, 1000)
    } else {
      if (stopwatchIntervalRef.current) clearInterval(stopwatchIntervalRef.current)
    }
    return () => { if (stopwatchIntervalRef.current) clearInterval(stopwatchIntervalRef.current) }
  }, [stopwatchActive])

  useEffect(() => {
    if (timerSeconds === null) return
    if (timerSeconds <= 0) {
      setTimerSeconds(null)
      return
    }
    restTimerTimeoutRef.current = setTimeout(() => {
      setTimerSeconds(prev => (prev !== null ? prev - 1 : null))
    }, 1000)
    return () => { if (restTimerTimeoutRef.current) clearTimeout(restTimerTimeoutRef.current) }
  }, [timerSeconds])

  const fetchProgressionHistory = async () => {
    if (!user || lastPerformance) {
      setShowHistory(!showHistory)
      return
    }
    try {
      const q = query(collection(db, "workouts"), where("userId", "==", user.uid), where("isCompletedLog", "==", true))
      const querySnapshot = await getDocs(q)
      let matchingSetsSummary: string[] = []
      let lastLoggedDate: string = ""
      const historicalWorkouts: Workout[] = []

      querySnapshot.forEach((doc) => { historicalWorkouts.push(doc.data() as Workout) })
      historicalWorkouts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

      for (const workout of historicalWorkouts) {
        const foundEx = workout.exercises?.find(
          (e) => e.exerciseName.trim().toLowerCase() === ex.exerciseName.trim().toLowerCase()
        )
        if (foundEx && foundEx.sets && foundEx.sets.length > 0) {
          lastLoggedDate = new Date(workout.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
          matchingSetsSummary = foundEx.sets.map((s, idx) => {
            if (foundEx.trackingType === "Weight + Reps") return `S${idx + 1}: ${s.weight}kg × ${s.reps}`
            if (foundEx.trackingType === "Distance + Time") return `S${idx + 1}: ${s.distance}km in ${s.timeMinutes}m`
            if (foundEx.trackingType === "Time Only") return `S${idx + 1}: ${s.timeMinutes}m ${s.timeSeconds}s`
            return `S${idx + 1}: ${s.reps}R`
          })
          break
        }
      }
      setLastPerformance(matchingSetsSummary.length > 0 ? `Last hit (${lastLoggedDate}): ${matchingSetsSummary.join(" | ")}` : "No prior history discovered.")
      setShowHistory(true)
    } catch (err) {
      console.error(err)
    }
  }

  const handleCheckAction = (setIdx: number) => {
    const isCurrentlyCompleted = ex.sets[setIdx].completed
    toggleSetCheckbox(exIdx, setIdx)
    if (!isCurrentlyCompleted) {
      if (restTimerTimeoutRef.current) clearTimeout(restTimerTimeoutRef.current)
      setTimerSeconds(60)
    }
  }

  return (
    <div className="space-y-3 border-b border-zinc-800 pb-5 last:border-0 last:pb-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {/* FIXED: High Contrast white text for Exercise Name */}
            <h3 className="font-black text-lg text-zinc-100 tracking-tight">{ex.exerciseName}</h3>
            {/* FIXED: Theme-matching Badge styling */}
            <span className="text-[10px] uppercase tracking-wider font-mono font-bold bg-zinc-800 text-zinc-300 border border-zinc-700 px-2 py-0.5 rounded">
              {ex.trackingType}
            </span>
          </div>
          {/* FIXED: Yellow-accent history link */}
          <button 
            type="button" 
            onClick={fetchProgressionHistory} 
            className="text-xs text-yellow-400/80 hover:text-yellow-400 font-mono mt-1 flex items-center gap-1 transition-colors"
          >
            📊 {showHistory ? "Hide Progression History" : "Check Previous Stats"}
          </button>
        </div>

        {/* FIXED: Mismatched timer control panel rewritten to fit dark mode framework */}
        <div className="flex items-center gap-1 bg-zinc-950 border border-zinc-800 p-1 rounded-lg w-max self-start sm:self-auto">
          <span className="text-xs font-mono font-bold text-zinc-300 px-2">⏱️ {Math.floor(stopwatchTime / 60)}:{(stopwatchTime % 60).toString().padStart(2, '0')}</span>
          <Button 
            type="button" 
            variant="ghost" 
            className={`h-7 text-[10px] font-mono uppercase tracking-wider px-2 rounded ${stopwatchActive ? "text-red-400 hover:text-red-300" : "text-yellow-400 hover:text-yellow-300"}`}
            onClick={() => setStopwatchActive(!stopwatchActive)}
          >
            {stopwatchActive ? "Pause" : "Start"}
          </Button>
          <Button 
            type="button" 
            variant="ghost" 
            className="h-7 text-[10px] font-mono text-zinc-500 hover:text-zinc-300 px-2"
            onClick={() => { setStopwatchActive(false); setStopwatchTime(0); }}
          >
            Reset
          </Button>
        </div>
      </div>

      {showHistory && lastPerformance && (
        <div className="bg-yellow-400/10 border border-yellow-400/20 rounded-md p-2.5 text-xs font-mono text-yellow-400">
          {lastPerformance}
        </div>
      )}

      {timerSeconds !== null && (
        <div className="bg-yellow-400 text-black font-black text-xs px-3 py-1.5 rounded-md flex justify-between items-center shadow-md animate-pulse">
          <span>⏳ REST INTERVAL ACTIVE — BREATHE</span>
          <span className="font-mono tracking-widest">{timerSeconds}s</span>
        </div>
      )}

      <div className="space-y-2">
        {ex.sets?.map((set, setIdx) => (
          /* FIXED: Flipped background matrix from blinding white to stealth obsidian black rows */
          <div 
            key={setIdx} 
            className={`grid grid-cols-4 gap-2 items-center p-2 rounded-lg border transition-all ${
              set.completed 
                ? "bg-emerald-950/30 border-emerald-500/40" 
                : "bg-zinc-950 border-zinc-800/80"
            }`}
          >
            <span className="text-xs font-mono font-bold text-zinc-500 pl-1">SET {setIdx + 1}</span>
            {renderDynamicInputs(ex.trackingType, exIdx, setIdx, set)}
            <div className="flex justify-end pr-1">
              <Checkbox 
                checked={set.completed} 
                onCheckedChange={() => handleCheckAction(setIdx)} 
                className="h-5 w-5 border-zinc-700 data-[state=checked]:bg-yellow-400 data-[state=checked]:border-yellow-400 data-[state=checked]:text-black"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}