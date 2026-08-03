import { useCallback, useEffect, useRef, useState } from 'react';
import { Vibration } from 'react-native';

interface RestTimerOptions {
  /** Buzz the phone on completion. Read at fire time, not at start time. */
  vibrateOnComplete?: boolean;
}

export interface RestTimer {
  /** Whole seconds remaining. 0 whenever the timer isn't running. */
  timeLeft: number;
  isActive: boolean;
  /** Starts (or restarts) the countdown. */
  start: (seconds: number) => void;
  /** Cancels the countdown without vibrating. */
  stop: () => void;
}

/**
 * Countdown clock for rest between sets.
 *
 * Counts down against a wall-clock deadline rather than decrementing a counter,
 * matching the elapsed-time timer in `app/workout/active.tsx`. That keeps it
 * honest when the interval is throttled or the app is backgrounded mid-set: the
 * next tick recomputes from `Date.now()` instead of having quietly lost seconds.
 *
 * The vibration deliberately fires from the interval callback and never from
 * inside a setState updater - React invokes updaters twice under StrictMode,
 * which would buzz the phone twice.
 */
export function useRestTimer({ vibrateOnComplete = true }: RestTimerOptions = {}): RestTimer {
  const [deadline, setDeadline] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);

  // Held in a ref because the countdown effect only re-runs when the deadline
  // changes - reading the prop directly would pin whatever value it had when
  // the rest started, so toggling the preference mid-countdown would be ignored.
  const vibrateRef = useRef(vibrateOnComplete);
  vibrateRef.current = vibrateOnComplete;

  const start = useCallback((seconds: number) => {
    setTimeLeft(seconds);
    setDeadline(Date.now() + seconds * 1000);
  }, []);

  const stop = useCallback(() => {
    setDeadline(null);
    setTimeLeft(0);
  }, []);

  useEffect(() => {
    if (deadline === null) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setTimeLeft(remaining);

      if (remaining === 0) {
        if (vibrateRef.current) Vibration.vibrate();
        // Clearing the deadline re-runs this effect, whose cleanup stops the
        // interval - so the buzz happens exactly once.
        setDeadline(null);
      }
    };

    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [deadline]);

  return { timeLeft, isActive: deadline !== null, start, stop };
}
