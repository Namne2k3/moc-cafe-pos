import { useEffect, useState } from 'react';

export function useDebounce<T>(value: T, ms = 220) {
  const [v, set] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => set(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
