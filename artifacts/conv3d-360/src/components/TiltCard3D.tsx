import { useRef, type ReactNode, type PointerEvent } from 'react';
import { cn } from '../utils/cn';

interface TiltCard3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  lift?: number;
  as?: 'div' | 'article';
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function TiltCard3D({
  children,
  className,
  maxTilt = 7,
  lift = 8,
  as = 'div',
  onMouseEnter,
  onMouseLeave,
}: TiltCard3DProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * maxTilt * 2;
    const ry = (px - 0.5) * maxTilt * 2;
    el.classList.add('is-tilting');
    el.style.setProperty('--spot-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--spot-y', `${(py * 100).toFixed(1)}%`);
    el.style.transform = `perspective(1050px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(${lift}px)`;
  };

  const handleLeave = () => {
    const el = ref.current;
    if (el) {
      el.classList.remove('is-tilting');
      el.style.transform = 'perspective(1050px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
    }
    onMouseLeave?.();
  };

  const Comp = as;
  return (
    <Comp
      ref={ref as never}
      onPointerMove={handleMove}
      onPointerEnter={onMouseEnter}
      onPointerLeave={handleLeave}
      className={cn('tilt-card', className)}
    >
      <span className="tilt-sheen" aria-hidden="true" />
      {children}
    </Comp>
  );
}
