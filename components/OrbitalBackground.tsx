'use client';

import React, { useEffect, useRef } from 'react';

export function OrbitalBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let time = 0;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const animate = () => {
      time += 0.25;

      // Clear canvas with premium light background
      ctx.fillStyle = '#F7F7F5';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;

      // Draw subtle orbital rings - soft appearance
      const orbitCount = 3;
      for (let i = 1; i <= orbitCount; i++) {
        const radius = 100 + i * 100;
        const opacity = 0.08 * (1 - (i / orbitCount) * 0.5);

        ctx.strokeStyle = `rgba(124, 140, 255, ${opacity})`;
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw subtle orbiting particles in soft colors
      const particleCount = 20;
      const colors = [
        'rgba(124, 140, 255, 0.45)', // soft blue / #7C8CFF
        'rgba(200, 182, 255, 0.4)', // soft lavender / #C8B6FF
        'rgba(167, 216, 255, 0.45)', // soft cyan / #A7D8FF
      ];

      for (let i = 0; i < particleCount; i++) {
        const colorIndex = i % colors.length;
        const radius = 100 + ((i % 3) + 1) * 100;
        const angle = (time * 0.2 + (i / particleCount) * Math.PI * 2) * (Math.PI / 180);
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;

        // Soft particle
        ctx.fillStyle = colors[colorIndex];
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw soft atmospheric glow - very subtle
      const coreGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 150);
      coreGradient.addColorStop(0, 'rgba(124, 140, 255, 0.05)');
      coreGradient.addColorStop(1, 'rgba(124, 140, 255, 0)');
      ctx.fillStyle = coreGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 150, 0, Math.PI * 2);
      ctx.fill();

      animationId = requestAnimationFrame(animate);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ pointerEvents: 'none' }}
    />
  );
}
