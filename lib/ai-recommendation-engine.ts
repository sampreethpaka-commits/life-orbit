import { AIInsight, WellnessMetrics, OrbitBody } from '@/types';

export class AIRecommendationEngine {
  /**
   * Generates actionable wellness recommendations dynamically based on real-time metrics
   */
  static generateRecommendations(metrics: WellnessMetrics, bodies: OrbitBody[]): AIInsight[] {
    const insights: AIInsight[] = [];
    const now = new Date();

    // 1. Burnout Risk Check
    if (metrics.burnoutRisk > 65) {
      insights.push({
        id: `burnout-${now.getTime()}`,
        userId: '',
        type: 'warning',
        category: 'mental',
        title: 'Critical Burnout Alert',
        content: `Your stress levels average ${metrics.stressAverage.toFixed(1)}/10 while sleep is low (${metrics.sleepAverage.toFixed(1)} hrs). Your system is running on empty.`,
        actionItem: 'Set work to offline and prioritize rest today.',
        severity: 'high',
        timestamp: now,
      });
    }

    // 2. Sleep Deficit Check
    if (metrics.sleepAverage < 6.8) {
      insights.push({
        id: `sleep-deficit-${now.getTime()}`,
        userId: '',
        type: 'recommendation',
        category: 'sleep',
        title: 'Sleep Deficit Warning',
        content: `Your weekly sleep average is down to ${metrics.sleepAverage.toFixed(1)} hours. Chronic sleep loss disrupts stress recovery.`,
        actionItem: 'Aim for a wind-down routine 30m before bed.',
        severity: 'high',
        timestamp: now,
      });
    }

    // 3. Stress Check
    if (metrics.stressAverage > 6.0) {
      insights.push({
        id: `stress-spike-${now.getTime()}`,
        userId: '',
        type: 'warning',
        category: 'mental',
        title: 'High Stress Wave',
        content: `Stress values have average of ${metrics.stressAverage.toFixed(1)}/10. High stress triggers orbit wobbles and destabilization.`,
        actionItem: 'Try 5 minutes of box breathing now.',
        severity: 'medium',
        timestamp: now,
      });
    }

    // 4. Exercise & Movement check
    if (metrics.exerciseTotal < 90) {
      insights.push({
        id: `movement-deficit-${now.getTime()}`,
        userId: '',
        type: 'recommendation',
        category: 'exercise',
        title: 'Low Physical Motion',
        content: `You logged only ${metrics.exerciseTotal} minutes of movement this week. Active exercise releases cortisol and lowers stress.`,
        actionItem: 'Schedule a 15-minute active stretching break.',
        severity: 'medium',
        timestamp: now,
      });
    }

    // 5. Category Balance checks (Find lowest non-zero category)
    const activeCategories = bodies.filter(b => b.currentValue > 0);
    if (activeCategories.length > 0) {
      const sortedByValue = [...activeCategories].sort((a, b) => a.currentValue - b.currentValue);
      const lowest = sortedByValue[0];
      
      if (lowest.currentValue < 45) {
        let categoryName = lowest.label;
        let suggestion = '';
        let catCode = lowest.category;

        switch (lowest.category) {
          case 'work':
            suggestion = 'Consider structuring a short 30-minute workspace review to regain focus.';
            break;
          case 'sleep':
            suggestion = 'Try to protect your bedroom environment from blue-light screens.';
            break;
          case 'exercise':
            suggestion = 'A simple brisk walk outside will boost physical vitality.';
            break;
          case 'family':
            suggestion = 'Consider scheduling a short check-in message or phone call to family.';
            break;
          case 'friends':
            suggestion = 'A brief coffee sync or message to a friend helps rebalance social energy.';
            break;
          case 'mental':
            suggestion = 'Dedicate 10 minutes to silent journaling to offload emotional clutter.';
            break;
          default:
            suggestion = 'Spend a short period focusing on this area to restore orbital equilibrium.';
        }

        insights.push({
          id: `imbalance-${lowest.category}-${now.getTime()}`,
          userId: '',
          type: 'pattern',
          category: catCode as any,
          title: `Imbalance: Low ${categoryName}`,
          content: `Your ${categoryName} track has dropped to ${lowest.currentValue.toFixed(0)}%. Orbit rings contract when neglected.`,
          actionItem: suggestion,
          severity: 'medium',
          timestamp: now,
        });
      }
    }

    // 6. Celebration trigger if all elements are thriving
    const overallAvg = bodies.length > 0 ? (bodies.reduce((sum, b) => sum + b.currentValue, 0) / bodies.length) : 0;
    if (overallAvg > 72 && metrics.stressAverage < 4.5) {
      insights.push({
        id: `thriving-orbit-${now.getTime()}`,
        userId: '',
        type: 'celebration',
        category: 'mental',
        title: 'High Orbital Harmony',
        content: `Excellent balance across categories with low stress. Your solar system is in perfect alignment.`,
        actionItem: 'Keep tracking your daily inputs to maintain this orbit.',
        severity: 'low',
        timestamp: now,
      });
    }

    return insights;
  }
}
