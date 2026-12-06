'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils';

export interface AnimatedContentProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'
  > {
  children?: ReactNode;
  distance?: number;
  direction?: 'vertical' | 'horizontal';
  reverse?: boolean;
  duration?: number;
  initialOpacity?: number;
  animateOpacity?: boolean;
  scale?: number;
  threshold?: number;
  delay?: number;
  trigger?: 'scroll' | 'mount';
  once?: boolean;
  className?: string;
}

export function AnimatedContent({
  children,
  distance = 24,
  direction = 'vertical',
  reverse = false,
  duration = 0.45,
  initialOpacity = 0,
  animateOpacity = true,
  scale = 1,
  threshold = 0.12,
  delay = 0,
  trigger = 'scroll',
  once = true,
  className,
}: AnimatedContentProps) {
  const reducedMotion = useReducedMotion();
  const offset = reverse ? -distance : distance;
  const xOffset = direction === 'horizontal' ? offset : 0;
  const yOffset = direction === 'vertical' ? offset : 0;

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const initial = {
    x: xOffset,
    y: yOffset,
    scale,
    opacity: animateOpacity ? initialOpacity : 1,
  };

  const target = {
    x: 0,
    y: 0,
    scale: 1,
    opacity: 1,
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
