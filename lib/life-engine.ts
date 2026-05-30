import { DailyCheckIn, WellnessMetrics, OrbitState, HealthScore, AIInsight, OrbitBody, LifeCategory } from '@/types';

/**
 * Life Engine - Core AI wellness calculation system
 * Drives all metrics, insights, emotional reactivity, and 7-planet orbit physics
 */

export class LifeEngine {
  /**
   * Sanitizes and normalizes check-in time components to not exceed 24 hours total per day.
   */
  static sanitizeCheckIn(c: DailyCheckIn): DailyCheckIn {
    if (!c) return c;

    // Handle boolean for exercise
    let exerciseMinutes = 0;
    if (typeof c.exercise === 'boolean') {
      exerciseMinutes = c.exercise ? 30 : 0;
    } else {
      exerciseMinutes = Number(c.exercise || 0);
    }

    const sleep = Math.max(0, Math.min(24, Number(c.sleep || 0)));
    const workHours = Math.max(0, Math.min(24, Number(c.workHours || 0)));
    const familyTime = Math.max(0, Math.min(24, Number(c.familyTime || 0)));
    const friendsTime = Math.max(0, Math.min(24, Number(c.friendsTime || 0)));
    const hobbyTime = Math.max(0, Math.min(24, Number(c.hobbyTime || 0)));
    const exerciseHours = Math.max(0, Math.min(24, exerciseMinutes / 60));

    const totalHours = sleep + workHours + familyTime + friendsTime + hobbyTime + exerciseHours;

    if (totalHours > 24) {
      const scale = 24 / totalHours;
      return {
        ...c,
        sleep: parseFloat((sleep * scale).toFixed(2)),
        workHours: parseFloat((workHours * scale).toFixed(2)),
        familyTime: parseFloat((familyTime * scale).toFixed(2)),
        friendsTime: parseFloat((friendsTime * scale).toFixed(2)),
        hobbyTime: parseFloat((hobbyTime * scale).toFixed(2)),
        exercise: Math.round(exerciseMinutes * scale),
      };
    }

    return {
      ...c,
      sleep,
      workHours,
      familyTime,
      friendsTime,
      hobbyTime,
      exercise: Math.round(exerciseMinutes),
    };
  }

  /**
   * Calculate orbit bodies for 7 life categories based on wellness metrics
   */
  static calculateOrbitBodies(metrics: WellnessMetrics, checkIns: DailyCheckIn[]): OrbitBody[] {
    if (!checkIns || checkIns.length === 0) {
      return [];
    }
    const sanitizedCheckIns = (checkIns || []).map(c => this.sanitizeCheckIn(c));
    const latest = sanitizedCheckIns[sanitizedCheckIns.length - 1];
    
    // Direct mappings:
    const workValue = this.clamp(latest.stress * 10, 0, 100); // work_stress -> work orbit
    const sleepValue = this.clamp((latest.sleep / 8) * 100, 0, 100); // sleep_hours -> recovery score
    const mentalValue = this.clamp(latest.mood * 10, 0, 100); // mood -> emotional balance
    const physicalValue = this.clamp((latest.exercise / 30) * 100, 0, 100); // exercise
    const familyValue = this.clamp(((latest.familyTime || 0) / 3) * 100, 0, 100); // family time
    const friendsValue = this.clamp(latest.socialConnection * 10, 0, 100); // social_energy -> relationship orbit

    return [
      {
        id: 'work',
        category: 'work' as LifeCategory,
        label: 'Work',
        color: '#A7D8FF',
        orbitRadius: 4.5,
        currentValue: workValue,
        targetValue: 70,
        speed: 0.6 + (workValue / 100) * 0.8,
        glow: 40 + (workValue / 100) * 60,
        wobble: Math.max(0, 80 - workValue),
        particleCount: Math.round(5 + (workValue / 100) * 15),
      },
      {
        id: 'exercise',
        category: 'exercise' as LifeCategory,
        label: 'Exercise',
        color: '#FFC6B8',
        orbitRadius: 6.0,
        currentValue: physicalValue,
        targetValue: 80,
        speed: 0.55 + (physicalValue / 100) * 0.75,
        glow: 40 + (physicalValue / 100) * 60,
        wobble: Math.max(0, 88 - physicalValue),
        particleCount: Math.round(8 + (physicalValue / 100) * 12),
      },
      {
        id: 'family',
        category: 'family' as LifeCategory,
        label: 'Family',
        color: '#FFD98E',
        orbitRadius: 7.5,
        currentValue: familyValue,
        targetValue: 70,
        speed: 0.45 + (familyValue / 100) * 0.65,
        glow: 35 + (familyValue / 100) * 65,
        wobble: Math.max(0, 85 - familyValue),
        particleCount: Math.round(6 + (familyValue / 100) * 14),
      },
      {
        id: 'friends',
        category: 'friends' as LifeCategory,
        label: 'Friends',
        color: '#D6C4FF',
        orbitRadius: 9.0,
        currentValue: friendsValue,
        targetValue: 65,
        speed: 0.4 + (friendsValue / 100) * 0.6,
        glow: 38 + (friendsValue / 100) * 62,
        wobble: Math.max(0, 83 - friendsValue),
        particleCount: Math.round(7 + (friendsValue / 100) * 13),
      },
      {
        id: 'mental',
        category: 'mental' as LifeCategory,
        label: 'Mental Peace',
        color: '#B8D8C0',
        orbitRadius: 10.5,
        currentValue: mentalValue,
        targetValue: 75,
        speed: 0.5 + (mentalValue / 100) * 0.7,
        glow: 45 + (mentalValue / 100) * 55,
        wobble: Math.max(0, 85 - mentalValue),
        particleCount: Math.round(7 + (mentalValue / 100) * 13),
      },
      {
        id: 'sleep',
        category: 'sleep' as LifeCategory,
        label: 'Sleep',
        color: '#C8B6FF',
        orbitRadius: 12.0,
        currentValue: sleepValue,
        targetValue: 85,
        speed: 0.4 + (sleepValue / 100) * 0.6,
        glow: 50 + (sleepValue / 100) * 50,
        wobble: Math.max(0, 90 - sleepValue),
        particleCount: Math.round(6 + (sleepValue / 100) * 14),
      },
    ];
  }

  private static clamp(val: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, val));
  }

  /**
   * Calculate work engagement (0-100) from check-in data
   */
  private static calculateWorkValue(checkIns: DailyCheckIn[]): number {
    if (checkIns.length === 0) return 50;
    
    const avgEnergy = checkIns.reduce((sum, c) => sum + c.energy, 0) / checkIns.length;
    const workHoursData = checkIns
      .filter(c => c.workHours !== undefined)
      .map(c => c.workHours || 0);
    
    const avgWorkHours = workHoursData.length > 0 
      ? workHoursData.reduce((a, b) => a + b) / workHoursData.length
      : 0;

    const energyScore = this.clamp((this.clamp(avgEnergy, 0, 10) / 10) * 100, 0, 100);
    const workHoursScore = this.clamp((this.clamp(avgWorkHours, 0, 24) / 10) * 100, 0, 100); // 0-10 hours target

    return this.clamp(energyScore * 0.5 + workHoursScore * 0.5, 0, 100);
  }

  /**
   * Calculate sleep quality (0-100) from metrics
   */
  private static calculateSleepValue(metrics: WellnessMetrics): number {
    const sleepAverage = this.clamp(metrics.sleepAverage, 0, 24);
    // Sleep is good at 7-9 hours
    const optimal = 8;
    const hoursValue = 100 - Math.abs(sleepAverage - optimal) * 15;
    return this.clamp(hoursValue, 0, 100);
  }

  /**
   * Calculate mental peace (0-100) from stress and mood
   */
  private static calculateMentalValue(metrics: WellnessMetrics): number {
    const moodAverage = this.clamp(metrics.moodAverage, 0, 10);
    const stressAverage = this.clamp(metrics.stressAverage, 0, 10);
    const burnoutRisk = this.clamp(metrics.burnoutRisk, 0, 100);

    const moodScore = (moodAverage / 10) * 100;
    const stressScore = 100 - (stressAverage / 10) * 100;
    const burnoutFactor = 100 - burnoutRisk;

    return this.clamp(moodScore * 0.4 + stressScore * 0.35 + burnoutFactor * 0.25, 0, 100);
  }

  /**
   * Calculate physical health (0-100) from exercise and nutrition
   */
  private static calculatePhysicalValue(metrics: WellnessMetrics): number {
    const exerciseTotal = this.clamp(metrics.exerciseTotal, 0, 10080); // max minutes in a week
    const nutritionScore = this.clamp(metrics.nutritionScore, 0, 10);
    const energyAverage = this.clamp(metrics.energyAverage, 0, 10);

    const exerciseScore = this.clamp((exerciseTotal / 210) * 100, 0, 100); // 30 min/day
    const nutritionVal = nutritionScore * 10;
    const energyScore = (energyAverage / 10) * 100;

    return this.clamp(exerciseScore * 0.4 + nutritionVal * 0.35 + energyScore * 0.25, 0, 100);
  }

  /**
   * Calculate family connection (0-100) from data
   */
  private static calculateFamilyValue(checkIns: DailyCheckIn[]): number {
    if (checkIns.length === 0) return 50;
    
    const familyTimeData = checkIns
      .filter(c => c.familyTime !== undefined)
      .map(c => c.familyTime || 0);
    
    if (familyTimeData.length === 0) return 50;

    const avgFamilyTime = familyTimeData.reduce((a, b) => a + b) / familyTimeData.length;
    return this.clamp((this.clamp(avgFamilyTime, 0, 24) / 3) * 100, 0, 100); // Target 3+ hours
  }

  /**
   * Calculate friends connection (0-100) from social score
   */
  private static calculateFriendsValue(metrics: WellnessMetrics): number {
    const socialScore = this.clamp(metrics.socialScore, 0, 10);
    return this.clamp(socialScore * 10, 0, 100);
  }

  /**
   * Calculate hobbies engagement (0-100) from data
   */
  private static calculateHobbiesValue(checkIns: DailyCheckIn[]): number {
    if (checkIns.length === 0) return 50;
    
    const hobbyTimeData = checkIns
      .filter(c => c.hobbyTime !== undefined)
      .map(c => c.hobbyTime || 0);
    
    if (hobbyTimeData.length === 0) return 50;

    const avgHobbyTime = hobbyTimeData.reduce((a, b) => a + b) / hobbyTimeData.length;
    return this.clamp((this.clamp(avgHobbyTime, 0, 24) / 2) * 100, 0, 100); // Target 2+ hours
  }

  /**
   * Calculate overall wellness metrics from check-ins
   */
  static calculateWellnessMetrics(checkIns: DailyCheckIn[]): WellnessMetrics {
    const sanitizedCheckIns = (checkIns || []).map(c => this.sanitizeCheckIn(c));
    if (sanitizedCheckIns.length === 0) {
      return {
        moodAverage: 0,
        energyAverage: 0,
        stressAverage: 0,
        sleepAverage: 0,
        exerciseTotal: 0,
        nutritionScore: 0,
        socialScore: 0,
        burnoutRisk: 0,
        emotionalState: 'neutral' as any,
        lastUpdated: new Date(),
      };
    }

    const latest = sanitizedCheckIns[sanitizedCheckIns.length - 1];
    const moodAverage = this.clamp(latest.mood, 0, 10);
    const energyAverage = this.clamp(latest.energy, 0, 10);
    const stressAverage = this.clamp(latest.stress, 0, 10);
    const sleepAverage = this.clamp(latest.sleep, 0, 24);
    const exerciseTotal = Math.max(0, latest.exercise);
    const nutritionScore = this.clamp(latest.nutrition, 0, 10);
    const socialScore = this.clamp(latest.socialConnection, 0, 10);

    const burnoutRisk = this.clamp(this.calculateBurnoutRisk(stressAverage, sleepAverage, energyAverage), 0, 100);
    const emotionalState = this.determineEmotionalState(moodAverage, stressAverage, burnoutRisk);

    return {
      moodAverage,
      energyAverage,
      stressAverage,
      sleepAverage,
      exerciseTotal,
      nutritionScore,
      socialScore,
      burnoutRisk,
      emotionalState,
      lastUpdated: new Date(),
    };
  }

  /**
   * Calculate overall Life Balance Score penalized by standard deviation (variance)
   */
  static calculateLifeBalanceScore(bodies: OrbitBody[]): number {
    if (bodies.length === 0) return 0;
    const values = bodies.map(b => b.currentValue);
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    const rawScore = mean - (stdDev * 0.45);
    return Math.min(100, Math.max(0, Math.round(rawScore)));
  }

  /**
   * Calculate system Synchronization Index (how balanced orbit orbits are to targets)
   */
  static calculateSyncIndex(bodies: OrbitBody[]): number {
    if (bodies.length === 0) return 0;
    const deviations = bodies.map(b => Math.abs(b.currentValue - b.targetValue));
    const avgDeviation = deviations.reduce((sum, d) => sum + d, 0) / deviations.length;
    const score = 100 - (avgDeviation * 1.3);
    return Math.min(100, Math.max(0, Math.round(score)));
  }

  /**
   * Calculate burnout risk (0-100)
   */
  static calculateBurnoutRisk(stress: number, sleep: number, energy: number): number {
    const stressFactor = (stress / 10) * 40; // High stress contributes 40%
    const sleepFactor = ((8 - sleep) / 8) * 35; // Low sleep contributes 35%
    const energyFactor = ((10 - energy) / 10) * 25; // Low energy contributes 25%

    return Math.min(100, Math.max(0, stressFactor + sleepFactor + energyFactor));
  }

  /**
   * Determine emotional state based on metrics
   */
  static determineEmotionalState(mood: number, stress: number, burnoutRisk: number): 'thriving' | 'balanced' | 'struggling' | 'critical' {
    if (burnoutRisk > 70 || mood < 3) return 'critical';
    if (burnoutRisk > 50 || mood < 5 || stress > 8) return 'struggling';
    if (mood > 7 && stress < 4) return 'thriving';
    return 'balanced';
  }

  /**
   * Calculate health score (0-100)
   */
  static calculateHealthScore(checkIns: DailyCheckIn[]): HealthScore {
    const sanitized = (checkIns || []).map(c => this.sanitizeCheckIn(c));
    if (sanitized.length === 0) {
      return {
        overallScore: 0,
        components: {
          sleep: 0,
          stress: 0,
          exercise: 0,
          nutrition: 0,
          mindfulness: 0,
          socialConnection: 0,
        },
        trend: 'stable',
        timestamp: new Date(),
      };
    }

    const latest = sanitized[sanitized.length - 1];

    const sleep = this.clamp((latest.sleep / 8) * 100, 0, 100);
    const stress = this.clamp(100 - (latest.stress * 10), 0, 100);
    const exercise = this.clamp((latest.exercise / 30) * 100, 0, 100);
    const nutrition = this.clamp(latest.nutrition * 10, 0, 100);
    const mindfulness = this.clamp(latest.mood * 10, 0, 100);
    const socialConnection = this.clamp(latest.socialConnection * 10, 0, 100);

    const overallScore = (sleep * 0.2 + stress * 0.25 + exercise * 0.2 + nutrition * 0.15 + mindfulness * 0.1 + socialConnection * 0.1);

    const trend = this.calculateTrend(sanitized);

    return {
      overallScore: Math.min(100, Math.max(0, Math.round(overallScore))),
      components: {
        sleep: Math.min(100, Math.max(0, Math.round(sleep))),
        stress: Math.min(100, Math.max(0, Math.round(stress))),
        exercise: Math.min(100, Math.max(0, Math.round(exercise))),
        nutrition: Math.min(100, Math.max(0, Math.round(nutrition))),
        mindfulness: Math.min(100, Math.max(0, Math.round(mindfulness))),
        socialConnection: Math.min(100, Math.max(0, Math.round(socialConnection))),
      },
      trend,
      timestamp: new Date(),
    };
  }

  /**
   * Calculate trend from recent data
   */
  static calculateTrend(checkIns: DailyCheckIn[]): 'improving' | 'stable' | 'declining' {
    const sanitized = (checkIns || []).map(c => this.sanitizeCheckIn(c));
    if (sanitized.length < 3) return 'stable';

    const recent = sanitized.slice(-3);
    const older = sanitized.slice(-6, -3);

    const recentMood = recent.reduce((sum, c) => sum + c.mood, 0) / recent.length;
    const olderMood = older.reduce((sum, c) => sum + c.mood, 0) / older.length;
    const recentEnergy = recent.reduce((sum, c) => sum + c.energy, 0) / recent.length;
    const olderEnergy = older.reduce((sum, c) => sum + c.energy, 0) / older.length;

    const moodChange = recentMood - olderMood;
    const energyChange = recentEnergy - olderEnergy;

    if (moodChange > 1 || energyChange > 1) return 'improving';
    if (moodChange < -1 || energyChange < -1) return 'declining';
    return 'stable';
  }

  /**
   * Generate AI insights based on metrics
   */
  static generateInsights(checkIns: DailyCheckIn[]): AIInsight[] {
    const sanitized = (checkIns || []).map(c => this.sanitizeCheckIn(c));
    const insights: AIInsight[] = [];
    const metrics = this.calculateWellnessMetrics(sanitized);

    // Sleep insight
    if (metrics.sleepAverage < 6) {
      insights.push({
        id: `insight-sleep-${Date.now()}`,
        userId: '',
        type: 'warning',
        category: 'sleep',
        title: 'Sleep deprivation detected',
        content: `Your average sleep is ${metrics.sleepAverage.toFixed(1)} hours. Aim for 7-9 hours for optimal health.`,
        actionItem: 'Try a consistent sleep schedule',
        severity: 'high',
        timestamp: new Date(),
      });
    }

    // Stress insight
    if (metrics.stressAverage > 7) {
      insights.push({
        id: `insight-stress-${Date.now()}`,
        userId: '',
        type: 'recommendation',
        category: 'stress',
        title: 'High stress levels',
        content: 'Your stress levels are elevated. Consider mindfulness or breathing exercises.',
        actionItem: '5-minute breathing break',
        severity: 'high',
        timestamp: new Date(),
      });
    }

    // Exercise insight
    if (metrics.exerciseTotal < 150) {
      insights.push({
        id: `insight-exercise-${Date.now()}`,
        userId: '',
        type: 'recommendation',
        category: 'exercise',
        title: 'Increase movement',
        content: `You've exercised ${metrics.exerciseTotal} minutes this week. Aim for 150 minutes.`,
        actionItem: 'Start with a 10-minute walk',
        severity: 'medium',
        timestamp: new Date(),
      });
    }

    // Celebration insight
    if (metrics.moodAverage > 7.5) {
      insights.push({
        id: `insight-celebration-${Date.now()}`,
        userId: '',
        type: 'celebration',
        category: 'mental',
        title: 'You are thriving',
        content: 'Your mood and energy are excellent. Keep up the great work!',
        severity: 'low',
        timestamp: new Date(),
      });
    }

    return insights;
  }

  /**
   * Calculate orbit state based on emotional metrics
   */
  static calculateOrbitState(metrics: WellnessMetrics, checkIns: DailyCheckIn[]): OrbitState {
    if (!checkIns || checkIns.length === 0) {
      return {
        rotation: 0,
        particles: [],
        instability: 0,
        glowIntensity: 0,
        speed: 0,
        colors: {
          primary: '#4B5563',
          secondary: '#4B5563',
          accent: '#4B5563',
        },
        emotionalState: 'neutral' as any,
      };
    }
    const emotionalMultiplier = this.getEmotionalMultiplier(metrics.emotionalState);
    const instability = metrics.burnoutRisk;
    const speed = 0.5 + (metrics.energyAverage / 10) * 1.5; // 0.5 to 2.0

    const colors = this.getOrbitColors(metrics.emotionalState);

    return {
      rotation: Date.now() * 0.001 * speed,
      particles: this.generateParticles(metrics),
      instability: Math.min(100, Math.max(0, instability)),
      glowIntensity: 30 + (metrics.moodAverage / 10) * 70,
      speed: speed,
      colors,
      emotionalState: metrics.emotionalState,
    };
  }

  /**
   * Get emotional multiplier for animations
   */
  static getEmotionalMultiplier(state: 'thriving' | 'balanced' | 'struggling' | 'critical'): number {
    switch (state) {
      case 'thriving': return 1.3;
      case 'balanced': return 1.0;
      case 'struggling': return 0.7;
      case 'critical': return 0.4;
    }
  }

  /**
   * Get orbit colors based on emotional state
   */
  static getOrbitColors(state: 'thriving' | 'balanced' | 'struggling' | 'critical'): OrbitState['colors'] {
    switch (state) {
      case 'thriving':
        return {
          primary: '#7C8CFF',
          secondary: '#A7D8FF',
          accent: '#C8B6FF',
        };
      case 'balanced':
        return {
          primary: '#7C8CFF',
          secondary: '#C8B6FF',
          accent: '#FFC6B8',
        };
      case 'struggling':
        return {
          primary: '#FFC6B8',
          secondary: '#C8B6FF',
          accent: '#FFD98E',
        };
      case 'critical':
        return {
          primary: '#FFC6B8',
          secondary: '#FFD98E',
          accent: '#A7D8FF',
        };
    }
  }

  /**
   * Generate particle data for orbit
   */
  static generateParticles(metrics: WellnessMetrics): any[] {
    const particleCount = Math.round(10 + (metrics.moodAverage / 10) * 15);
    const particles = [];

    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const orbitalRadius = 80 + (i % 3) * 80;
      const x = Math.cos(angle) * orbitalRadius;
      const y = Math.sin(angle) * orbitalRadius;

      particles.push({
        id: `particle-${i}`,
        x,
        y,
        radius: 1.5,
        orbitalRadius,
        speed: 0.2 + Math.random() * 0.3,
        color: this.getParticleColor(metrics.emotionalState),
        opacity: 0.4 + Math.random() * 0.4,
        angle,
      });
    }

    return particles;
  }

  /**
   * Get particle color based on emotional state
   */
  static getParticleColor(state: 'thriving' | 'balanced' | 'struggling' | 'critical'): string {
    switch (state) {
      case 'thriving': return 'rgba(124, 140, 255, 0.4)';
      case 'balanced': return 'rgba(124, 140, 255, 0.35)';
      case 'struggling': return 'rgba(255, 198, 184, 0.35)';
      case 'critical': return 'rgba(255, 198, 184, 0.5)';
    }
  }
}
