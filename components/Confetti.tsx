'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  rotate: number;
  delay: number;
  duration: number;
  borderRadius: string;
}

export function Confetti({ active }: { active: boolean }) {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (active) {
      const colors = ['#7C9DFF', '#FF6B6B', '#FFB24D', '#FF6B9D', '#4ECDC4', '#C7A2FF'];
      const generated = Array.from({ length: 90 }).map((_, i) => {
        // Random angle
        const angle = Math.random() * Math.PI * 2;
        // Explode outward radially
        const distance = 80 + Math.random() * 260;
        const x = Math.cos(angle) * distance;
        // Skew explosion direction upward (simulating upward cannon blast)
        const y = Math.sin(angle) * distance - 80;
        
        return {
          id: i,
          x,
          y,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: 6 + Math.random() * 8,
          rotate: Math.random() * 360,
          delay: Math.random() * 0.15,
          duration: 1.6 + Math.random() * 1.4,
          borderRadius: i % 3 === 0 ? '50%' : i % 3 === 1 ? '0%' : '3px',
        };
      });
      setPieces(generated);
    } else {
      setPieces([]);
    }
  }, [active]);

  return (
    <AnimatePresence>
      {active && pieces.length > 0 && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden flex items-center justify-center">
          {pieces.map((p) => (
            <motion.div
              key={p.id}
              initial={{ 
                opacity: 1, 
                scale: 0, 
                x: 0, 
                y: 0, 
                rotate: 0 
              }}
              animate={{
                opacity: [1, 1, 0.8, 0],
                scale: [0, 1.2, 1, 0.4],
                x: p.x,
                y: p.y + 350, // Gravitational pull down
                rotate: p.rotate + 720,
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: p.duration,
                delay: p.delay,
                ease: [0.1, 0.8, 0.3, 1], // Quick burst, slow drop
              }}
              style={{
                position: 'absolute',
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                borderRadius: p.borderRadius,
                boxShadow: `0 0 10px ${p.color}33`,
              }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}
