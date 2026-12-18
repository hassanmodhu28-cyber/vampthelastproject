export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const TRAINING_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Sat'];
export const STORAGE_KEY = 'vampires_deen_xv4mpyr_v1';
const LEGACY_STORAGE_KEY = 'vampires_deen_xvamp1re_v1';
const SCHEMA_VERSION = 3;

export const DEFAULT_SPLIT = {
  Sun: {
    dayName: 'Sunday',
    title: 'Cardio + Shoulder Pump',
    subtitle: 'Side & rear delt width, plus conditioning',
    exercises: [
      { id: 'sun-1', name: 'Cable Lateral Raise', tier: 'S', note: 'Sweep wide, control down', sets: ['none', 'none', 'none', 'none'] },
      { id: 'sun-2', name: 'Reverse Pec Deck', tier: 'S', note: 'Full stretch at the front', sets: ['none', 'none', 'none'] },
      { id: 'sun-3', name: 'Incline Treadmill / StairMaster', tier: 'Cardio', note: 'Steady Zone 2 pace', sets: ['none'] },
    ],
  },
  Mon: {
    dayName: 'Monday',
    title: 'Push',
    subtitle: 'Chest, shoulders & triceps',
    exercises: [
      { id: 'mon-1', name: 'Machine Chest Press', tier: 'S+', note: 'Pause 1s on stretch', sets: ['none', 'none', 'none'] },
      { id: 'mon-2', name: 'Seated Cable Pec Flye', tier: 'S', note: 'Squeeze across centerline', sets: ['none', 'none', 'none'] },
      { id: 'mon-3', name: 'Seated DB Overhead Press', tier: 'A', note: 'Elbows slightly forward', sets: ['none', 'none', 'none'] },
      { id: 'mon-4', name: 'Cable Lateral Raise', tier: 'S', note: 'Constant tension', sets: ['none', 'none', 'none', 'none'] },
      { id: 'mon-5', name: 'Overhead Cable Triceps Ext', tier: 'S+', note: 'Deep long-head stretch', sets: ['none', 'none', 'none'] },
    ],
  },
  Tue: {
    dayName: 'Tuesday',
    title: 'Pull',
    subtitle: 'Back thickness, width & arms',
    exercises: [
      { id: 'tue-1', name: 'Lat Pulldown', tier: 'S', note: 'Drive elbows to hips', sets: ['none', 'none', 'none'] },
      { id: 'tue-2', name: 'Chest-Supported / Cable Row', tier: 'S', note: 'Full scapular protraction', sets: ['none', 'none', 'none'] },
      { id: 'tue-3', name: 'Reverse Pec Deck', tier: 'S', note: 'Lead with pinkies', sets: ['none', 'none', 'none'] },
      { id: 'tue-4', name: 'Face-Away Bayesian Curl', tier: 'S+', note: 'Keep elbows pinned back', sets: ['none', 'none', 'none'] },
      { id: 'tue-5', name: 'Preacher Hammer Curl', tier: 'S', note: 'No shoulder swing', sets: ['none', 'none', 'none'] },
      { id: 'tue-6', name: 'Triceps Pressdown', tier: 'A', note: 'Full lockout at the bottom', sets: ['none', 'none', 'none'] },
    ],
  },
  Wed: {
    dayName: 'Wednesday',
    title: 'Legs',
    subtitle: 'Quads, hamstrings & glutes',
    exercises: [
      { id: 'wed-1', name: 'Hack / Smith Machine Squat', tier: 'S+', note: 'Deep knee flexion', sets: ['none', 'none', 'none'] },
      { id: 'wed-2', name: 'Seated Hamstring Curl', tier: 'S', note: 'Lock hips down tight', sets: ['none', 'none', 'none'] },
      { id: 'wed-3', name: 'Bulgarian Split Squat', tier: 'S', note: 'Control balance on descent', sets: ['none', 'none', 'none'] },
      { id: 'wed-4', name: 'Leg Extension', tier: 'A', note: '1s squeeze at the top', sets: ['none', 'none', 'none'] },
      { id: 'wed-5', name: 'Machine Hip Abduction', tier: 'S', note: 'Lean slightly forward', sets: ['none', 'none', 'none'] },
    ],
  },
  Thu: {
    dayName: 'Thursday',
    title: 'Upper Body',
    subtitle: 'Back thickness, incline chest & delts',
    exercises: [
      { id: 'thu-1', name: 'Cable / Meadows Row', tier: 'S', note: 'Pull low toward hip', sets: ['none', 'none', 'none'] },
      { id: 'thu-2', name: 'One-Arm Lat Pulldown', tier: 'S', note: 'Rotate wrist inward', sets: ['none', 'none', 'none'] },
      { id: 'thu-3', name: 'Incline Dumbbell Press', tier: 'A', note: '30-degree bench angle', sets: ['none', 'none', 'none'] },
      { id: 'thu-4', name: 'Cable Lateral / Y Raise', tier: 'S', note: 'Slow eccentric', sets: ['none', 'none', 'none', 'none'] },
      { id: 'thu-5', name: 'Barbell Skullcrusher', tier: 'S', note: 'Lower behind crown', sets: ['none', 'none', 'none'] },
      { id: 'thu-6', name: 'Standing DB / Hammer Curl', tier: 'A', note: 'Full elbow extension', sets: ['none', 'none', 'none'] },
    ],
  },
  Fri: {
    dayName: 'Friday',
    title: 'Weekly Report & Rest',
    subtitle: 'Recovery hub & weight tracker',
    isReport: true,
    exercises: [],
  },
  Sat: {
    dayName: 'Saturday',
    title: 'Lower Body & Core',
    subtitle: 'Posterior chain, squats & abs',
    exercises: [
      { id: 'sat-1', name: 'Pendulum / Barbell Back Squat', tier: 'S', note: 'Brace core before descent', sets: ['none', 'none', 'none'] },
      { id: 'sat-2', name: 'Romanian Deadlift', tier: 'A', note: 'Hinge hips straight back', sets: ['none', 'none', 'none'] },
      { id: 'sat-3', name: '45-Degree Back Extension', tier: 'S', note: 'Round upper back slightly', sets: ['none', 'none', 'none'] },
      { id: 'sat-4', name: 'Seated Hamstring Curl', tier: 'S', note: 'Control the return', sets: ['none', 'none', 'none'] },
      { id: 'sat-5', name: 'Cable Crunches / Leg Raises', tier: 'S', note: 'Flex spine, not hips', sets: ['none', 'none', 'none'] },
    ],
  },
};

const clone = (value) => JSON.parse(JSON.stringify(value));
const shortDate = (date = new Date()) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export function createInitialState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    selectedDay: DAYS[new Date().getDay()],
    athleteName: 'x_V4mpyr',
    soundOn: true,
    workouts: clone(DEFAULT_SPLIT),
    weight: { previous: 82, current: 82, goal: 68, history: [{ date: shortDate(), value: 82 }] },
    history: [],
  };
}

export function sanitizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

  const workouts = {};
  for (const dayKey of DAYS) {
    const incoming = raw.workouts?.[dayKey];
    const fallback = base.workouts[dayKey];
    const source = Array.isArray(incoming?.exercises) ? incoming.exercises : fallback.exercises;
    workouts[dayKey] = {
      dayName: typeof incoming?.dayName === 'string' ? incoming.dayName : fallback.dayName,
      title: typeof incoming?.title === 'string' ? incoming.title : fallback.title,
      subtitle: typeof incoming?.subtitle === 'string' ? incoming.subtitle : fallback.subtitle,
      isReport: dayKey === 'Fri' || Boolean(incoming?.isReport),
      exercises: source
        .filter((exercise) => exercise && typeof exercise.name === 'string' && exercise.name.trim())
        .map((exercise, index) => ({
          id: typeof exercise.id === 'string' && exercise.id ? exercise.id : `${dayKey.toLowerCase()}-${index + 1}`,
          name: exercise.name.trim().slice(0, 80),
          tier: ['S+', 'S', 'A', 'Cardio'].includes(exercise.tier) ? exercise.tier : 'S',
          note: typeof exercise.note === 'string' ? exercise.note.slice(0, 160) : '',
          sets: Array.isArray(exercise.sets) && exercise.sets.length
            ? exercise.sets.slice(0, 10).map((status) => ['done', 'cross'].includes(status) ? status : 'none')
            : ['none', 'none', 'none'],
        })),
    };
  }

  const rawWeight = raw.weight && typeof raw.weight === 'object' ? raw.weight : {};
  const validWeight = (value, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 && number < 1000 ? Number(number.toFixed(1)) : fallback;
  };
  const previous = validWeight(rawWeight.previous, base.weight.previous);
  const current = validWeight(rawWeight.current, previous);
  const goal = validWeight(rawWeight.goal, base.weight.goal);
  const weightHistory = Array.isArray(rawWeight.history)
    ? rawWeight.history
      .filter((entry) => entry && typeof entry.date === 'string' && Number.isFinite(Number(entry.value)) && Number(entry.value) > 0)
      .slice(-500)
      .map((entry) => ({ date: entry.date.slice(0, 40), value: Number(Number(entry.value).toFixed(1)) }))
    : [];
  const history = Array.isArray(raw.history)
    ? raw.history
      .filter((entry) => entry && typeof entry.title === 'string' && typeof entry.date === 'string')
      .slice(-500)
      .map((entry) => ({
        date: entry.date.slice(0, 40),
        dayKey: DAYS.includes(entry.dayKey) ? entry.dayKey : '',
        title: entry.title.slice(0, 80),
        doneSets: Math.max(0, Number.parseInt(entry.doneSets, 10) || 0),
        totalSets: Math.max(0, Number.parseInt(entry.totalSets, 10) || 0),
        duration: typeof entry.duration === 'string' ? entry.duration.slice(0, 20) : '00:00',
      }))
    : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    selectedDay: DAYS.includes(raw.selectedDay) ? raw.selectedDay : base.selectedDay,
    athleteName: typeof raw.athleteName === 'string' && raw.athleteName.trim()
      ? raw.athleteName.trim().slice(0, 20)
      : base.athleteName,
    soundOn: raw.soundOn !== false,
    workouts,
    weight: {
      previous,
      current,
      goal,
      history: weightHistory.length ? weightHistory : [{ date: shortDate(), value: current }],
    },
    history,
  };
}

export function loadAppState() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (stored) return sanitizeState(JSON.parse(stored));
  } catch (error) {
    console.warn('Saved workout data could not be read. Starting with a safe default.', error);
  }
  return createInitialState();
}

export function getDayStats(day) {
  let total = 0;
  let done = 0;
  let skipped = 0;
  let completedExercises = 0;
  const exercises = day?.exercises || [];
  for (const exercise of exercises) {
    if (exercise.sets.length > 0 && exercise.sets.every((status) => status === 'done')) completedExercises += 1;
    for (const status of exercise.sets) {
      total += 1;
      if (status === 'done') done += 1;
      if (status === 'cross') skipped += 1;
    }
  }
  return { total, done, skipped, exercises: exercises.length, completedExercises };
}

export function getWeeklyStats(workouts) {
  const summary = { totalSets: 0, doneSets: 0, skippedSets: 0, totalExercises: 0, completedExercises: 0, activeDays: 0 };
  for (const dayKey of TRAINING_DAYS) {
    const stats = getDayStats(workouts[dayKey]);
    summary.totalSets += stats.total;
    summary.doneSets += stats.done;
    summary.skippedSets += stats.skipped;
    summary.totalExercises += stats.exercises;
    summary.completedExercises += stats.completedExercises;
    if (stats.done > 0) summary.activeDays += 1;
  }
  summary.percent = summary.totalSets ? Math.round((summary.doneSets / summary.totalSets) * 100) : 0;
  return summary;
}

export function formatDuration(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}
