import { useEffect, useState } from 'react';
import { Skeleton } from 'primereact/skeleton';

// Count-up animation for dashboard numbers
function useCountUp(target, duration = 800) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let raf;
    const start = performance.now();
    const from = 0;
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

export default function StatCard({ label, value = 0, icon, color = 'indigo', prefix = '', loading, delay = 0 }) {
  const animated = useCountUp(Number(value) || 0);
  return (
    <div className={`stat-card stat-${color} fade-up`} style={{ animationDelay: `${delay}ms` }}>
      <div className="stat-icon"><i className={icon} /></div>
      <div>
        <div className="stat-label">{label}</div>
        {loading ? (
          <Skeleton width="5rem" height="1.8rem" className="mt-1" />
        ) : (
          <div className="stat-value">{prefix}{animated.toLocaleString('en-IN')}</div>
        )}
      </div>
    </div>
  );
}
