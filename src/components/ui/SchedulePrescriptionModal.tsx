import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { db } from "@/firebase/config";
import { collection, addDoc } from "firebase/firestore";
import { ExerciseTrackingType } from "@/types";
// Import any UI components you are using, like Button or Input here

export default function SchedulePrescriptionModal({
  onPrescriptionAdded,
}: {
  onPrescriptionAdded: () => void;
}) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState("Monday");
  const [routineLabel, setRoutineLabel] = useState("");

  const [exercises, setExercises] = useState([
    {
      exerciseName: "",
      trackingType: "Weight + Reps" as ExerciseTrackingType,
      setsCount: 1,
    },
  ]);

  const handleSave = async () => {
    if (!user || !routineLabel) return;
    try {
      const formattedExercises = exercises.map((ex) => ({
        exerciseName: ex.exerciseName,
        trackingType: ex.trackingType,
        sets: Array.from({ length: ex.setsCount }).map(() => ({
          weight: 0,
          reps: 0,
          distance: 0,
          timeMinutes: 0,
          timeSeconds: 0,
          completed: false,
        })),
      }));

      await addDoc(collection(db, "workouts"), {
        userId: user.uid,
        workoutName: routineLabel,
        date: dayOfWeek, // Saving as "Monday", "Tuesday", etc.
        isCompletedLog: false, // This tells the database it's a TEMPLATE, not a finished workout
        exercises: formattedExercises,
      });

      setIsOpen(false);
      onPrescriptionAdded();
    } catch (err) {
      console.error("Error saving routine:", err);
    }
  };

  // If the modal is closed, just render the trigger button
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="bg-white text-zinc-900 border-zinc-200 hover:bg-zinc-900 hover:text-white hover:border-zinc-900 dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-100 dark:hover:text-zinc-900 dark:hover:border-zinc-100 border hover:-translate-y-0.5 active:scale-95 active:translate-y-0 shadow-sm hover:shadow-md transition-all duration-300 px-4 py-2 rounded-lg font-mono text-xs flex items-center gap-2 select-none"
      >
        Schedule Routines
      </button>
    );
  }

  // The Active Modal
  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      {/* Notice the container below: bg-white for light mode, dark:bg-zinc-950 for dark mode.
        Text is text-zinc-900 for light mode, dark:text-zinc-100 for dark.
      */}
      <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl max-w-lg w-full p-6 space-y-6 shadow-2xl text-zinc-900 dark:text-zinc-100 animate-fadeIn relative">
        <button
          onClick={() => setIsOpen(false)}
          className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
        >
          ✕
        </button>

        <div>
          <h3 className="text-xl font-black uppercase text-yellow-500 tracking-tight">
            Pre-Plan Weekly Routine Splits
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Program structural routine layouts for specific target days.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono font-bold uppercase text-zinc-500 dark:text-zinc-400">
              Day of the week
            </label>
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(e.target.value)}
              className="w-full h-10 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-sm rounded px-3 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 focus:outline-none"
            >
              {[
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
              ].map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono font-bold uppercase text-zinc-500 dark:text-zinc-400">
              Routine Target Label
            </label>
            <input
              type="text"
              placeholder="e.g. Legs Hypertrophy"
              value={routineLabel}
              onChange={(e) => setRoutineLabel(e.target.value)}
              className="w-full h-10 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-sm rounded px-3 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 focus:outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
            />
          </div>
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-mono font-bold uppercase text-zinc-500 dark:text-zinc-400 tracking-widest border-b border-zinc-200 dark:border-zinc-800 pb-1 block">
            Exercise Configuration
          </label>

          {exercises.map((ex, idx) => (
            <div
              key={idx}
              className="bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-200 dark:border-zinc-800/80 rounded-lg p-4 space-y-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Exercise Name"
                  value={ex.exerciseName}
                  onChange={(e) => {
                    const newEx = [...exercises];
                    newEx[idx].exerciseName = e.target.value;
                    setExercises(newEx);
                  }}
                  className="w-full h-9 bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 text-sm rounded px-3 focus:border-yellow-500 focus:outline-none"
                />
                <select
                  value={ex.trackingType}
                  onChange={(e) => {
                    const newEx = [...exercises];
                    newEx[idx].trackingType = e.target
                      .value as ExerciseTrackingType;
                    setExercises(newEx);
                  }}
                  className="w-full h-9 bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 text-sm rounded px-3 focus:border-yellow-500 focus:outline-none"
                >
                  <option value="Weight + Reps">Weight + Reps</option>
                  <option value="Distance + Time">Distance + Time</option>
                  <option value="Time Only">Time Only</option>
                  <option value="Reps Only">Reps Only</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-[10px] font-mono text-zinc-500 italic">
                  Tracking style:{" "}
                  <span className="text-yellow-600 dark:text-yellow-500 not-italic font-bold">
                    {ex.trackingType}
                  </span>{" "}
                  configured.
                </p>
                <div className="flex items-center gap-3 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded px-2 py-1">
                  <button
                    onClick={() => {
                      const newEx = [...exercises];
                      newEx[idx].setsCount = Math.max(
                        1,
                        newEx[idx].setsCount - 1
                      );
                      setExercises(newEx);
                    }}
                    className="text-zinc-500 hover:text-yellow-500 font-bold px-1"
                  >
                    -
                  </button>
                  <span className="text-xs font-mono font-bold w-10 text-center">
                    {ex.setsCount} Set{ex.setsCount !== 1 && "s"}
                  </span>
                  <button
                    onClick={() => {
                      const newEx = [...exercises];
                      newEx[idx].setsCount += 1;
                      setExercises(newEx);
                    }}
                    className="text-zinc-500 hover:text-yellow-500 font-bold px-1"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-between gap-3 pt-2">
          <button
            onClick={() =>
              setExercises([
                ...exercises,
                {
                  exerciseName: "",
                  trackingType: "Weight + Reps",
                  setsCount: 1,
                },
              ])
            }
            className="px-4 py-2 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs font-mono font-bold uppercase rounded transition-colors"
          >
            + Add Exercise Block
          </button>
          <button
            onClick={handleSave}
            className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-black text-xs font-black uppercase tracking-wider py-2 rounded shadow-md transition-all"
          >
            Save Pre-Planned Routine
          </button>
        </div>
      </div>
    </div>
  );
}
