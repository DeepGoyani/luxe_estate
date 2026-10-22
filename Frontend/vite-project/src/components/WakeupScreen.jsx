import { useEffect, useState, useRef } from 'react';
import './WakeupScreen.css';

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const STAGES = [
  'Waking up the server\u2026',
  'Connecting to the atelier\u2026',
  'Preparing your experience\u2026',
  'Almost ready\u2026',
];

/**
 * WakeupScreen
 * Pings /api/health with retries until the backend responds, then calls onReady().
 * Prevents users from seeing a blank/broken page during cold starts.
 */
const WakeupScreen = ({ onReady }) => {
  const [stage, setStage] = useState(0);
  const [dots, setDots] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const isMounted = useRef(true);

  // Animated ellipsis
  useEffect(() => {
    const id = setInterval(() => {
      if (isMounted.current) setDots((d) => (d + 1) % 4);
    }, 500);
    return () => clearInterval(id);
  }, []);

  // Elapsed timer (shows reassuring "X sec" counter)
  useEffect(() => {
    const id = setInterval(() => {
      if (isMounted.current) setElapsed((e) => e + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Cycle through stage messages
  useEffect(() => {
    const id = setInterval(() => {
      if (isMounted.current) setStage((s) => Math.min(s + 1, STAGES.length - 1));
    }, 18000);
    return () => clearInterval(id);
  }, []);

  // Ping backend until it's ready
  useEffect(() => {
    isMounted.current = true;
    let retryTimeout;

    const ping = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);
        const res = await fetch(`${API_URL}/health`, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (res.ok && isMounted.current) {
          onReady();
          return;
        }
      } catch (_) {
        // server not ready yet - retry
      }

      if (isMounted.current) {
        setAttempt((a) => a + 1);
        retryTimeout = setTimeout(ping, 4000);
      }
    };

    ping();

    return () => {
      isMounted.current = false;
      clearTimeout(retryTimeout);
    };
  }, [onReady]);

  const dotStr = '.'.repeat(dots);

  return (
    <div className="wakeup-screen" role="status" aria-live="polite" aria-label="Loading Luxe Estate">
      <div className="wakeup-orb wakeup-orb--1" />
      <div className="wakeup-orb wakeup-orb--2" />
      <div className="wakeup-orb wakeup-orb--3" />

      <div className="wakeup-content">
        <div className="wakeup-brand">
          <span className="wakeup-brand-crest">&#10022;</span>
          <h1 className="wakeup-brand-name">LUXE ESTATE</h1>
          <p className="wakeup-brand-tagline">The Art of Refined Living</p>
        </div>

        <div className="wakeup-spinner-wrap">
          <div className="wakeup-ring wakeup-ring--outer" />
          <div className="wakeup-ring wakeup-ring--inner" />
          <div className="wakeup-ring-center" />
        </div>

        <p className="wakeup-status">
          {STAGES[stage]}<span className="wakeup-dots" aria-hidden="true">{dotStr}</span>
        </p>

        <p className="wakeup-sub">
          {elapsed < 5
            ? 'Connecting to server'
            : elapsed < 30
            ? `Warming up ${elapsed}s`
            : `Still working ${elapsed}s elapsed`}
          {attempt > 3 && (
            <span className="wakeup-retry"> &middot; Retry {attempt}</span>
          )}
        </p>

        <div className="wakeup-progress-track">
          <div
            className="wakeup-progress-fill"
            style={{ width: `${Math.min(95, (elapsed / 180) * 100)}%` }}
          />
        </div>

        <p className="wakeup-notice">
          Our server is waking up &mdash; this takes up to 60 seconds on first load.
        </p>
      </div>
    </div>
  );
};

export default WakeupScreen;
