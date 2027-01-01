import { Coffee } from 'lucide-react';
import { useEffect, useState } from 'react';

export function Photo({
  src,
  name = '',
  size = 44,
  className = '',
}: {
  src?: string;
  name?: string;
  size?: number | string;
  className?: string;
}) {
  const [error, set] = useState(false);
  useEffect(() => set(false), [src]);
  return (
    <div style={{ width: size, height: size }} className={'photo ' + className}>
      {src && !error ? <img src={src} alt={name} onError={() => set(true)} /> : <Coffee size={24} />}
    </div>
  );
}
