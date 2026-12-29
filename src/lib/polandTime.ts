/**
 * Helper utilities for Poland timezone (Europe/Warsaw) calculations
 */

export function getPolandTime(): Date {
  const now = new Date();
  const warsawDateString = now.toLocaleString('en-US', { timeZone: 'Europe/Warsaw' });
  return new Date(warsawDateString);
}

export function formatPolandTime(date: Date = new Date()): string {
  return date.toLocaleTimeString('pl-PL', {
    timeZone: 'Europe/Warsaw',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatPolandDate(date: Date = new Date()): string {
  return date.toLocaleDateString('pl-PL', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export interface TargetTimeResult {
  targetTimestamp: number;
  displayTime: string;
}

export function parseTargetPolandTime(timeStr: string): TargetTimeResult | null {
  const clean = timeStr.trim();
  const match = clean.match(/^([0-1]?[0-9]|2[0-3]):([0-5][0-9])(:([0-5][0-9]))?$/);
  if (!match) return null;

  const targetHours = parseInt(match[1], 10);
  const targetMinutes = parseInt(match[2], 10);
  const targetSeconds = match[4] ? parseInt(match[4], 10) : 0;

  // Current time in Poland
  const polandNow = getPolandTime();
  const targetDate = new Date(polandNow);
  targetDate.setHours(targetHours, targetMinutes, targetSeconds, 0);

  // If the target time for today has already passed, schedule for tomorrow
  if (targetDate.getTime() <= polandNow.getTime()) {
    targetDate.setDate(targetDate.getDate() + 1);
  }

  // Calculate the difference from polandNow and apply to real Date.now()
  const diffMs = targetDate.getTime() - polandNow.getTime();
  const realTargetTimestamp = Date.now() + diffMs;

  const displayTime = `${String(targetHours).padStart(2, '0')}:${String(targetMinutes).padStart(2, '0')}`;

  return {
    targetTimestamp: realTargetTimestamp,
    displayTime,
  };
}

export function calculateRemainingTime(targetTimestamp: number): {
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
  formatted: string;
  isFinished: boolean;
} {
  const diff = targetTimestamp - Date.now();
  if (diff <= 0) {
    return {
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSeconds: 0,
      formatted: '00:00:00',
      isFinished: true,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return {
    hours,
    minutes,
    seconds,
    totalSeconds,
    formatted,
    isFinished: false,
  };
}
