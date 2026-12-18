import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DAYS,
  TRAINING_DAYS,
  STORAGE_KEY,
  formatDuration,
  getDayStats,
  getWeeklyStats,
  loadAppState,
  sanitizeState,
} from './data.js';

const ASSET_BASE = import.meta.env.BASE_URL;
const TIER_LABELS = { 'S+': 'Heavy', S: 'Core', A: 'Accessory', Cardio: 'Cardio' };
const clone = (value) => JSON.parse(JSON.stringify(value));
const displayDate = (date = new Date()) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

let audioContext;
function unlockAudio() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch {
    // Audio is optional on browsers that restrict it.
  }
}

function playBeep() {
  try {
    if (!audioContext) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(660, audioContext.currentTime);
    gain.gain.setValueAtTime(0.11, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.3);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.3);
  } catch {
    // Audio is optional on browsers that restrict it.
  }
}

function haptic(duration = 12) {
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate(duration);
  } catch {
    // Vibration is not available in iOS Safari.
  }
}

function Icon({ name, size = 20 }) {
  const shared = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'settings') return <svg {...shared}><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1a2 2 0 1 1-2.8 2.8l-.2-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5v.2a2 2 0 1 1-4 0V19a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.2.1a2 2 0 1 1-2.8-2.8L4.2 15a1.7 1.7 0 0 0-.3-1.8 1.7 1.7 0 0 0-1.5-1H2a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.2a2 2 0 1 1 2.8-2.8l.2.1a1.7 1.7 0 0 0 1.8.3 1.7 1.7 0 0 0 1-1.5V1.2a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.2-.1a2 2 0 1 1 2.8 2.8l-.1.2a1.7 1.7 0 0 0 .3 1.8 1.7 1.7 0 0 0 1.5 1h.2a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 1 1.7 1.7 0 0 0 .3 1.8Z" transform="translate(1.2 1.2) scale(.9)" /></svg>;
  if (name === 'chart') return <svg {...shared}><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 5-6" /><path d="M17 7h2v2" /></svg>;
  if (name === 'clock') return <svg {...shared}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
  if (name === 'home') return <svg {...shared}><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></svg>;
  if (name === 'download') return <svg {...shared}><path d="M12 3v12m-5-5 5 5 5-5M4 20h16" /></svg>;
  return <svg {...shared}><path d="M5 12h14M12 5l7 7-7 7" /></svg>;
}

function TierBadge({ tier }) {
  return <span className={`tier-badge tier-${tier.replace('+', 'plus').toLowerCase()}`}>{TIER_LABELS[tier] || tier}</span>;
}

function Modal({ title, eyebrow, onClose, children, wide = false }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal-panel ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-header">
          <div>
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            <h2>{title}</h2>
          </div>
          <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close dialog">×</button>
        </header>
        <div className="modal-content">{children}</div>
      </section>
    </div>
  );
}

function Sparkline({ entries }) {
  if (entries.length < 2) {
    return <div className="chart-empty">Log at least two weigh-ins to see your trend.</div>;
  }
  const values = entries.slice(-8).map((entry) => entry.value);
  const low = Math.min(...values) - 0.5;
  const range = Math.max(Math.max(...values) - low + 0.5, 1);
  const points = values.map((value, index) => ({
    x: 10 + index / (values.length - 1) * 280,
    y: 68 - ((value - low) / range) * 48,
  }));
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
  const area = `${line} L 290 76 L 10 76 Z`;
  return (
    <svg className="weight-chart" viewBox="0 0 300 80" role="img" aria-label="Recent weight trend">
      <path d={area} className="chart-area" />
      <path d={line} className="chart-line" />
      {points.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="3.5" className="chart-point" />)}
    </svg>
  );
}

function LoginGate({ name, onNameChange, onEnter, onPreview, stage }) {
  return (
    <div className="intro-overlay" role="presentation">
      {stage === 'splash' ? (
        <div className="splash-screen" aria-label="Vampyr gym app loading">
          <div className="splash-mark"><img src={`${ASSET_BASE}vampyr-mark.svg`} alt="Vampyr bat and X emblem" /></div>
          <p className="splash-kicker">TRAIN WITH INTENT</p>
          <h1>ENTER THE CRYPT</h1>
          <span className="loading-line" />
          <button className="text-button splash-skip" type="button" onClick={onPreview}>Skip intro</button>
        </div>
      ) : stage === 'preview' ? (
        <div className="preview-screen">
          <button className="text-button preview-back" type="button" onClick={onPreview}>← Back</button>
          <img className="preview-logo" src={`${ASSET_BASE}vampyr-mark.svg`} alt="Vampyr bat and X emblem" />
          <div className="wordmark wordmark-large"><span>VAMPYR</span><small>TRAINING CLUB</small></div>
        </div>
      ) : (
        <form className="login-card" onSubmit={onEnter}>
          <img className="login-logo" src={`${ASSET_BASE}vampyr-mark.svg`} alt="Vampyr bat and X emblem" />
          <span className="eyebrow">YOUR PRIVATE TRAINING LOG</span>
          <h1>Welcome back.</h1>
          <p>Your plan, your pace. Everything stays on this device.</p>
          <label className="field-label" htmlFor="athlete-name">Athlete name</label>
          <input id="athlete-name" name="athleteName" className="text-input" maxLength={20} autoComplete="nickname" value={name} onChange={(event) => onNameChange(event.target.value)} placeholder="x_V4mpyr" />
          <button className="button button-primary gate-enter" type="submit">Enter the crypt <Icon name="arrow" size={17} /></button>
          <button className="text-button gate-preview" type="button" onClick={onPreview}>View the emblem</button>
          <p className="local-note"><span className="status-dot" /> Offline-ready. No account required.</p>
        </form>
      )}
    </div>
  );
}

export default function App() {
  const [state, setState] = useState(loadAppState);
  const [modal, setModal] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editNote, setEditNote] = useState('');
  const [newExercise, setNewExercise] = useState({ name: '', tier: 'S', sets: 3, note: '' });
  const [weightDraft, setWeightDraft] = useState({});
  const [toast, setToast] = useState('');
  const [intro, setIntro] = useState('splash');
  const [online, setOnline] = useState(() => navigator.onLine);
  const [now, setNow] = useState(Date.now());
  const [rest, setRest] = useState(null);
  const [scrollTopVisible, setScrollTopVisible] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const mainRef = useRef(null);
  const touchStart = useRef(null);
  const toastTimeout = useRef(null);
  const sessionStart = useRef(Date.now());

  const selectedDay = state.selectedDay;
  const day = state.workouts[selectedDay];
  const dayStats = useMemo(() => getDayStats(day), [day]);
  const weeklyStats = useMemo(() => getWeeklyStats(state.workouts), [state.workouts]);
  const today = DAYS[new Date().getDay()];

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(toastTimeout.current);
    toastTimeout.current = window.setTimeout(() => setToast(''), 2300);
  }, []);

  const updateData = useCallback((mutator) => {
    setState((current) => {
      const next = clone(current);
      mutator(next);
      return next;
    });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn('Workout data could not be saved to this device.', error);
      notify('Storage is full. Export a backup to keep your data safe.');
    }
  }, [state, notify]);

  useEffect(() => {
    const ticker = window.setInterval(() => setNow(Date.now()), 1000);
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    });
    return () => {
      window.clearInterval(ticker);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearTimeout(toastTimeout.current);
    };
  }, []);

  useEffect(() => {
    if (intro !== 'splash') return undefined;
    const timeout = window.setTimeout(() => setIntro('gate'), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 1250);
    return () => window.clearTimeout(timeout);
  }, [intro]);

  useEffect(() => {
    const handleKeydown = (event) => {
      if (event.key === 'Escape') setModal(null);
    };
    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, []);

  useEffect(() => {
    if (!rest || rest.paused) return undefined;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((rest.endsAt - Date.now()) / 1000));
      if (remaining <= 0) {
        setRest(null);
        haptic(28);
        if (state.soundOn) playBeep();
        notify('Rest complete. Back to work.');
      } else {
        setRest((current) => current && current.remaining !== remaining ? { ...current, remaining } : current);
      }
    };
    tick();
    const interval = window.setInterval(tick, 400);
    return () => window.clearInterval(interval);
  }, [rest?.endsAt, rest?.paused, state.soundOn, notify]);

  useEffect(() => {
    if (!modal) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [modal]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register(`${ASSET_BASE}sw.js`, { updateViaCache: 'none' }).catch((error) => {
      console.warn('Offline support could not be initialized.', error);
    });
  }, []);

  const selectDay = useCallback((dayKey, resetScroll = true) => {
    updateData((draft) => { draft.selectedDay = dayKey; });
    if (resetScroll && mainRef.current) mainRef.current.scrollTop = 0;
  }, [updateData]);

  const navigateDay = useCallback((offset) => {
    haptic(10);
    const index = DAYS.indexOf(selectedDay);
    selectDay(DAYS[(index + offset + DAYS.length) % DAYS.length]);
  }, [selectDay, selectedDay]);

  const startRest = useCallback((seconds) => {
    unlockAudio();
    setRest({ remaining: seconds, total: seconds, endsAt: Date.now() + seconds * 1000, paused: false, pausedRemaining: seconds });
  }, []);

  const stopRest = useCallback(() => setRest(null), []);

  const adjustRest = (delta) => setRest((current) => {
    if (!current) return current;
    const remaining = Math.max(5, current.remaining + delta);
    return {
      ...current,
      remaining,
      total: Math.max(current.total, remaining),
      endsAt: current.paused ? current.endsAt : Date.now() + remaining * 1000,
      pausedRemaining: current.paused ? remaining : current.pausedRemaining,
    };
  });

  const setStatus = (exerciseId, setIndex, target) => {
    const exercise = day.exercises.find((item) => item.id === exerciseId);
    const shouldStartTimer = target === 'done' && exercise?.sets[setIndex] !== 'done';
    updateData((draft) => {
      const current = draft.workouts[selectedDay].exercises.find((item) => item.id === exerciseId);
      if (!current || setIndex < 0 || setIndex >= current.sets.length) return;
      current.sets[setIndex] = current.sets[setIndex] === target ? 'none' : target;
    });
    haptic(target === 'done' ? 14 : 8);
    if (shouldStartTimer) startRest(exercise?.tier === 'S+' ? 180 : 90);
  };

  const markAllSets = (exerciseId) => {
    const exercise = day.exercises.find((item) => item.id === exerciseId);
    const shouldStartTimer = Boolean(exercise && !exercise.sets.every((status) => status === 'done'));
    updateData((draft) => {
      const current = draft.workouts[selectedDay].exercises.find((item) => item.id === exerciseId);
      if (!current) return;
      const allDone = current.sets.length > 0 && current.sets.every((status) => status === 'done');
      current.sets = current.sets.map(() => allDone ? 'none' : 'done');
    });
    haptic(16);
    if (shouldStartTimer) startRest(90);
  };

  const adjustSets = (exerciseId, amount) => {
    let changed = false;
    updateData((draft) => {
      const exercise = draft.workouts[selectedDay].exercises.find((item) => item.id === exerciseId);
      if (!exercise) return;
      if (amount > 0 && exercise.sets.length < 10) exercise.sets.push('none');
      else if (amount < 0 && exercise.sets.length > 1) exercise.sets.pop();
      else return;
      changed = true;
    });
    if (changed) haptic(8);
  };

  const openAddExercise = () => {
    setNewExercise({ name: '', tier: 'S', sets: 3, note: '' });
    setModal('add');
  };

  const addExercise = (event) => {
    event.preventDefault();
    const name = newExercise.name.trim();
    if (!name || selectedDay === 'Fri') return;
    const sets = Math.min(10, Math.max(1, Number.parseInt(newExercise.sets, 10) || 3));
    updateData((draft) => {
      draft.workouts[selectedDay].exercises.push({
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: name.slice(0, 80),
        tier: newExercise.tier,
        note: newExercise.note.trim().slice(0, 160),
        sets: Array.from({ length: sets }, () => 'none'),
      });
    });
    setModal(null);
    notify('Exercise added to your day.');
  };

  const openEditExercise = (exercise) => {
    setEditingId(exercise.id);
    setEditNote(exercise.note || '');
    setModal('edit');
  };

  const saveExerciseNote = (event) => {
    event.preventDefault();
    updateData((draft) => {
      const exercise = draft.workouts[selectedDay].exercises.find((item) => item.id === editingId);
      if (exercise) exercise.note = editNote.trim().slice(0, 160);
    });
    setModal(null);
    notify('Exercise note saved.');
  };

  const deleteExercise = () => {
    updateData((draft) => {
      draft.workouts[selectedDay].exercises = draft.workouts[selectedDay].exercises.filter((item) => item.id !== editingId);
    });
    setModal(null);
    notify('Exercise removed.');
  };

  const archiveSession = () => {
    if (dayStats.done === 0) {
      notify('Mark at least one set complete first.');
      return;
    }
    const duration = formatDuration((Date.now() - sessionStart.current) / 1000);
    updateData((draft) => {
      const stats = getDayStats(draft.workouts[selectedDay]);
      draft.history.push({
        date: displayDate(),
        dayKey: selectedDay,
        title: draft.workouts[selectedDay].title,
        doneSets: stats.done,
        totalSets: stats.total,
        duration,
      });
    });
    sessionStart.current = Date.now();
    haptic(20);
    notify('Session archived. Nice work.');
  };

  const changeWeight = (field, value) => {
    const number = Number.parseFloat(value);
    if (!Number.isFinite(number) || number <= 0 || number >= 1000) return false;
    updateData((draft) => { draft.weight[field] = Number(number.toFixed(1)); });
    setWeightDraft((draft) => ({ ...draft, [field]: undefined }));
    return true;
  };

  const nudgeWeight = (amount) => {
    const value = Math.max(20, state.weight.current + amount);
    updateData((draft) => { draft.weight.current = Number(value.toFixed(1)); });
    setWeightDraft((draft) => ({ ...draft, current: undefined }));
    haptic(8);
  };

  const logWeight = () => {
    const draftValue = Number.parseFloat(weightDraft.current ?? state.weight.current);
    if (!Number.isFinite(draftValue) || draftValue <= 0 || draftValue >= 1000) {
      notify('Enter a valid weight first.');
      return;
    }
    const value = Number(draftValue.toFixed(1));
    const date = displayDate();
    updateData((draft) => {
      draft.weight.current = value;
      const latest = draft.weight.history[draft.weight.history.length - 1];
      if (latest?.date === date) latest.value = value;
      else draft.weight.history.push({ date, value });
    });
    setWeightDraft((draft) => ({ ...draft, current: undefined }));
    haptic(14);
    notify(`Logged ${value.toFixed(1)} kg.`);
  };

  const resetWeek = () => {
    updateData((draft) => {
      for (const dayKey of TRAINING_DAYS) {
        for (const exercise of draft.workouts[dayKey].exercises) exercise.sets = exercise.sets.map(() => 'none');
      }
    });
    setModal(null);
    notify('A fresh week is ready.');
  };

  const exportBackup = () => {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Vampyr-training-backup.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify('Backup exported.');
    } catch {
      notify('Backup export failed.');
    }
  };

  const importBackup = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object' || !parsed.workouts) throw new Error('Invalid backup format');
      setState(sanitizeState(parsed));
      setWeightDraft({});
      setModal(null);
      notify('Backup restored on this device.');
    } catch {
      notify('That backup could not be read.');
    } finally {
      event.target.value = '';
    }
  };

  const enterApp = (event) => {
    event.preventDefault();
    const name = event.currentTarget.elements.athleteName.value.trim().slice(0, 20) || 'x_V4mpyr';
    updateData((draft) => { draft.athleteName = name; });
    unlockAudio();
    haptic(16);
    setIntro('closed');
    notify(`Welcome, ${name}.`);
  };

  const installApp = async () => {
    if (!installPrompt) {
      notify('In Safari, tap Share, then Add to Home Screen.');
      return;
    }
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const switchBySwipe = (event) => {
    if (event.target.closest('input, select, textarea, button, [role="dialog"]')) return;
    touchStart.current = { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY };
  };

  const finishSwipe = (event) => {
    if (!touchStart.current) return;
    const dx = event.changedTouches[0].clientX - touchStart.current.x;
    const dy = event.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) navigateDay(dx < 0 ? 1 : -1);
  };

  const scrollToTop = () => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  const clockText = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const sessionDuration = formatDuration((now - sessionStart.current) / 1000);
  const restPercent = rest ? Math.max(0, Math.min(100, rest.remaining / rest.total * 100)) : 100;

  const openSettings = () => setModal('settings');
  const openStats = () => setModal('stats');

  return (
    <div className="app-frame">
      <header className="topbar safe-top">
        <button className="clock-control" type="button" onClick={() => rest ? stopRest() : startRest(90)} aria-label={rest ? 'Stop rest timer' : 'Start 90 second rest timer'}>
          <span className="clock-label"><Icon name="clock" size={15} /> {clockText}</span>
          <span className={`rest-pill ${rest ? 'rest-pill-active' : ''}`}>{rest ? formatDuration(rest.remaining) : '90 SEC REST'}</span>
        </button>
        <div className="brand-lockup">
          <img src={`${ASSET_BASE}vampyr-mark.svg`} alt="" className="header-mark" />
          <div className="wordmark"><span>VAMPYR</span><small>TRAINING CLUB</small></div>
        </div>
        <div className="header-actions">
          <button className="icon-button" type="button" onClick={openStats} aria-label="Open weekly statistics"><Icon name="chart" /></button>
          <button className="icon-button" type="button" onClick={openSettings} aria-label="Open settings"><Icon name="settings" /></button>
        </div>
        <div className="header-footline"><span className="athlete-name">{state.athleteName}</span><span className={`network-indicator ${online ? 'is-online' : 'is-offline'}`}><i />{online ? 'READY OFFLINE' : 'OFFLINE MODE'}</span></div>
        {rest && <div className="rest-panel">
          <div className="rest-panel-top"><strong>REST TIMER</strong><span className="rest-countdown">{formatDuration(rest.remaining)}</span></div>
          <div className="rest-controls">
            <button type="button" onClick={() => adjustRest(-15)}>−15s</button>
            <button type="button" onClick={() => adjustRest(30)}>+30s</button>
            <button type="button" onClick={() => setRest((current) => current && current.paused
              ? { ...current, paused: false, endsAt: Date.now() + current.pausedRemaining * 1000, remaining: current.pausedRemaining }
              : { ...current, paused: true, pausedRemaining: current.remaining })}>{rest.paused ? 'Resume' : 'Pause'}</button>
            <button type="button" onClick={stopRest}>Skip</button>
          </div>
          <div className="timer-presets">{[60, 90, 180].map((seconds) => <button key={seconds} type="button" onClick={() => startRest(seconds)}>{seconds}s</button>)}</div>
          <div className="rest-track"><span style={{ width: `${restPercent}%` }} /></div>
        </div>}
      </header>

      <nav className="day-strip" aria-label="Workout days">
        {DAYS.map((dayKey) => {
          const stats = getDayStats(state.workouts[dayKey]);
          const complete = dayKey !== 'Fri' && stats.total > 0 && stats.done === stats.total;
          return <button key={dayKey} className={`day-tab ${selectedDay === dayKey ? 'selected' : ''} ${dayKey === today ? 'is-today' : ''}`} type="button" onClick={() => selectDay(dayKey)} aria-current={selectedDay === dayKey ? 'page' : undefined}>
            <span>{dayKey}</span>
            <i className={complete ? 'tab-indicator complete' : dayKey === 'Fri' ? 'tab-indicator report' : 'tab-indicator'}>{dayKey === 'Fri' ? '✳' : complete ? '✓' : ''}</i>
          </button>;
        })}
      </nav>

      <main ref={mainRef} className="main-scroll" onScroll={(event) => setScrollTopVisible(event.currentTarget.scrollTop > 280)} onTouchStart={switchBySwipe} onTouchEnd={finishSwipe}>
        {selectedDay === 'Fri' ? (
          <section className="report-page">
            <div className="page-heading report-heading">
              <div><span className="eyebrow">FRIDAY / RECOVERY</span><h1>Weekly report</h1><p>Your week at a glance, {state.athleteName}.</p></div>
              <div className="progress-ring" style={{ '--progress': `${weeklyStats.percent}%` }}><div><strong>{weeklyStats.percent}<small>%</small></strong><span>COMPLETE</span></div></div>
            </div>
            <div className="metric-grid">
              <article className="metric-card"><span>SETS DONE</span><strong>{weeklyStats.doneSets}</strong></article>
              <article className="metric-card"><span>SETS SKIPPED</span><strong>{weeklyStats.skippedSets}</strong></article>
              <article className="metric-card"><span>ACTIVE DAYS</span><strong>{weeklyStats.activeDays}<small> / 6</small></strong></article>
            </div>
            <section className="panel chart-panel">
              <div className="section-heading"><div><span className="eyebrow">CONSISTENCY</span><h2>Day by day</h2></div><span className="muted-label">SET COMPLETION</span></div>
              <div className="weekly-bars">{TRAINING_DAYS.map((dayKey) => {
                const stats = getDayStats(state.workouts[dayKey]);
                const percent = stats.total ? Math.round(stats.done / stats.total * 100) : 0;
                return <div className="weekly-bar" key={dayKey}><span>{percent}%</span><div className="bar-track"><i style={{ height: `${percent}%` }} /></div><small>{dayKey}</small></div>;
              })}</div>
            </section>
            <section className="panel weight-panel">
              <div className="section-heading"><div><span className="eyebrow">BODY METRICS</span><h2>Weight check-in</h2></div><span className={`weight-change ${state.weight.current <= state.weight.previous ? 'change-down' : 'change-up'}`}>{(state.weight.current - state.weight.previous > 0 ? '+' : '')}{(state.weight.current - state.weight.previous).toFixed(1)} kg</span></div>
              <p className="weight-goal">Goal: <strong>{state.weight.goal.toFixed(1)} kg</strong><span>{state.weight.current <= state.weight.goal ? 'Goal reached' : `${(state.weight.current - state.weight.goal).toFixed(1)} kg to go`}</span></p>
              <div className="weight-fields">
                <label><span>PREVIOUS</span><div><input type="number" step="0.1" inputMode="decimal" value={weightDraft.previous ?? state.weight.previous} onChange={(event) => setWeightDraft((draft) => ({ ...draft, previous: event.target.value }))} onBlur={(event) => changeWeight('previous', event.target.value)} /><em>kg</em></div></label>
                <label><span>CURRENT</span><div><input type="number" step="0.1" inputMode="decimal" value={weightDraft.current ?? state.weight.current} onChange={(event) => setWeightDraft((draft) => ({ ...draft, current: event.target.value }))} onBlur={(event) => changeWeight('current', event.target.value)} /><em>kg</em></div></label>
                <label><span>GOAL</span><div><input type="number" step="0.1" inputMode="decimal" value={weightDraft.goal ?? state.weight.goal} onChange={(event) => setWeightDraft((draft) => ({ ...draft, goal: event.target.value }))} onBlur={(event) => changeWeight('goal', event.target.value)} /><em>kg</em></div></label>
              </div>
              <div className="weight-actions"><button className="button button-quiet" type="button" onClick={() => nudgeWeight(-0.5)}>−0.5</button><button className="button button-quiet" type="button" onClick={() => nudgeWeight(0.5)}>+0.5</button><button className="button button-primary" type="button" onClick={logWeight}>Log today</button></div>
              <div className="trend-heading"><span>RECENT TREND</span><span>{state.weight.history.length} entries</span></div>
              <Sparkline entries={state.weight.history} />
            </section>
            <section className="panel sessions-panel">
              <div className="section-heading"><div><span className="eyebrow">TRAINING LOG</span><h2>Recent sessions</h2></div><span className="muted-label">{state.history.length} ARCHIVED</span></div>
              {state.history.length ? <div className="session-list">{state.history.slice(-6).reverse().map((session, index) => <article className="session-row" key={`${session.date}-${session.title}-${index}`}><span className="session-day">{session.dayKey || 'GYM'}</span><div><strong>{session.title}</strong><small>{session.date} · {session.duration}</small></div><span className="session-sets">{session.doneSets}/{session.totalSets}</span></article>)}</div> : <p className="empty-copy">Your archived workouts will show up here.</p>}
            </section>
            <button className="button button-outline reset-week-button" type="button" onClick={() => setModal('reset')}>Reset sets for a new week</button>
          </section>
        ) : (
          <section className="workout-page">
            <div className="page-heading workout-heading">
              <div><span className="eyebrow">{day.dayName.toUpperCase()} {selectedDay === today && <b className="today-label">TODAY</b>}</span><h1>{day.title}</h1><p>{day.subtitle}</p><span className="session-time"><Icon name="clock" size={13} /> SESSION {sessionDuration}</span></div>
              <div className="day-progress"><strong>{dayStats.total ? Math.round(dayStats.done / dayStats.total * 100) : 0}<small>%</small></strong><span>{dayStats.done}/{dayStats.total} SETS</span></div>
            </div>
            {dayStats.total > 0 && dayStats.done === dayStats.total && <div className="complete-banner"><span>✦</span> SESSION COMPLETE <span>✦</span><small>Blood oath fulfilled.</small></div>}
            {day.exercises.length ? <div className="exercise-list">{day.exercises.map((exercise, index) => {
              const complete = exercise.sets.length > 0 && exercise.sets.every((status) => status === 'done');
              return <article key={exercise.id} className={`exercise-card ${complete ? 'exercise-complete' : ''}`}>
                <div className="exercise-head">
                  <button className="exercise-title-button" type="button" onClick={() => openEditExercise(exercise)} aria-label={`Edit ${exercise.name}`}>
                    <span className="exercise-index">{String(index + 1).padStart(2, '0')}</span><span className="exercise-title-content"><strong>{exercise.name}</strong><span className="exercise-meta"><TierBadge tier={exercise.tier} /><span>{exercise.sets.length} {exercise.sets.length === 1 ? 'SET' : 'SETS'}</span>{exercise.note && <small>{exercise.note}</small>}</span></span>
                  </button>
                  <div className="exercise-actions"><button type="button" onClick={() => adjustSets(exercise.id, -1)} aria-label={`Remove a set from ${exercise.name}`} disabled={exercise.sets.length <= 1}>−</button><button type="button" onClick={() => adjustSets(exercise.id, 1)} aria-label={`Add a set to ${exercise.name}`} disabled={exercise.sets.length >= 10}>+</button><button className={`all-sets-button ${complete ? 'is-done' : ''}`} type="button" onClick={() => markAllSets(exercise.id)}>All <span>✓</span></button></div>
                </div>
                <div className="set-list">{exercise.sets.map((status, setIndex) => <div className={`set-row ${status !== 'none' ? `set-${status}` : ''}`} key={`${exercise.id}-${setIndex}`}>
                  <div className="set-label"><span>SET {String(setIndex + 1).padStart(2, '0')}</span>{status === 'done' && <i>DONE</i>}{status === 'cross' && <i className="skip-label">SKIPPED</i>}</div>
                  <div className="set-actions"><button className={`set-check ${status === 'done' ? 'is-selected' : ''}`} type="button" onClick={() => setStatus(exercise.id, setIndex, 'done')} aria-label={`Mark set ${setIndex + 1} of ${exercise.name} complete`} aria-pressed={status === 'done'}>✓</button><button className={`set-skip ${status === 'cross' ? 'is-selected' : ''}`} type="button" onClick={() => setStatus(exercise.id, setIndex, 'cross')} aria-label={`Mark set ${setIndex + 1} of ${exercise.name} skipped`} aria-pressed={status === 'cross'}>×</button></div>
                </div>)}</div>
              </article>;
            })}</div> : <div className="empty-state"><img src={`${ASSET_BASE}vampyr-mark.svg`} alt="" /><h2>Nothing on the slate.</h2><p>Add an exercise to build out this training day.</p></div>}
            <div className="workout-actions"><button className="button button-secondary" type="button" onClick={openAddExercise}>＋ Add exercise</button><button className="button button-primary" type="button" onClick={archiveSession}>Archive session <Icon name="arrow" size={16} /></button></div>
            <p className="swipe-hint">Swipe left or right to move through your split.</p>
          </section>
        )}
      </main>

      {scrollTopVisible && <button className="scroll-top" type="button" onClick={scrollToTop} aria-label="Scroll to top">↑</button>}

      <footer className="bottom-nav safe-bottom">
        <button type="button" onClick={() => navigateDay(-1)}><span>←</span> PREV</button>
        <button className="today-button" type="button" onClick={() => selectDay(today)}><span><Icon name="home" size={19} /></span>TODAY</button>
        <button type="button" onClick={() => navigateDay(1)}>NEXT <span>→</span></button>
      </footer>

      {modal === 'stats' && <Modal title="Weekly overview" eyebrow="YOUR TRAINING" onClose={() => setModal(null)}>
        <div className="modal-stat-grid"><div><span>SETS DONE</span><strong>{weeklyStats.doneSets}</strong></div><div><span>SKIPPED</span><strong>{weeklyStats.skippedSets}</strong></div><div><span>COMPLETE</span><strong>{weeklyStats.percent}%</strong></div></div>
        <div className="modal-weight-row"><span>Weight change</span><strong>{(state.weight.current - state.weight.previous > 0 ? '+' : '')}{(state.weight.current - state.weight.previous).toFixed(1)} kg</strong></div>
        <button className="button button-primary full-button" type="button" onClick={() => { setModal(null); selectDay('Fri'); }}>Open full weekly report <Icon name="arrow" size={16} /></button>
      </Modal>}

      {modal === 'settings' && <Modal title="Settings & backup" eyebrow="YOUR DEVICE" onClose={() => setModal(null)}>
        <div className="settings-row"><div><strong>Rest timer sound</strong><small>A short tone when your timer ends</small></div><button className={`toggle-button ${state.soundOn ? 'toggle-on' : ''}`} type="button" onClick={() => updateData((draft) => { draft.soundOn = !draft.soundOn; })} aria-pressed={state.soundOn}>{state.soundOn ? 'ON' : 'OFF'}</button></div>
        <button className="button button-secondary full-button" type="button" onClick={exportBackup}><Icon name="download" size={17} /> Export backup</button>
        <label className="button button-quiet full-button import-label">Import backup<input type="file" accept="application/json,.json" onChange={importBackup} /></label>
        {installPrompt && <button className="button button-secondary full-button" type="button" onClick={installApp}>Install app</button>}
        <button className="button button-quiet full-button" type="button" onClick={() => { setModal(null); setIntro('gate'); }}>Replay welcome screen</button>
        <button className="button button-danger full-button" type="button" onClick={() => setModal('reset')}>Reset workout marks</button>
        <p className="settings-footnote">Your workouts and check-ins are stored in this browser on this device. Export a backup before clearing Safari website data.</p>
      </Modal>}

      {modal === 'add' && <Modal title="Add exercise" eyebrow={day.dayName.toUpperCase()} onClose={() => setModal(null)}>
        <form className="form-stack" onSubmit={addExercise}>
          <label className="field-label" htmlFor="exercise-name">Exercise name</label><input autoFocus id="exercise-name" className="text-input" maxLength={80} required value={newExercise.name} onChange={(event) => setNewExercise((current) => ({ ...current, name: event.target.value }))} placeholder="Cable crunch" />
          <div className="form-columns"><label><span className="field-label">Tier</span><select className="text-input" value={newExercise.tier} onChange={(event) => setNewExercise((current) => ({ ...current, tier: event.target.value }))}><option value="S+">S+ Heavy</option><option value="S">S Core</option><option value="A">A Accessory</option><option value="Cardio">Cardio</option></select></label><label><span className="field-label">Sets</span><input className="text-input" type="number" min="1" max="10" value={newExercise.sets} onChange={(event) => setNewExercise((current) => ({ ...current, sets: event.target.value }))} /></label></div>
          <label className="field-label" htmlFor="exercise-note">Form cue <span className="field-optional">OPTIONAL</span></label><input id="exercise-note" className="text-input" maxLength={160} value={newExercise.note} onChange={(event) => setNewExercise((current) => ({ ...current, note: event.target.value }))} placeholder="Pause at the top" />
          <button className="button button-primary full-button" type="submit">Add to {day.dayName}</button>
        </form>
      </Modal>}

      {modal === 'edit' && <Modal title="Edit exercise" eyebrow="FORM CUE" onClose={() => setModal(null)}>
        <form className="form-stack" onSubmit={saveExerciseNote}>
          <label className="field-label" htmlFor="edit-exercise-note">Exercise note</label><input autoFocus id="edit-exercise-note" className="text-input" maxLength={160} value={editNote} onChange={(event) => setEditNote(event.target.value)} placeholder="Slow and controlled" />
          <button className="button button-primary full-button" type="submit">Save note</button>
          <button className="button button-danger full-button" type="button" onClick={deleteExercise}>Delete exercise</button>
        </form>
      </Modal>}

      {modal === 'reset' && <Modal title="Start a fresh week?" eyebrow="RESET SET MARKS" onClose={() => setModal(null)}>
        <p className="modal-copy">This clears every Done and Skipped mark in your training split. Your exercises, archived sessions, and weight history stay saved.</p>
        <div className="confirm-actions"><button className="button button-quiet" type="button" onClick={() => setModal(null)}>Keep this week</button><button className="button button-danger" type="button" onClick={resetWeek}>Reset marks</button></div>
      </Modal>}

      {intro !== 'closed' && <LoginGate name={state.athleteName} onNameChange={(value) => updateData((draft) => { draft.athleteName = value; })} onEnter={enterApp} onPreview={() => setIntro((current) => current === 'preview' ? 'gate' : current === 'splash' ? 'gate' : 'preview')} stage={intro} />}

      <div className={`toast ${toast ? 'toast-visible' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
