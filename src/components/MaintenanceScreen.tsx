import React, { useState, useEffect } from 'react';
import { ShieldAlert, Clock } from 'lucide-react';
import { calculateRemainingTime, formatPolandTime } from '../lib/polandTime';

interface MaintenanceScreenProps {
  scheduledTime?: string;
  targetTimestamp?: number;
}

export const MaintenanceScreen: React.FC<MaintenanceScreenProps> = ({
  scheduledTime,
  targetTimestamp,
}) => {
  const [countdown, setCountdown] = useState(() =>
    targetTimestamp ? calculateRemainingTime(targetTimestamp) : null
  );
  const [currentPlTime, setCurrentPlTime] = useState(() => formatPolandTime());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentPlTime(formatPolandTime());
      if (targetTimestamp) {
        setCountdown(calculateRemainingTime(targetTimestamp));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [targetTimestamp]);

  return (
    <div
      id="maintenance-page-root"
      className="min-h-screen bg-[#030303] text-white flex flex-col items-center justify-center p-4 select-none relative overflow-hidden"
    >
      {/* Background radial ambient lights */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-white/[0.03] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-white/[0.02] rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <main
        id="maintenance-card"
        className="w-full max-w-xl liquid-glass rounded-3xl p-8 sm:p-12 border border-white/20 shadow-2xl text-center space-y-7 relative z-10 animate-in fade-in zoom-in-95 duration-300"
      >
        {/* Status Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-glass-subtle border border-white/20 text-xs text-white/70 font-mono tracking-wider">
          <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
          <span>TRYB KONSERWACJI &bull; PRACE SERWISOWE</span>
        </div>

        {/* System Icon */}
        <div
          id="maintenance-icon"
          className="w-16 h-16 rounded-3xl liquid-glass border border-white/25 flex items-center justify-center mx-auto"
        >
          <ShieldAlert className="w-8 h-8 text-white" />
        </div>

        {/* Heading */}
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
            Strona niedostępna na czas naprawy
          </h1>
          <p className="text-sm sm:text-base text-white/60 max-w-md mx-auto leading-relaxed">
            Przepraszamy za utrudnienia. Trwają zaplanowane prace konserwacyjne, optymalizacja indeksów
            oraz aktualizacja zasobów serwera.
          </p>
        </div>

        {/* Scheduled Poland Time Countdown Block */}
        {targetTimestamp && countdown && (
          <div
            id="maintenance-countdown-container"
            className="p-6 rounded-2xl liquid-glass-subtle border border-white/15 space-y-3 animate-in fade-in"
          >
            <div className="flex items-center justify-center gap-1.5 text-xs text-white/60 font-mono">
              <Clock className="w-3.5 h-3.5" />
              <span>
                Planowane wznowienie: <strong className="text-white font-bold">{scheduledTime}</strong> (czas polski)
              </span>
            </div>

            {countdown.isFinished ? (
              <div className="text-sm font-semibold text-emerald-300 font-mono py-1">
                Prace serwisowe dobiegają końca. Trwa weryfikacja integralności...
              </div>
            ) : (
              <div className="space-y-1">
                <div className="text-xs text-white/40 tracking-wider font-mono uppercase">
                  Pozostało do otwarcia
                </div>
                <div className="flex items-center justify-center gap-3 font-mono">
                  <div className="liquid-glass px-3.5 py-2 rounded-xl border border-white/20 text-center min-w-[60px]">
                    <div className="text-2xl sm:text-3xl font-bold text-white tracking-wider">
                      {String(countdown.hours).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] text-white/40 uppercase">godz</div>
                  </div>
                  <span className="text-xl font-bold text-white/40">:</span>
                  <div className="liquid-glass px-3.5 py-2 rounded-xl border border-white/20 text-center min-w-[60px]">
                    <div className="text-2xl sm:text-3xl font-bold text-white tracking-wider">
                      {String(countdown.minutes).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] text-white/40 uppercase">min</div>
                  </div>
                  <span className="text-xl font-bold text-white/40">:</span>
                  <div className="liquid-glass px-3.5 py-2 rounded-xl border border-white/20 text-center min-w-[60px]">
                    <div className="text-2xl sm:text-3xl font-bold text-white tracking-wider">
                      {String(countdown.seconds).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] text-white/40 uppercase">sek</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Current Poland Time & System Details */}
        <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-white/40 font-mono gap-2">
          <span>Czas w Polsce: {currentPlTime}</span>
          <span>MindBase Core &bull; Serwer w trakcie aktualizacji</span>
        </div>
      </main>

      <footer className="mt-8 text-[11px] text-white/20 font-mono tracking-widest text-center">
        MINDBASE &bull; STATUS SYSTEMU
      </footer>
    </div>
  );
};
