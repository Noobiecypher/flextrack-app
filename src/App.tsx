import { useEffect, useState, useMemo } from "react"
import { useAuth } from "@/context/AuthContext"
import { auth, db } from "@/firebase/config"
import { signOut } from "firebase/auth"
import { collection, query, where, getDocs, deleteDoc, doc, addDoc, updateDoc } from "firebase/firestore"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import Login from "@/pages/Login"
import SchedulePrescriptionModal from "@/components/ui/SchedulePrescriptionModal"
import ExerciseRow from "@/components/ui/ExerciseRow"
import { Workout, ExerciseTrackingType } from "@/types"

type ActiveView = "current" | "sandbox" | "profile" | "calendar"

function App() {
  const { user } = useAuth()
  const [historyLogs, setHistoryLogs] = useState<Workout[]>([])
  const [todayAgenda, setTodayAgenda] = useState<Workout | null>(null)
  const [loading, setLoading] = useState(true)
  
  const [activeView, setActiveView] = useState<ActiveView>("current")
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(true)
  
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  )

  const [selectedChartExercise, setSelectedChartExercise] = useState<string>("")
  const [swappingExerciseIndex, setSwappingExerciseIndex] = useState<number | null>(null)
  const [swapName, setSwapName] = useState("")
  const [swapTrackingType, setSwapTrackingType] = useState<ExerciseTrackingType>("Weight + Reps")
  const [hasMutatedBlueprint, setHasMutatedBlueprint] = useState(false)
  const [showReconciliationModal, setShowReconciliationModal] = useState(false)

  const [sessionsCompletedTodayCount, setSessionsCompletedTodayCount] = useState<number>(0)

  const [customSessionExercises, setCustomSessionExercises] = useState<any[]>([])
  const [customWorkoutName, setCustomWorkoutName] = useState("Custom Sandbox Session")
  const [newExerciseName, setNewExerciseName] = useState("")
  const [newExerciseType, setNewExerciseType] = useState<ExerciseTrackingType>("Weight + Reps")

  const [scratchpadText, setScratchpadText] = useState("")
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false)
  const [selectedGhostWorkoutId, setSelectedGhostWorkoutId] = useState<string>("")

  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null)
  const [elapsedTime, setElapsedTime] = useState<number>(0)

  const todayDayName = new Date().toLocaleDateString("en-US", { weekday: "long" })

  // STREAK ENGINE: Computes current consecutive training days from partition history logs
  const userWorkoutStreak = useMemo(() => {
    if (historyLogs.length === 0) return 0

    // Extract unique dates formatted as YYYY-MM-DD
    const uniqueDates = Array.from(
      new Set(
        historyLogs
          .filter((log) => log.date)
          .map((log) => log.date.split("T")[0])
      )
    ).sort((a, b) => new Date(b).getTime() - new Date(a).getTime()) // Newest first

    if (uniqueDates.length === 0) return 0

    const todayStr = new Date().toISOString().split("T")[0]
    
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayStr = yesterday.toISOString().split("T")[0]

    let startingNodeDate: string | null = null

    // Determine the baseline starting position for streak tracing
    if (uniqueDates.includes(todayStr)) {
      startingNodeDate = todayStr
    } else if (uniqueDates.includes(yesterdayStr)) {
      startingNodeDate = yesterdayStr
    } else {
      return 0 // Streak has officially gone cold
    }

    let streakCounter = 0
    const cursorDate = new Date(startingNodeDate)

    while (true) {
      const cursorStr = cursorDate.toISOString().split("T")[0]
      if (uniqueDates.includes(cursorStr)) {
        streakCounter++
        cursorDate.setDate(cursorDate.getDate() - 1) // Dig backward exactly 24 hours
      } else {
        break
      }
    }

    return streakCounter
  }, [historyLogs])

  useEffect(() => {
    const root = window.document.documentElement
    if (isDarkMode) {
      root.classList.add("dark")
    } else {
      root.classList.remove("dark")
    }
  }, [isDarkMode])

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (sessionStartTime) {
      interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - sessionStartTime) / 1000))
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [sessionStartTime])

  const formatTime = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = totalSeconds % 60
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const triggerTimerIfInactive = () => {
    if (sessionsCompletedTodayCount >= 2) return
    if (!sessionStartTime) {
      setSessionStartTime(Date.now())
    }
  }

  // EXERCISE DELETION HANDLERS
  const deleteExerciseFromAgenda = (exIdx: number) => {
    if (!todayAgenda) return
    const updatedExercises = todayAgenda.exercises.filter((_, i) => i !== exIdx)
    setTodayAgenda({
      ...todayAgenda,
      exercises: updatedExercises
    })
    setHasMutatedBlueprint(true)
  }

  const deleteExerciseFromCustomStack = (exIdx: number) => {
    setCustomSessionExercises(prev => prev.filter((_, i) => i !== exIdx))
  }

  // SCRATCHPAD PARSER ENGINE
  const handleParseScratchpad = () => {
    if (sessionsCompletedTodayCount >= 2) {
      return alert("Action denied. Daily performance ceiling reached.")
    }
    if (!scratchpadText.trim()) return alert("Enter workout text first.")
    
    const lines = scratchpadText.split("\n")
    const parsedExercises: any[] = []

    lines.forEach(line => {
      if (!line.trim()) return

      const weightRepsRegex = /(.+?)\s+(\d+)\s*[xX\*]\s*(\d+)(?:\s*(?:@|at)?\s*(\d+(?:\.\d+)?))?/i
      const match = line.match(weightRepsRegex)

      if (match) {
        const name = match[1].trim()
        const setsCount = parseInt(match[2])
        const reps = parseInt(match[3])
        const weight = match[4] ? parseFloat(match[4]) : 0

        const sets = Array.from({ length: setsCount }).map(() => ({
          weight,
          reps,
          distance: 0,
          timeMinutes: 0,
          timeSeconds: 0,
          completed: false
        }))

        parsedExercises.push({
          exerciseName: name,
          trackingType: "Weight + Reps",
          sets
        })
      } else {
        parsedExercises.push({
          exerciseName: line.trim(),
          trackingType: "Weight + Reps",
          sets: [{ weight: 0, reps: 0, distance: 0, timeMinutes: 0, timeSeconds: 0, completed: false }]
        })
      }
    })

    setCustomSessionExercises(prev => [...prev, ...parsedExercises])
    setScratchpadText("")
    setIsScratchpadOpen(false)
  }

  const syncAppEngine = async () => {
    if (!user) return
    setLoading(true)
    try {
      const q = query(collection(db, "workouts"), where("userId", "==", user.uid))
      const snapshot = await getDocs(q)
      
      const logs: Workout[] = []
      let targetedRoutineMatch: Workout | null = null
      
      let todayCompletedCount = 0
      const todayDateStr = new Date().toISOString().split("T")[0]

      snapshot.forEach((docSnap) => {
        const item = { id: docSnap.id, ...docSnap.data() } as Workout
        if (item.isCompletedLog) {
          logs.push(item)
          if (item.date && item.date.startsWith(todayDateStr)) {
            todayCompletedCount++
          }
        } else if (item.date === todayDayName) {
          const hydratedExercises = item.exercises.map(ex => ({
            ...ex,
            sets: (ex.sets && ex.sets.length > 0 ? ex.sets : [{}]).map(s => ({
              completed: false,
              weight: s.weight || 0,
              reps: s.reps || 0,
              distance: s.distance || 0,
              timeMinutes: s.timeMinutes || 0,
              timeSeconds: s.timeSeconds || 0
            }))
          }))
          targetedRoutineMatch = { ...item, exercises: hydratedExercises }
        }
      })

      logs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      setHistoryLogs(logs)
      setTodayAgenda(targetedRoutineMatch)
      setSessionsCompletedTodayCount(todayCompletedCount)

      if (logs.length > 0 && !selectedChartExercise) {
        for (const log of logs) {
          if (log.exercises && log.exercises.length > 0) {
            const weightedEx = log.exercises.find(e => e.trackingType === "Weight + Reps")
            if (weightedEx) {
              setSelectedChartExercise(weightedEx.exerciseName)
              break
            }
          }
        }
      }

    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { if (user) syncAppEngine() }, [user])

  const pushExerciseToCustomStack = () => {
    if (sessionsCompletedTodayCount >= 2) return
    if (!newExerciseName.trim()) return
    setCustomSessionExercises(prev => [
      ...prev,
      {
        exerciseName: newExerciseName.trim(),
        trackingType: newExerciseType,
        sets: [{ weight: 0, reps: 0, distance: 0, timeMinutes: 0, timeSeconds: 0, completed: false }]
      }
    ])
    setNewExerciseName("")
  }

  const addSetToCustomExercise = (exIdx: number) => {
    setCustomSessionExercises(prev => prev.map((ex, i) => {
      if (i !== exIdx) return ex
      return {
        ...ex,
        sets: [...ex.sets, { weight: 0, reps: 0, distance: 0, timeMinutes: 0, timeSeconds: 0, completed: false }]
      }
    }))
  }

  const updateCustomInputVal = (exIdx: number, setIdx: number, key: string, value: number) => {
    triggerTimerIfInactive()
    setCustomSessionExercises(prev => prev.map((ex, i) => {
      if (i !== exIdx) return ex
      const updatedSets = ex.sets.map((s: any, si: number) => {
        if (si !== setIdx) return s
        return { ...s, [key]: value }
      })
      return { ...ex, sets: updatedSets }
    }))
  }

  const toggleCustomSetCheckbox = (exIdx: number, setIdx: number) => {
    triggerTimerIfInactive()
    setCustomSessionExercises(prev => prev.map((ex, i) => {
      if (i !== exIdx) return ex
      const updatedSets = ex.sets.map((s: any, si: number) => {
        if (si !== setIdx) return s
        return { ...s, completed: !s.completed }
      })
      return { ...ex, sets: updatedSets }
    }))
  }

  const commitCustomScratchWorkout = async () => {
    if (sessionsCompletedTodayCount >= 2) {
      return alert("Daily logging capacity full. You cannot exceed 2 completed sessions per day.")
    }
    if (customSessionExercises.length === 0) return alert("Add at least one custom exercise.")
    try {
      await addDoc(collection(db, "workouts"), {
        userId: user?.uid,
        workoutName: customWorkoutName.trim() || "Custom Sandbox Session",
        date: new Date().toISOString(),
        durationSeconds: elapsedTime,
        isCompletedLog: true,
        exercises: customSessionExercises.map(ex => ({
          exerciseName: ex.exerciseName,
          trackingType: ex.trackingType,
          sets: ex.sets.filter((s: any) => s.completed)
        })).filter(ex => ex.sets.length > 0)
      })

      setCustomSessionExercises([])
      setSelectedGhostWorkoutId("")
      setSessionStartTime(null)
      setElapsedTime(0)
      setActiveView("current")
      syncAppEngine()
    } catch (err) {
      console.error(err)
    }
  }

  const generateChartPoints = () => {
    if (!selectedChartExercise) return []
    return historyLogs
      .filter(log => log.date && log.exercises?.some(e => e.exerciseName === selectedChartExercise && e.trackingType === "Weight + Reps"))
      .map(log => {
        const ex = log.exercises.find(e => e.exerciseName === selectedChartExercise)
        const maxWeightInSession = Math.max(...(ex?.sets?.map(s => s.weight || 0) || [0]))
        return {
          dateLabel: new Date(log.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          rawDate: new Date(log.date).getTime(),
          weight: maxWeightInSession
        }
      })
      .sort((a, b) => a.rawDate - b.rawDate)
  }

  const generateHeatmapMatrix = () => {
    const matrixDays = 140
    const dayMap: { [dateKey: string]: number } = {}
    historyLogs.forEach(log => {
      if (!log.date) return
      const key = log.date.split("T")[0]
      dayMap[key] = (dayMap[key] || 0) + 1
    })

    const blocks = []
    const rightNow = new Date()
    for (let i = matrixDays - 1; i >= 0; i--) {
      const d = new Date(rightNow.getTime() - i * 24 * 60 * 60 * 1000)
      const key = d.toISOString().split("T")[0]
      blocks.push({ dateStr: key, intensity: dayMap[key] || 0 })
    }
    return blocks
  }

  const executeExerciseSubstitution = () => {
    if (!todayAgenda || swappingExerciseIndex === null || !swapName.trim()) return
    const updated = { ...todayAgenda }
    const targetedExercise = updated.exercises[swappingExerciseIndex]
    updated.exercises[swappingExerciseIndex] = {
      ...targetedExercise,
      exerciseName: swapName.trim(),
      trackingType: swapTrackingType,
      sets: targetedExercise.sets.map(s => ({ ...s, completed: false }))
    }
    setTodayAgenda(updated)
    setHasMutatedBlueprint(true)
    setSwappingExerciseIndex(null)
    setSwapName("")
  }

  const updateInputVal = (exIdx: number, setIdx: number, key: string, value: number) => {
    if (!todayAgenda) return
    triggerTimerIfInactive()
    const updated = { ...todayAgenda }
    updated.exercises[exIdx].sets[setIdx] = {
      ...updated.exercises[exIdx].sets[setIdx],
      [key]: value
    }
    setTodayAgenda(updated)
  }

  const toggleSetCheckbox = (exIdx: number, setIdx: number) => {
    if (!todayAgenda) return
    triggerTimerIfInactive()
    const updated = { ...todayAgenda }
    const currentStatus = updated.exercises[exIdx].sets[setIdx].completed
    updated.exercises[exIdx].sets[setIdx].completed = !currentStatus
    setTodayAgenda(updated)
  }

  const handleCommitVerification = () => {
    if (sessionsCompletedTodayCount >= 2) {
      return alert("Daily logging capacity full. Transaction canceled.")
    }
    if (!todayAgenda) return
    if (hasMutatedBlueprint) {
      setShowReconciliationModal(true)
    } else {
      finalizeSessionLog(false)
    }
  }

  const finalizeSessionLog = async (shouldOverwriteTemplateBlueprint: boolean) => {
    if (sessionsCompletedTodayCount >= 2) {
      return alert("Daily logging capacity full. You cannot exceed 2 completed sessions per day.")
    }
    if (!user || !todayAgenda) return
    setShowReconciliationModal(false)

    try {
      await addDoc(collection(db, "workouts"), {
        userId: user.uid,
        workoutName: todayAgenda.workoutName,
        date: new Date().toISOString(),
        durationSeconds: elapsedTime,
        isCompletedLog: true,
        exercises: todayAgenda.exercises.map(ex => ({
          exerciseName: ex.exerciseName,
          trackingType: ex.trackingType,
          sets: ex.sets.filter(s => s.completed)
        })).filter(ex => ex.sets.length > 0)
      })

      if (shouldOverwriteTemplateBlueprint && todayAgenda.id) {
        const templateRef = doc(db, "workouts", todayAgenda.id)
        const cleansedTemplateExercises = todayAgenda.exercises.map(ex => ({
          exerciseName: ex.exerciseName,
          trackingType: ex.trackingType,
          sets: Array.from({ length: ex.sets.length }).map(() => ({
            weight: 0, reps: 0, distance: 0, timeMinutes: 0, timeSeconds: 0, completed: false
          }))
        }))
        await updateDoc(templateRef, { exercises: cleansedTemplateExercises })
      }

      setSessionStartTime(null)
      setElapsedTime(0)
      syncAppEngine()
    } catch (err) {
      console.error(err)
    }
  }

  const clearCurrentRoutine = async () => {
    if (!todayAgenda?.id) return
    if (!window.confirm("Clear this scheduled routine to make room for a new one?")) return
    try {
      await deleteDoc(doc(db, "workouts", todayAgenda.id))
      setTodayAgenda(null)
      setSessionStartTime(null)
      setElapsedTime(0)
      syncAppEngine()
    } catch (err) {
      console.error(err)
    }
  }

  const deleteHistoryItem = async (id: string) => {
    if (!window.confirm("Permanently remove this log entry?")) return
    await deleteDoc(doc(db, "workouts", id))
    setHistoryLogs(prev => prev.filter(w => w.id !== id))
    setTimeout(() => syncAppEngine(), 500)
  }

  const renderDynamicInputs = (type: ExerciseTrackingType, exIdx: number, setIdx: number, currentSet: any, isCustomCreation = false) => {
    const inputStyle = "h-8 text-xs text-center bg-zinc-100 border-zinc-300 text-zinc-900 placeholder:text-zinc-400 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-600 focus:border-yellow-500 focus:ring-yellow-500"
    const localUpdate = (key: string, val: number) => {
      if (isCustomCreation) {
        updateCustomInputVal(exIdx, setIdx, key, val)
      } else {
        updateInputVal(exIdx, setIdx, key, val)
      }
    }

    switch (type) {
      case "Weight + Reps":
        return (
          <>
            <Input 
              type="number" 
              placeholder="kg" 
              value={currentSet.weight || ""} 
              className={inputStyle} 
              onChange={e => localUpdate("weight", parseFloat(e.target.value) || 0)} />
            <Input 
              type="number" 
              placeholder="Reps" 
              value={currentSet.reps || ""} 
              className={inputStyle} 
              onChange={e => localUpdate("reps", parseInt(e.target.value) || 0)} />
          </>
        )
      case "Distance + Time":
        return (
          <>
            <Input 
              type="number" 
              placeholder="Km" 
              value={currentSet.distance || ""} 
              className={inputStyle} 
              onChange={e => localUpdate("distance", parseFloat(e.target.value) || 0)} />
            <div className="flex gap-1 items-center">
              <Input 
                type="number" 
                placeholder="Min" 
                value={currentSet.timeMinutes || ""} 
                className={inputStyle} 
                onChange={e => localUpdate("timeMinutes", parseInt(e.target.value) || 0)} />
              <Input 
                type="number" 
                placeholder="Sec" 
                value={currentSet.timeSeconds || ""} 
                className={inputStyle} 
                onChange={e => localUpdate("timeSeconds", parseInt(e.target.value) || 0)} />
            </div>
          </>
        )
      case "Time Only":
        return (
          <div className="flex gap-1 items-center col-span-2">
            <Input 
              type="number" 
              placeholder="Min" 
              value={currentSet.timeMinutes || ""} 
              className={inputStyle} 
              onChange={e => localUpdate("timeMinutes", parseInt(e.target.value) || 0)} />
            <Input 
              type="number" 
              placeholder="Sec" 
              value={currentSet.timeSeconds || ""} 
              className={inputStyle} 
              onChange={e => localUpdate("timeSeconds", parseInt(e.target.value) || 0)} />
          </div>
        )
      case "Reps Only":
        return (
          <div className="col-span-2">
            <Input 
              type="number" 
              placeholder="Reps" 
              value={currentSet.reps || ""} 
              className={inputStyle} 
              onChange={e => localUpdate("reps", parseInt(e.target.value) || 0)} />
          </div>
        )
    }
  }

  if (!user) return <Login />

  const filteredCalendarWorkouts = historyLogs.filter((log) => {
    if (!log.date) return false
    return log.date.split("T")[0] === selectedCalendarDate
  })

  const chartData = generateChartPoints()
  const distinctWeightedExercises = Array.from(new Set(
    historyLogs.flatMap(log => log.exercises || [])
      .filter(e => e.trackingType === "Weight + Reps")
      .map(e => e.exerciseName)
  ))

  const activeGhostWorkout = historyLogs.find(log => log.id === selectedGhostWorkoutId)

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-100 transition-colors duration-200 selection:bg-yellow-400 selection:text-black flex flex-col">
      
      {/* HEADER HUD BAR */}
      <header className="border-b border-zinc-200 dark:border-zinc-900 bg-white/80 dark:bg-zinc-950/80 backdrop-blur sticky top-0 z-40">
        <div className="w-full max-w-6xl mx-auto px-4 h-16 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-900 text-yellow-500 transition-colors focus:outline-none">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="12" x2="20" y2="12"></line>
                <line x1="4" y1="6" x2="20" y2="6"></line>
                <line x1="4" y1="18" x2="20" y2="18"></line>
              </svg>
            </button>
            <span className="text-xl font-black tracking-tighter text-yellow-500 select-none">⚡ FLEXTRACK</span>
          </div>

          <div className="flex items-center gap-5">
            {/* LEETCODE / DUOLINGO SIDE-BY-SIDE STREAK DISPLAY */}
            <button 
              onClick={() => setActiveView("profile")}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all duration-200 select-none group focus:outline-none focus:ring-1 focus:ring-zinc-800 ${
                userWorkoutStreak > 0 
                  ? "text-orange-500 dark:text-orange-500 drop-shadow-[0_2px_8px_rgba(249,115,22,0.15)] font-black animate-[pulse_3s_infinite]" 
                  : "text-zinc-400 dark:text-zinc-600 font-bold"
              } hover:bg-zinc-100 dark:hover:bg-zinc-900/60`}
              title="Click to view full consistency matrices inside user profile"
            >
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                viewBox="0 0 24 24" 
                fill={userWorkoutStreak > 0 ? "currentColor" : "none"} 
                stroke="currentColor" 
                strokeWidth="2.5" 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                className="w-5 h-5 transform group-hover:scale-110 transition-transform duration-200"
              >
                <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
              </svg>
              <span className="text-base font-mono tracking-tight text-center">
                {userWorkoutStreak}
              </span>
            </button>

            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-yellow-500 transition-all font-mono text-xs flex items-center gap-1.5 px-3"
            >
              {isDarkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
            </button>
            <Button variant="ghost" size="sm" onClick={() => signOut(auth)} className="text-zinc-500 hover:text-red-500 dark:hover:text-red-400 font-bold font-mono text-xs uppercase tracking-wider transition-colors">
              Exit Console
            </Button>
          </div>
        </div>
      </header>

      {/* WORKSPACE FRAME WRAPPER */}
      <div className="flex flex-1 relative w-full max-w-6xl mx-auto">
        {isSidebarOpen && <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-xs z-45 transition-opacity" />}

        {/* SIDE NAV PANEL */}
        <aside className={`fixed top-16 bottom-0 left-0 w-72 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-900 p-6 space-y-8 transform transition-transform duration-300 ease-in-out z-50 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="space-y-2">
            <p className="text-[10px] font-mono font-bold tracking-widest text-zinc-400 dark:text-zinc-500 uppercase px-3">OPERATIVE OPTIONS</p>
            <nav className="space-y-1">
              <button onClick={() => { setActiveView("current"); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold uppercase tracking-tight transition-all text-left ${activeView === "current" ? "bg-yellow-400 text-black shadow-lg" : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100"}`}>
                🏋️‍♂️ Agenda Blueprint
              </button>
              <button onClick={() => { setActiveView("sandbox"); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold uppercase tracking-tight transition-all text-left ${activeView === "sandbox" ? "bg-yellow-400 text-black shadow-lg" : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100"}`}>
                🎛️ Sandbox Mode
              </button>
              <button onClick={() => { setActiveView("calendar"); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold uppercase tracking-tight transition-all text-left ${activeView === "calendar" ? "bg-yellow-400 text-black shadow-lg" : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100"}`}>
                📅 Past Workouts
              </button>
              <button onClick={() => { setActiveView("profile"); setIsSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-bold uppercase tracking-tight transition-all text-left ${activeView === "profile" ? "bg-yellow-400 text-black shadow-lg" : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100"}`}>
                👤 User Profile
              </button>
            </nav>
          </div>
        </aside>

        {/* MAIN CONSOLE PANEL SPACE */}
        <main className="flex-1 px-4 py-8 max-w-3xl mx-auto w-full transition-all duration-300">
          
          {/* VIEW 1: CURRENT ACTIVE MONITOR */}
          {activeView === "current" && (
            <div className="space-y-10 animate-fadeIn">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl shadow-lg">
                <div>
                  <h1 className="text-2xl font-black uppercase tracking-tight">Active Command Agenda</h1>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium mt-0.5">Operative Track Interval Mode // {todayDayName}</p>
                </div>
                {sessionsCompletedTodayCount < 2 && <SchedulePrescriptionModal onPrescriptionAdded={syncAppEngine} />}
              </div>

              {sessionsCompletedTodayCount >= 2 ? (
                <div className="border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/10 rounded-xl p-8 sm:p-12 text-center space-y-8 shadow-2xl relative overflow-hidden">
                  <div className="space-y-3 relative z-10">
                    <div className="w-16 h-16 bg-red-100 dark:bg-red-500/20 border border-red-300 dark:border-red-500/50 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_15px_rgba(220,38,38,0.2)]">
                      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                      </svg>
                    </div>
                    <h2 className="text-2xl font-black uppercase tracking-tight text-red-700 dark:text-red-400">Total Logging Capacity Full</h2>
                    <p className="text-zinc-600 dark:text-zinc-400 text-sm max-w-md mx-auto">You have completed your maximum 2 session logs for today. All logging streams—including Blueprint Agenda and the Sandbox Mode—are locked to preserve central nervous system recovery.</p>
                  </div>
                </div>
              ) : (
                <section className="space-y-4 animate-fadeIn">
                  <div className="flex justify-between items-center">
                    <h2 className="text-sm font-bold tracking-widest font-mono uppercase text-yellow-500 flex items-center gap-2">
                      <span className="w-2 h-2 bg-yellow-500 rounded-full " />
                      TARGET WORKOUT SESSION 
                      {hasMutatedBlueprint && <span className="text-[10px] font-mono bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 px-2 py-0.5 border border-orange-200 dark:border-orange-500/30 rounded uppercase tracking-normal">Altered Swap Variant</span>}
                    </h2>
                    <Button variant="link" size="sm" onClick={() => setActiveView("sandbox")} className="text-xs font-mono text-yellow-500/80 hover:text-yellow-500 p-0">
                      🎛️ Skip to Sandbox instead
                    </Button>
                  </div>

                  {loading ? (
                    <div className="text-center py-12 text-zinc-400 dark:text-zinc-500 font-mono text-xs animate-pulse">Syncing partitions...</div>
                  ) : !todayAgenda ? (
                    <div className="border border-dashed border-zinc-300 dark:border-zinc-800 rounded-xl p-12 text-center bg-zinc-50 dark:bg-zinc-950/40">
                      <p className="text-zinc-600 dark:text-zinc-400 font-bold uppercase text-sm tracking-tight">No Active Routine Programmed</p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-600 mt-1 max-w-xs mx-auto">Deploy a template frame using Schedule or jump straight over into Sandbox Mode.</p>
                    </div>
                  ) : (
                    <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden text-zinc-900 dark:text-zinc-100">
                      <CardHeader className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800/60 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div>
                          <CardTitle className="text-xl font-black text-yellow-500 uppercase tracking-tight">{todayAgenda.workoutName}</CardTitle>
                          <CardDescription className="text-zinc-500 font-mono text-[11px] uppercase tracking-wider mt-0.5 flex items-center gap-2">
                            {sessionStartTime ? "Metrics Capture Active" : "Waiting for interaction..."}
                          </CardDescription>
                        </div>
                        <div className="flex gap-2 w-full sm:w-auto items-center">
                          {!sessionStartTime ? (
                            <Button size="sm" variant="outline" className="border-yellow-200 text-yellow-600 dark:border-yellow-500/40 dark:text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-950/20 font-mono font-bold text-xs uppercase h-9 px-4 transition-colors w-full sm:w-auto" onClick={() => setSessionStartTime(Date.now())}>
                              Start Clock
                            </Button>
                          ) : (
                            <div className="flex items-center gap-2 h-9 px-4 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded font-mono font-bold text-yellow-600 dark:text-yellow-500 text-xs">
                              <span className="w-1.5 h-1.5 bg-yellow-500 rounded-full animate-pulse" />
                              {formatTime(elapsedTime)}
                            </div>
                          )}
                          <Button size="sm" variant="outline" className="border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white font-mono font-bold text-xs uppercase h-9 px-3 transition-colors" onClick={clearCurrentRoutine}>
                            Clear
                          </Button>
                          <Button size="sm" className="bg-yellow-500 hover:bg-yellow-600 text-black font-black text-xs uppercase tracking-wider h-9 px-4 rounded transition-colors" onClick={handleCommitVerification}>
                            Commit
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="p-6 space-y-8 bg-white/50 dark:bg-zinc-900/50">
                        {todayAgenda.exercises.map((ex, exIdx) => (
                          <div key={exIdx} className="bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200 dark:border-zinc-800/60 p-4 rounded-xl relative space-y-4">
                            <div className="flex justify-between items-start gap-4">
                              <div>
                                <h4 className="font-black text-zinc-800 dark:text-zinc-200 text-sm tracking-tight uppercase">{ex.exerciseName}</h4>
                                <p className="text-[10px] font-mono text-zinc-500 uppercase">{ex.trackingType}</p>
                              </div>
                              <div className="flex gap-2 items-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSwappingExerciseIndex(exIdx)
                                    setSwapName(ex.exerciseName)
                                    setSwapTrackingType(ex.trackingType)
                                  }}
                                  className="text-[10px] font-mono font-bold border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 hover:text-yellow-500 hover:border-yellow-500/40 px-2 py-1 rounded transition-all"
                                >
                                  🔄 Swap
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteExerciseFromAgenda(exIdx)}
                                  className="text-[10px] font-mono font-bold border border-zinc-300 dark:border-red-900/50 bg-white dark:bg-zinc-900 text-zinc-500 hover:text-red-500 hover:border-red-500/40 px-2 py-1 rounded transition-all"
                                >
                                  🗑️ Delete
                                </button>
                              </div>
                            </div>
                            <ExerciseRow ex={ex} exIdx={exIdx} updateInputVal={updateInputVal} toggleSetCheckbox={toggleSetCheckbox} renderDynamicInputs={(t, ei, si, cs) => renderDynamicInputs(t, ei, si, cs, false)} />
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </section>
              )}
            </div>
          )}

          {/* VIEW 2: DEDICATED SANDBOX MODE FREESTYLE ENVIRONMENT */}
          {activeView === "sandbox" && (
            <section className="space-y-6 animate-fadeIn">
              <div className="flex justify-between items-center">
                <h2 className="text-sm font-bold tracking-widest font-mono uppercase text-yellow-500 flex items-center gap-2">
                  <span className="w-2 h-2 bg-yellow-500 rounded-full" />
                  Freeform Sandbox Board
                </h2>
                <Button size="sm" variant="ghost" className="text-zinc-500 font-mono text-[10px] uppercase" onClick={() => { setSessionStartTime(null); setElapsedTime(0); setSelectedGhostWorkoutId(""); setActiveView("current"); }}>Abort & Return</Button>
              </div>

              {sessionsCompletedTodayCount >= 2 ? (
                <div className="border border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-950/10 rounded-xl p-8 sm:p-12 text-center space-y-4 shadow-xl">
                  <div className="w-12 h-12 bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </div>
                  <h3 className="text-lg font-black uppercase text-red-700 dark:text-red-400">Sandbox Metrics Locked</h3>
                  <p className="text-zinc-600 dark:text-zinc-400 text-xs max-w-sm mx-auto font-medium">You have hit the daily threshold of 2 logged training split items. Sandbox compiling is overridden for the remainder of this calendar day.</p>
                </div>
              ) : (
                <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xl overflow-hidden">
                  <CardHeader className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800/60 py-4 flex flex-col md:flex-row justify-between gap-4">
                    <div className="space-y-3 flex-1">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-bold">Freestyle Session Header Identifier</label>
                      <Input 
                        value={customWorkoutName} 
                        onChange={e => setCustomWorkoutName(e.target.value)} 
                        className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800 font-black text-yellow-500 text-sm uppercase" 
                      />
                    </div>

                    <div className="space-y-3 flex-1 md:max-w-xs">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-bold">👻 Project Ghost Overlay Target</label>
                      <select
                        value={selectedGhostWorkoutId}
                        onChange={e => setSelectedGhostWorkoutId(e.target.value)}
                        className="w-full h-10 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-xs rounded px-2 text-zinc-700 dark:text-zinc-300 focus:border-yellow-500 focus:outline-none"
                      >
                        <option value="">No Faded Target Active</option>
                        {historyLogs.map(log => (
                          <option key={log.id} value={log.id}>
                            {log.workoutName} ({new Date(log.date || "").toLocaleDateString()})
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="flex items-center gap-2 self-start md:self-end">
                      {!sessionStartTime ? (
                        <Button size="sm" variant="outline" className="border-yellow-200 text-yellow-600 dark:border-yellow-500/40 dark:text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-950/20 font-mono font-bold text-xs uppercase h-10 px-4 transition-colors" onClick={() => setSessionStartTime(Date.now())}>
                          Start Clock
                        </Button>
                      ) : (
                        <div className="flex items-center gap-2 h-10 px-4 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded font-mono font-bold text-yellow-600 dark:text-yellow-500 text-xs">
                          <span className="w-1.5 h-1.5 bg-yellow-500 rounded-full animate-pulse" />
                          {formatTime(elapsedTime)}
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  
                  <CardContent className="p-6 space-y-6">

                    {/* RAW PARSING TEXT CONSOLE */}
                    <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950">
                      <button 
                        type="button"
                        onClick={() => !isScratchpadOpen ? setIsScratchpadOpen(true) : setIsScratchpadOpen(false)}
                        className="w-full text-left px-4 py-3 bg-zinc-100 dark:bg-zinc-900 flex justify-between items-center text-xs font-bold font-mono text-zinc-600 dark:text-zinc-400 uppercase tracking-wide border-b border-zinc-200 dark:border-zinc-800/60"
                      >
                        <span>📝 Quick-Paste Plaintext Parser Console</span>
                        <span>{isScratchpadOpen ? "▲ Close" : "▼ Expand Parser"}</span>
                      </button>
                      {isScratchpadOpen && (
                        <div className="p-4 space-y-3">
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono leading-normal">
                            Format clean line-breaks: <code className="text-yellow-500 bg-zinc-200 dark:bg-zinc-900 px-1 rounded">Exercise Name SetsxReps @ Weight</code>. (e.g. <code className="text-zinc-400 italic">Squat 5*5 @ 140</code>)
                          </p>
                          <textarea
                            value={scratchpadText}
                            onChange={e => setScratchpadText(e.target.value)}
                            placeholder="Bench Press 3*10 @ 50&#10;Incline Dumbbell 4x12 @ 40&#10;Weighted Pullups 3x8 @ 20"
                            rows={4}
                            className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded p-2.5 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:ring-1 focus:ring-yellow-500 focus:outline-none"
                          />
                          <Button 
                            onClick={handleParseScratchpad}
                            className="bg-yellow-500 hover:bg-yellow-600 text-black text-xs font-bold uppercase w-full"
                          >
                            Execute Raw Core Parse Array
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 rounded-xl space-y-3">
                      <p className="text-xs font-bold font-mono text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">Push Manual Structural Block Element</p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <Input 
                          placeholder="Exercise Item Name" 
                          value={newExerciseName} 
                          onChange={e => setNewExerciseName(e.target.value)}
                          className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800 text-xs" 
                        />
                        <select 
                          value={newExerciseType} 
                          onChange={e => setNewExerciseType(e.target.value as ExerciseTrackingType)}
                          className="bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 px-2 rounded focus:outline-none focus:border-yellow-500"
                        >
                          <option value="Weight + Reps">Weight + Reps</option>
                          <option value="Distance + Time">Distance + Time</option>
                          <option value="Time Only">Time Only</option>
                          <option value="Reps Only">Reps Only</option>
                        </select>
                        <Button onClick={pushExerciseToCustomStack} className="bg-yellow-500 hover:bg-yellow-600 text-black text-xs font-bold uppercase">Inject to Layout</Button>
                      </div>
                    </div>

                    {customSessionExercises.length === 0 ? (
                      <p className="text-center py-12 text-zinc-400 dark:text-zinc-500 font-mono text-xs italic border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">Sandbox configuration is clean slate. Paste plain-text data strings above or manually declare inputs to track freeform sets.</p>
                    ) : (
                      <div className="space-y-4 pt-2">
                        {customSessionExercises.map((ex, exIdx) => {
                          const ghostExercise = activeGhostWorkout?.exercises?.find(
                            ge => ge.exerciseName.toLowerCase() === ex.exerciseName.toLowerCase()
                          )

                          return (
                            <div key={exIdx} className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-4 rounded-xl space-y-3">
                              <div className="flex justify-between items-center">
                                <div>
                                  <h4 className="font-black text-xs uppercase tracking-wide text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                                    {ex.exerciseName}
                                    {ghostExercise && <span className="text-[9px] font-mono text-yellow-500 bg-yellow-500/10 px-1.5 py-0.5 rounded border border-yellow-500/20">Ghost Connected</span>}
                                  </h4>
                                  <p className="text-[9px] font-mono text-zinc-500">{ex.trackingType}</p>
                                </div>
                                <div className="flex gap-2 items-center">
                                  <button 
                                    type="button"
                                    onClick={() => addSetToCustomExercise(exIdx)}
                                    className="text-[10px] font-mono border border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 py-0.5 rounded text-zinc-500 dark:text-zinc-400 hover:text-yellow-500 transition-colors"
                                  >
                                    ➕ Append Set
                                  </button>
                                  <button 
                                    type="button"
                                    onClick={() => deleteExerciseFromCustomStack(exIdx)}
                                    className="text-[10px] font-mono border border-zinc-300 dark:border-red-900/50 bg-white dark:bg-zinc-900 px-2 py-0.5 rounded text-zinc-500 hover:text-red-500 transition-colors"
                                  >
                                    🗑️ Delete
                                  </button>
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                {ex.sets.map((set: any, setIdx: number) => {
                                  const ghostSet = ghostExercise?.sets?.[setIdx]

                                  return (
                                    <div key={setIdx} className="grid grid-cols-5 items-center gap-2 bg-white dark:bg-zinc-900/40 p-2 rounded-lg border border-zinc-200 dark:border-zinc-900">
                                      <div className="flex flex-col text-center justify-center">
                                        <span className="text-[10px] font-mono font-bold text-zinc-500">SET {setIdx + 1}</span>
                                        {ghostSet && (
                                          <span className="text-[9px] font-mono font-medium text-yellow-600 dark:text-yellow-500/70 leading-none mt-0.5 opacity-80" title="Historical Baseline Projection">
                                            👻 {ghostExercise.trackingType === "Weight + Reps" && `${ghostSet.weight}kg×${ghostSet.reps}`}
                                            {ghostExercise.trackingType === "Reps Only" && `${ghostSet.reps}R`}
                                            {ghostExercise.trackingType === "Time Only" && `${ghostSet.timeMinutes}m`}
                                            {ghostExercise.trackingType === "Distance + Time" && `${ghostSet.distance}km`}
                                          </span>
                                        )}
                                      </div>
                                      {renderDynamicInputs(ex.trackingType, exIdx, setIdx, set, true)}
                                      <div className="flex justify-center">
                                        <input 
                                          type="checkbox" 
                                          checked={set.completed} 
                                          onChange={() => toggleCustomSetCheckbox(exIdx, setIdx)}
                                          className="w-4 h-4 rounded text-yellow-500 border-zinc-300 dark:border-zinc-800 focus:ring-0 accent-yellow-500" 
                                        />
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          )
                        })}

                        <Button onClick={commitCustomScratchWorkout} className="w-full bg-yellow-500 hover:bg-yellow-600 text-black uppercase font-black tracking-wider text-xs py-5">
                          Commit Sandbox Session to History Partition
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </section>
          )}

          {/* VIEW 3: PAST CALENDAR LOGS LEDGER */}
          {activeView === "calendar" && (
            <div className="space-y-6 animate-fadeIn">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 rounded-xl shadow-lg space-y-4">
                <div>
                  <h1 className="text-2xl font-black uppercase tracking-tight text-zinc-900 dark:text-zinc-100">Historical Ledger Calendar</h1>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium mt-0.5">Select a timeline checkpoint parameter to review targeted exercise logs.</p>
                </div>
                <div className="max-w-xs space-y-1.5">
                  <label className="text-[10px] font-mono font-bold tracking-wider text-zinc-500 uppercase">Target Checkpoint Date</label>
                  <Input type="date" value={selectedCalendarDate} onChange={(e) => setSelectedCalendarDate(e.target.value)} className="bg-white dark:bg-zinc-950 border-zinc-300 dark:border-zinc-800 text-zinc-900 dark:text-yellow-500 font-mono text-sm focus:border-yellow-500 focus:ring-yellow-500 transition-all dark:[color-scheme:dark] [color-scheme:light]" />
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-sm font-bold tracking-widest font-mono uppercase text-zinc-500">METRICS RECOVERED FOR: {selectedCalendarDate}</h2>
                {filteredCalendarWorkouts.length === 0 ? (
                  <div className="border border-zinc-200 dark:border-zinc-900 rounded-xl p-8 text-center bg-white dark:bg-zinc-950/20 font-mono text-xs text-zinc-500 dark:text-zinc-600 italic">
                    No completed workout records located inside database partition for this tracking date node.
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-1">
                    {filteredCalendarWorkouts.map((log) => (
                      <Card key={log.id} className="bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 overflow-hidden relative shadow-md">
                        <button onClick={() => log.id && deleteHistoryItem(log.id)} className="absolute top-4 right-4 text-zinc-400 dark:text-zinc-600 hover:text-red-500 dark:hover:text-red-400 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
                        </button>
                        <CardHeader className="bg-zinc-50 dark:bg-zinc-900 pb-3 flex flex-row items-center justify-between pr-10">
                          <CardTitle className="text-base font-black uppercase text-yellow-500 tracking-tight">{log.workoutName}</CardTitle>
                          {log.durationSeconds && (
                            <span className="text-[10px] font-mono text-zinc-500 bg-zinc-100 dark:bg-zinc-950 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-800">
                              ⏱️ {formatTime(log.durationSeconds)}
                            </span>
                          )}
                        </CardHeader>
                        <CardContent className="pt-4 space-y-4 bg-zinc-50/50 dark:bg-zinc-900/10">
                          {log.exercises?.map((ex, i) => (
                            <div key={i} className="border-t border-zinc-200 dark:border-zinc-800/80 pt-3 first:border-0 first:pt-0">
                              <span className="font-extrabold text-zinc-800 dark:text-zinc-300 block mb-1 text-xs tracking-tight">{ex.exerciseName.toUpperCase()}</span>
                              <div className="flex flex-wrap gap-1.5">
                                {ex.sets?.map((s, sIdx) => (
                                  <span key={sIdx} className="bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 px-2 py-0.5 rounded font-mono text-[10px]">
                                    {ex.trackingType === "Weight + Reps" && `${s.weight}kg × ${s.reps}`}
                                    {ex.trackingType === "Distance + Time" && `${s.distance}km in ${s.timeMinutes}m ${s.timeSeconds}s`}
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
          )}

          {/* VIEW 4: PROFILE AND GRAPH COMPONENT DECK */}
          {activeView === "profile" && (
            <div className="space-y-8 animate-fadeIn">
              <Card className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xl overflow-hidden">
                <CardHeader className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800/60">
                  <CardTitle className="text-base font-black tracking-tight text-zinc-800 dark:text-zinc-200 uppercase">⚡ CONSISTENCY RADAR MATRIX</CardTitle>
                  <CardDescription className="text-zinc-500 font-mono text-[11px]">Training consistency frequency mapped across trailing 140 days</CardDescription>
                </CardHeader>
                <CardContent className="pt-6 overflow-x-auto">
                  <div className="min-w-[480px] p-1">
                    <div className="grid grid-flow-col grid-rows-7 gap-1 w-full justify-start">
                      {generateHeatmapMatrix().map((block, idx) => {
                        let colorClass = "bg-zinc-100 border border-zinc-200 dark:bg-zinc-950 dark:border-zinc-900"
                        if (block.intensity === 1) colorClass = "bg-yellow-400/40 border border-yellow-400/20"
                        if (block.intensity === 2) colorClass = "bg-yellow-400/70"
                        if (block.intensity >= 3) colorClass = "bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.5)] animate-pulse"
                        return <div key={idx} className={`w-[13px] h-[13px] rounded-xs transition-all duration-300 ${colorClass}`} title={`${block.dateStr}: ${block.intensity} Sessions Logged`} />
                      })}
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono text-zinc-500 mt-4 px-1">
                      <span>Older Checkpoints</span>
                      <div className="flex items-center gap-1.5">
                        <span>Less Intensity</span>
                        <div className="w-2.5 h-2.5 bg-zinc-100 border border-zinc-200 dark:bg-zinc-950 dark:border-zinc-900 rounded-xs" />
                        <div className="w-2.5 h-2.5 bg-yellow-400/40 rounded-xs" />
                        <div className="w-2.5 h-2.5 bg-yellow-400/70 rounded-xs" />
                        <div className="w-2.5 h-2.5 bg-yellow-500 rounded-xs" />
                        <span>Peak Output</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-xl overflow-hidden">
                <CardHeader className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-base font-black tracking-tight text-zinc-800 dark:text-zinc-200 uppercase">📈 ESTIMATED PR VELOCITY CHANNELS</CardTitle>
                    <CardDescription className="text-zinc-500 font-mono text-[11px]">Dynamic progression velocity mapping over active session histories</CardDescription>
                  </div>
                  {distinctWeightedExercises.length > 0 && (
                    <select value={selectedChartExercise} onChange={(e) => setSelectedChartExercise(e.target.value)} className="bg-zinc-100 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 text-yellow-500 font-mono text-xs uppercase font-bold tracking-tight rounded px-2.5 py-1.5 focus:ring-1 focus:ring-yellow-500 focus:outline-none">
                      {distinctWeightedExercises.map(exName => <option key={exName} value={exName}>{exName.toUpperCase()}</option>)}
                    </select>
                  )}
                </CardHeader>
                <CardContent className="pt-6">
                  {chartData.length < 2 ? (
                    <div className="text-center p-8 bg-zinc-50 dark:bg-zinc-950/40 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-lg text-zinc-500 font-mono text-xs">
                      ⚠️ Insufficient chronological mapping metrics. Log this exercise across 2 separate days to render linear progression paths.
                    </div>
                  ) : (() => {
                      const weights = chartData.map(d => d.weight)
                      const maxW = Math.max(...weights)
                      const minW = Math.min(...weights)
                      const padY = maxW === minW ? 10 : (maxW - minW) * 0.15
                      const topBound = maxW + padY
                      const bottomBound = Math.max(0, minW - padY)
                      const svgW = 600, svgH = 180
                      const svgPoints = chartData.map((pt, index) => {
                        const x = (index / (chartData.length - 1)) * (svgW - 80) + 40
                        const y = svgH - ((pt.weight - bottomBound) / (topBound - bottomBound)) * (svgH - 50) - 25
                        return { x, y, raw: pt }
                      })
                      const linePath = svgPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
                      return (
                        <div className="w-full space-y-4">
                          <div className="relative bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-950/20 rounded-lg p-2">
                            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto overflow-visible">
                              <line x1="40" y1={25} x2={svgW - 40} y2={25} stroke={isDarkMode ? "#27272a" : "#e4e4e7"} strokeWidth="1" strokeDasharray="3,3" />
                              <line x1="40" y1={svgH / 2} x2={svgW - 40} y2={svgH / 2} stroke={isDarkMode ? "#27272a" : "#e4e4e7"} strokeWidth="1" strokeDasharray="3,3" />
                              <line x1="40" y1={svgH - 25} x2={svgW - 40} y2={svgH - 25} stroke={isDarkMode ? "#27272a" : "#e4e4e7"} strokeWidth="1" strokeDasharray="3,3" />
                              <path d={linePath} fill="none" stroke="#eab308" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="drop-shadow-[0_2px_8px_rgba(234,179,8,0.4)]" />
                              {svgPoints.map((pt, idx) => (
                                <g key={idx} className="group cursor-pointer">
                                  <circle cx={pt.x} cy={pt.y} r="4" className="fill-white dark:fill-black stroke-yellow-500 stroke-[3px]" />
                                  <text x={pt.x} y={pt.y - 12} textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-400 font-mono text-[9px] font-bold">{pt.raw.weight}kg</text>
                                  <text x={pt.x} y={svgH - 8} textAnchor="middle" className="fill-zinc-400 dark:fill-zinc-600 font-mono text-[9px]">{pt.raw.dateLabel}</text>
                                </g>
                              ))}
                            </svg>
                          </div>
                        </div>
                      )
                    })()}
                </CardContent>
              </Card>
            </div>
          )}
        </main>
      </div>

      {/* MODAL LAYER 1: EXERCISE SUBSTITUTION SWAP SLATE */}
      {swappingExerciseIndex !== null && (
        <div className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl max-w-sm w-full p-6 space-y-5 shadow-2xl text-zinc-900 dark:text-zinc-100 animate-fadeIn">
            <div>
              <h3 className="text-base font-black uppercase text-yellow-500 tracking-tight">Swap Target Exercise</h3>
              <p className="text-xs text-zinc-500 mt-0.5">Substitute this slot's tracking parameters due to machine/equipment constraints.</p>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-zinc-500 dark:text-zinc-400">Substitute Name</label>
                <Input type="text" value={swapName} onChange={e => setSwapName(e.target.value)} placeholder="e.g. Incline Dumbbell Press" className="bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800 h-9 text-xs focus:border-yellow-500" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold uppercase text-zinc-500 dark:text-zinc-400">Tracking Parameters Metric</label>
                <select value={swapTrackingType} onChange={e => setSwapTrackingType(e.target.value as ExerciseTrackingType)} className="w-full h-9 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-xs rounded px-2.5 text-zinc-700 dark:text-zinc-300 focus:border-yellow-500 focus:outline-none">
                  <option value="Weight + Reps">Weight + Reps</option>
                  <option value="Distance + Time">Distance + Time</option>
                  <option value="Time Only">Time Only</option>
                  <option value="Reps Only">Reps Only</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-900">
              <Button size="sm" variant="ghost" onClick={() => setSwappingExerciseIndex(null)} className="text-xs font-mono text-zinc-500">Abort</Button>
              <Button size="sm" onClick={executeExerciseSubstitution} className="bg-yellow-500 text-black text-xs font-bold uppercase px-4">Apply Swap</Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LAYER 2: POST-WORKOUT SPLIT RECONCILIATION */}
      {showReconciliationModal && (
        <div className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl max-w-md w-full p-6 space-y-6 shadow-2xl text-zinc-900 dark:text-zinc-100 animate-fadeIn">
            <div className="space-y-2">
              <span className="text-xl">🔄</span>
              <h3 className="text-lg font-black uppercase text-yellow-500 tracking-tight">Reconcile Split Blueprint?</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                You modified today's workout configuration setup by introducing substitution swaps or deletes. Do you want to update your weekly recurring routine template blueprint with these adjustments permanently?
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-900">
              <button
                type="button"
                onClick={() => finalizeSessionLog(false)}
                className="w-full bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-mono font-bold uppercase py-3 rounded tracking-wide transition-colors"
              >
                No, Just This Session
              </button>
              <button
                type="button"
                onClick={() => finalizeSessionLog(true)}
                className="w-full bg-yellow-500 hover:bg-yellow-600 text-black text-xs font-mono font-black uppercase py-3 rounded tracking-wide transition-all shadow-md"
              >
                Yes, Mutate Core Blueprint
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default App