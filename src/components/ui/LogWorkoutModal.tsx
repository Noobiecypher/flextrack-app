import { useState } from "react"
import { db } from "@/firebase/config"
import { collection, addDoc } from "firebase/firestore"
import { useAuth } from "@/context/AuthContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Exercise } from "@/types"

interface LogWorkoutModalProps {
  onWorkoutAdded: () => void
}

export default function LogWorkoutModal({ onWorkoutAdded }: LogWorkoutModalProps) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [workoutName, setWorkoutName] = useState("")
  const [exercises, setExercises] = useState<Exercise[]>([
    { exerciseName: "", trackingType: "Weight + Reps", sets: [{ weight: 0, reps: 0 }] }
  ])
  const [loading, setLoading] = useState(false)

  // Add a new empty exercise input row
  const addExercise = () => {
    setExercises([...exercises, { exerciseName: "", trackingType: "Weight + Reps", sets: [{ weight: 0, reps: 0 }] }])
  }

  // Add a set row to a specific exercise
  const addSet = (exIndex: number) => {
    const newExercises = [...exercises]
    newExercises[exIndex].sets.push({ reps: 0, weight: 0 })
    setExercises(newExercises)
  }

  // Handle value tracking for Exercise Name, Reps, or Weight
  const handleExerciseChange = (exIndex: number, val: string) => {
    const newExercises = [...exercises]
    newExercises[exIndex].exerciseName = val
    setExercises(newExercises)
  }

  const handleSetChange = (exIndex: number, setIndex: number, field: "reps" | "weight", val: number) => {
    setExercises(prevExercises => prevExercises.map((ex, i) => {
      if (i !== exIndex) return ex;
      const updatedSets = ex.sets.map((set, sj) => {
        if (sj !== setIndex) return set;
        return { ...set, [field]: val };
      });
      return { ...ex, sets: updatedSets };
    }));
  }

  // Save everything to Firestore
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !workoutName.trim()) return
    setLoading(true)

    try {
      await addDoc(collection(db, "workouts"), {
        userId: user.uid,
        workoutName: workoutName,
        date: new Date().toISOString(),
        exercises: exercises.filter(ex => ex.exerciseName.trim() !== "") // filter out blank items
      })
      
      // Reset form fields
      setWorkoutName("")
      setExercises([{ exerciseName: "", trackingType: "Weight + Reps", sets: [{ weight: 0, reps: 0 }] }])
      setOpen(false)
      onWorkoutAdded() // Notify dashboard to fetch fresh data
    } catch (err) {
      console.error("Error saving workout:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="font-semibold">+ Log A Workout</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Log Workout Session</DialogTitle>
          <DialogDescription>Track your current exercises, weights, and repetitions.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="workoutName">Workout Name</Label>
            <Input 
              id="workoutName" 
              placeholder="e.g., Upper Body Focus, Push A" 
              value={workoutName} 
              onChange={e => setWorkoutName(e.target.value)}
              required 
            />
          </div>

          <div className="space-y-4">
            <Label className="text-base font-bold">Exercises</Label>
            {exercises.map((exercise, exIndex) => (
              <div key={exIndex} className="p-4 border border-slate-200 rounded-lg space-y-3 bg-slate-50/50">
                <div className="space-y-1">
                  <Input 
                    placeholder="Exercise Name (e.g., Bench Press)" 
                    value={exercise.exerciseName}
                    onChange={e => handleExerciseChange(exIndex, e.target.value)}
                    className="bg-white font-medium"
                  />
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-slate-500 px-1">
                    <span>Set</span>
                    <span>Weight (lbs / kg)</span>
                    <span>Reps</span>
                  </div>
                  
                  {exercise.sets.map((_set, setIndex) => (
                    <div key={setIndex} className="grid grid-cols-3 gap-2 items-center">
                      <span className="text-sm font-medium text-slate-600 pl-1">Set {setIndex + 1}</span>
                      <Input 
                        type="number" 
                        placeholder="Weight" 
                        onChange={e => handleSetChange(exIndex, setIndex, "weight", parseFloat(e.target.value) || 0)}
                        className="bg-white"
                      />
                      <Input 
                        type="number" 
                        placeholder="Reps" 
                        onChange={e => handleSetChange(exIndex, setIndex, "reps", parseInt(e.target.value) || 0)}
                        className="bg-white"
                      />
                    </div>
                  ))}
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => addSet(exIndex)} className="mt-1">
                  + Add Set
                </Button>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-2">
            <Button type="button" variant="outline" onClick={addExercise}>
              + Add Exercise
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Workout"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}