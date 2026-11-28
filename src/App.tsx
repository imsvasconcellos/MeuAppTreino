import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DayKey,
  PeriodKey,
  TabKey,
  ScheduleData,
  DailyChecklist,
  ExerciseLogEntry,
  WeeklyReviewEntry,
  DayOverrideMap,
  DayPlan,
  ActiveRestTimer
} from './types';
import {
  DAY_LABELS,
  getCurrentDayKey,
  getTodayISO
} from './utils/domain';
import {
  loadSchedule,
  saveSchedule,
  resetScheduleToDefault,
  loadPeriod,
  savePeriod,
  loadRainyMode,
  saveRainyMode,
  loadChecklists,
  saveChecklistForDate,
  loadExerciseLogs,
  saveExerciseLog,
  loadDayOverrides,
  saveDayOverrides,
  loadWeeklyReviews,
  saveWeeklyReview
} from './utils/storage';
import { playTimerFinishBeep, triggerVibration } from './utils/sound';
import { TopContextBar } from './components/TopContextBar';
import { BottomNav } from './components/BottomNav';
import { TodayView } from './components/TodayView';
import { WeekView } from './components/WeekView';
import { ReviewView } from './components/ReviewView';
import { ScheduleManagerView } from './components/ScheduleManagerView';
import { WorkoutModal } from './components/WorkoutModal';
import { SprintTimerModal } from './components/SprintTimerModal';
import { RestTimerBar } from './components/RestTimerBar';

const DEFAULT_CHECKLIST: DailyChecklist = {
  bike: false,
  gym: false,
  ballet: false,
  nutrition: false,
  rainyRoutine: false
};

export const App: React.FC = () => {
  const todayISO = useMemo(() => getTodayISO(), []);
  const todayDayKey = useMemo(() => getCurrentDayKey(), []);

  const [schedule, setSchedule] = useState<ScheduleData>(() => loadSchedule());
  const [period, setPeriod] = useState<PeriodKey>(() => loadPeriod());
  const [selectedDay, setSelectedDay] = useState<DayKey>(todayDayKey);
  const [activeTab, setActiveTab] = useState<TabKey>('hoje');
  const [isRainyDay, setIsRainyDay] = useState<boolean>(() => loadRainyMode(todayISO));

  const [checklists, setChecklists] = useState<Record<string, DailyChecklist>>(() =>
    loadChecklists()
  );
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLogEntry[]>(() =>
    loadExerciseLogs()
  );
  const [dayOverrides, setDayOverrides] = useState<DayOverrideMap>(() =>
    loadDayOverrides(loadPeriod())
  );
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReviewEntry[]>(() =>
    loadWeeklyReviews()
  );

  // Active modals & timers
  const [activeWorkoutBlockId, setActiveWorkoutBlockId] = useState<string | null>(null);
  const [isSprintTimerOpen, setIsSprintTimerOpen] = useState<boolean>(false);
  const [restTimer, setRestTimer] = useState<ActiveRestTimer | null>(null);

  // Countdown tick for persistent neural rest timer
  useEffect(() => {
    if (!restTimer || !restTimer.isRunning) return;
    const interval = window.setInterval(() => {
      setRestTimer((prev) => {
        if (!prev || !prev.isRunning) return prev;
        if (prev.remainingSeconds <= 1) {
          if (prev.soundEnabled) {
            playTimerFinishBeep();
          }
          triggerVibration([250, 120, 250]);
          return {
            ...prev,
            remainingSeconds: 0,
            isRunning: false
          };
        }
        return {
          ...prev,
          remainingSeconds: prev.remainingSeconds - 1
        };
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [restTimer?.isRunning]);

  // Handlers
  const handleChangePeriod = useCallback((newPeriod: PeriodKey) => {
    setPeriod(newPeriod);
    savePeriod(newPeriod);
    setDayOverrides(loadDayOverrides(newPeriod));
  }, []);

  const handleToggleRainyDay = useCallback(() => {
    setIsRainyDay((prev) => {
      const next = !prev;
      saveRainyMode(todayISO, next);
      return next;
    });
  }, [todayISO]);

  // Compute active day plan considering overrides
  const currentDayPlan: DayPlan = useMemo(() => {
    const basePlan = schedule.schedules[period]?.days?.[selectedDay] || {
      bike: 'Descanso',
      gymBlockId: null,
      gymTime: null,
      ballet: null,
      extra: ''
    };
    const override = dayOverrides[selectedDay];
    return override ? { ...basePlan, ...override } : basePlan;
  }, [schedule, period, selectedDay, dayOverrides]);

  // Checklist per day (keyed by dateISO when viewing today, or dateISO_selectedDay when viewing another day)
  const activeChecklistKey = selectedDay === todayDayKey ? todayISO : `${todayISO}_${selectedDay}`;
  const currentChecklist: DailyChecklist = checklists[activeChecklistKey] || DEFAULT_CHECKLIST;

  const handleToggleChecklist = useCallback(
    (key: keyof DailyChecklist) => {
      const updated: DailyChecklist = {
        ...currentChecklist,
        [key]: !currentChecklist[key]
      };
      saveChecklistForDate(activeChecklistKey, updated);
      setChecklists((prev) => ({
        ...prev,
        [activeChecklistKey]: updated
      }));
    },
    [activeChecklistKey, currentChecklist]
  );

  const handleMarkGymComplete = useCallback(() => {
    const updated: DailyChecklist = {
      ...currentChecklist,
      gym: true
    };
    saveChecklistForDate(activeChecklistKey, updated);
    setChecklists((prev) => ({
      ...prev,
      [activeChecklistKey]: updated
    }));
  }, [activeChecklistKey, currentChecklist]);

  const handleSaveExerciseLog = useCallback((entry: ExerciseLogEntry) => {
    const nextLogs = saveExerciseLog(entry);
    setExerciseLogs(nextLogs);
  }, []);

  const handleStartRestTimer = useCallback((seconds: number, label: string) => {
    setRestTimer((prev) => ({
      isRunning: true,
      remainingSeconds: seconds,
      totalSeconds: seconds,
      label,
      soundEnabled: prev ? prev.soundEnabled : true
    }));
  }, []);

  const handleUpdateDayOverride = useCallback(
    (day: DayKey, override: Partial<DayPlan> | null) => {
      setDayOverrides((prev) => {
        const next: DayOverrideMap = { ...prev };
        if (override === null) {
          delete next[day];
        } else {
          next[day] = { ...(next[day] || {}), ...override };
        }
        saveDayOverrides(period, next);
        return next;
      });
    },
    [period]
  );

  const handleResetWeekOverrides = useCallback(() => {
    saveDayOverrides(period, {});
    setDayOverrides({});
  }, [period]);

  const handleSaveReview = useCallback(
    (
      reviewInput: Omit<WeeklyReviewEntry, 'id' | 'dateISO'> & {
        id?: string;
        dateISO?: string;
      }
    ) => {
      const entry: WeeklyReviewEntry = {
        id: reviewInput.id || `review_${Date.now()}`,
        dateISO: reviewInput.dateISO || todayISO,
        legFatigue: reviewInput.legFatigue,
        bikeSpeedScore: reviewInput.bikeSpeedScore,
        bikeSpeedNotes: reviewInput.bikeSpeedNotes,
        balletStabilityScore: reviewInput.balletStabilityScore,
        balletStabilityNotes: reviewInput.balletStabilityNotes
      };
      const next = saveWeeklyReview(entry);
      setWeeklyReviews(next);
    },
    [todayISO]
  );

  const handleUpdateSchedule = useCallback((newSchedule: ScheduleData) => {
    saveSchedule(newSchedule);
    setSchedule(newSchedule);
  }, []);

  const handleResetDefaultSchedule = useCallback(() => {
    const def = resetScheduleToDefault();
    setSchedule(def);
  }, []);

  const activeWorkoutBlock = activeWorkoutBlockId
    ? schedule.workoutBlocks[activeWorkoutBlockId] || null
    : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-28">
      <TopContextBar
        cycleName={schedule.cycleName}
        period={period}
        onChangePeriod={handleChangePeriod}
        isRainyDay={isRainyDay}
        onToggleRainyDay={handleToggleRainyDay}
        todayLabel={DAY_LABELS[todayDayKey].full}
      />

      <main className="mx-auto max-w-md px-4 pt-4">
        {activeTab === 'hoje' && (
          <TodayView
            schedule={schedule}
            period={period}
            selectedDay={selectedDay}
            todayDay={todayDayKey}
            onSelectDay={setSelectedDay}
            dayPlan={currentDayPlan}
            isRainyDay={isRainyDay}
            checklist={currentChecklist}
            onToggleChecklist={handleToggleChecklist}
            onOpenWorkoutBlock={(blockId) => setActiveWorkoutBlockId(blockId)}
            onOpenSprintTimer={() => setIsSprintTimerOpen(true)}
          />
        )}

        {activeTab === 'semana' && (
          <WeekView
            schedule={schedule}
            period={period}
            todayDay={todayDayKey}
            selectedDay={selectedDay}
            dayOverrides={dayOverrides}
            onSelectDayAndNavigate={(day) => {
              setSelectedDay(day);
              setActiveTab('hoje');
            }}
            onOpenWorkoutBlock={(blockId) => setActiveWorkoutBlockId(blockId)}
            onUpdateDayOverride={handleUpdateDayOverride}
            onResetWeekOverrides={handleResetWeekOverrides}
          />
        )}

        {activeTab === 'reavaliacao' && (
          <ReviewView
            schedule={schedule}
            period={period}
            logs={exerciseLogs}
            checklistsByDate={checklists}
            reviews={weeklyReviews}
            onSaveReview={handleSaveReview}
          />
        )}

        {activeTab === 'cronograma' && (
          <ScheduleManagerView
            schedule={schedule}
            onUpdateSchedule={handleUpdateSchedule}
            onResetDefaultSchedule={handleResetDefaultSchedule}
          />
        )}
      </main>

      {/* Active Workout Modal */}
      {activeWorkoutBlock && (
        <WorkoutModal
          block={activeWorkoutBlock}
          isOpen={Boolean(activeWorkoutBlock)}
          dateISO={todayISO}
          exerciseLogs={exerciseLogs}
          onClose={() => setActiveWorkoutBlockId(null)}
          onStartRestTimer={handleStartRestTimer}
          onSaveExerciseLog={handleSaveExerciseLog}
          onMarkGymComplete={handleMarkGymComplete}
          onOpenSprintTimer={() => setIsSprintTimerOpen(true)}
        />
      )}

      {/* Sprint Interval Timer Modal */}
      <SprintTimerModal
        isOpen={isSprintTimerOpen}
        onClose={() => setIsSprintTimerOpen(false)}
        onCompleteSprintSession={handleMarkGymComplete}
      />

      {/* Persistent Neural Rest Timer Bar */}
      <RestTimerBar
        timer={restTimer}
        onTogglePause={() =>
          setRestTimer((prev) =>
            prev
              ? {
                  ...prev,
                  isRunning:
                    prev.remainingSeconds === 0 ? true : !prev.isRunning,
                  remainingSeconds:
                    prev.remainingSeconds === 0
                      ? prev.totalSeconds
                      : prev.remainingSeconds
                }
              : null
          )
        }
        onReset={() =>
          setRestTimer((prev) =>
            prev
              ? {
                  ...prev,
                  remainingSeconds: prev.totalSeconds,
                  isRunning: true
                }
              : null
          )
        }
        onAddSeconds={(delta) =>
          setRestTimer((prev) => {
            if (!prev) return null;
            const nextRemaining = Math.max(0, prev.remainingSeconds + delta);
            const nextTotal = Math.max(prev.totalSeconds, nextRemaining);
            return {
              ...prev,
              remainingSeconds: nextRemaining,
              totalSeconds: nextTotal
            };
          })
        }
        onClose={() => setRestTimer(null)}
        onToggleSound={() =>
          setRestTimer((prev) =>
            prev ? { ...prev, soundEnabled: !prev.soundEnabled } : null
          )
        }
      />

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hasSundayReminder={todayDayKey === 'domingo'}
      />
    </div>
  );
};

export default App;
