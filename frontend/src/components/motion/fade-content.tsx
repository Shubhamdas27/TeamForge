'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils';

export interface FadeContentProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'
  > {
  children?: ReactNode;
  blur?: boolean | number;
  duration?: number;
  delay?: number;
  threshold?: number;
  initialOpacity?: number;
  trigger?: 'scroll' | 'mount';
  once?: boolean;
  className?: string;
}

export function FadeContent({
  children,
  blur = false,
  duration = 0.45,
  delay = 0,
  threshold = 0.12,
  initialOpacity = 0,
  trigger = 'scroll',
  once = true,
  className,
}: FadeContentProps) {
  const reducedMotion = useReducedMotion();
  const blurPx = blur === true ? 6 : typeof blur === 'number' ? blur : 0;

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const initial = {
    opacity: initialOpacity,
    filter: blurPx > 0 ? `blur(${blurPx}px)` : 'blur(0px)',
  };

  const target = {
    opacity: 1,
    filter: 'blur(0px)',
  };

  if (trigger === 'mount') {
    return (
      <motion.div
        initial={initial}
        animate={target}
        transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
        className={cn(className)}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={initial}
      whileInView={target}
      viewport={{ once, amount: threshold }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn(className)}
    >
      {children}
    </motion.div>
  );
}
