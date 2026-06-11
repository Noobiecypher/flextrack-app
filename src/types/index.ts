export type ExerciseTrackingType = 'Weight + Reps' | 'Distance + Time' | 'Time Only' | 'Reps Only';

export interface WorkoutSet {
  completed?: boolean;
  // Dynamic fields (optional depending on selected tracking type)
  weight?: number;
  reps?: number;
  timeMinutes?: number;
  timeSeconds?: number;
  distance?: number;
}

export interface Exercise {
  exerciseName: string;
  trackingType: ExerciseTrackingType;
  sets: WorkoutSet[];
}

export interface Workout {
  id?: string;
  userId: string;
  date: string; // ISO Date context format
  workoutName: string;
  exercises: Exercise[];
  isCompletedLog: boolean; // true = performed history entry, false = prescription template setup
  durationSeconds?: number;
}