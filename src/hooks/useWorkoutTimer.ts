import { useState, useEffect } from "react"

export function useWorkoutTimer() {
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null)
  const [elapsedTime, setElapsedTime] = useState<number>(0)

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

  const resetTimer = () => {
    setSessionStartTime(null)
    setElapsedTime(0)
  }

  return {
    sessionStartTime,
    setSessionStartTime,
    elapsedTime,
    formatTime,
    resetTimer,
  }
}