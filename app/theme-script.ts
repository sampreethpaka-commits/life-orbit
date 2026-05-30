'use client';

// This script runs immediately on page load to prevent theme flashing
// It reads system preference and applies it before React hydrates

(function() {
  document.documentElement.classList.remove('dark');
  document.documentElement.classList.add('light');
})();
