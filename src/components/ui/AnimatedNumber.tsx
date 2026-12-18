import { useCountUp } from '../../hooks/useCountUp';
import { formatCompactNumber } from '../../utils/formatters';

interface AnimatedNumberProps {
  value: number;
  /** Use compact formatting (e.g. 42.8K, 1.2M). */
  compact?: boolean;
  className?: string;
}

export function AnimatedNumber({ value, compact = true, className }: AnimatedNumberProps) {
  const animated = useCountUp(value);
  const rounded = Math.round(animated);
  return <span className={className}>{compact ? formatCompactNumber(rounded) : rounded.toLocaleString()}</span>;
}
