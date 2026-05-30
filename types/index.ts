// User and Authentication Types
export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: Date;
  onboardingComplete: boolean;
  onboardingProfile?: OnboardingProfile;
}

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
}

// Onboarding Types - Enhanced with meaningful questions
export interface OnboardingProfile {
  workStyle: 'structured' | 'flexible' | 'mixed';
  socialEnergy: 'introvert' | 'extrovert' | 'ambivert';
  stressResponse: 'avoidant' | 'direct' | 'collaborative';
  recoveryStyle: 'active' | 'passive' | 'social';
  lifePriorities: Array<'work' | 'sleep' | 'physical' | 'mental' | 'family' | 'friends' | 'hobbies'>;
  completedAt: Date;
}

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: string;
  completed: boolean;
  order: number;
}

export interface OnboardingState {
  currentStep: number;
  steps: OnboardingStep[];
  isComplete: boolean;
  profile?: OnboardingProfile;
}

// Daily Check-In Types
export interface DailyCheckIn {
  id: string;
  userId: string;
  date: Date;
  timestamp: Date;
  mood: number; // 1-10
  energy: number; // 1-10
  stress: number; // 1-10
  sleep: number; // hours
  exercise: number; // minutes
  nutrition: number; // 1-10
  socialConnection: number; // 1-10
  workHours?: number;
  familyTime?: number;
  friendsTime?: number;
  hobbyTime?: number;
  journalEntry?: string;
}

// Life Category Orbit Types
export type LifeCategory = 'work' | 'sleep' | 'mental' | 'exercise' | 'family' | 'friends' | 'hobbies';

export interface OrbitBody {
  id: string;
  category: LifeCategory;
  label: string;
  color: string;
  orbitRadius: number;
  currentValue: number; // 0-100
  targetValue: number; // 0-100
  speed: number; // rotation speed multiplier
  glow: number; // 0-100 brightness
  wobble: number; // 0-100 instability
  particleCount: number;
}

export interface OrbitAtmosphere {
  coreGlow: number; // 0-100
  particleDensity: number;
  blurIntensity: number;
  colorShift: number; // 0-1
  limbBrightness: number;
  auraWaves: Array<{ radius: number; opacity: number; speed: number }>;
}

// Health & Wellness Types - Enhanced
export interface WellnessMetrics {
  moodAverage: number;
  energyAverage: number;
  stressAverage: number;
  sleepAverage: number;
  exerciseTotal: number;
  nutritionScore: number;
  socialScore: number;
  burnoutRisk: number;
  emotionalState: 'thriving' | 'balanced' | 'struggling' | 'critical';
  lastUpdated: Date;
}

export interface HealthMetric {
  id: string;
  type: 'sleep' | 'exercise' | 'nutrition' | 'mindfulness' | 'energy';
  value: number;
  timestamp: Date;
  unit: string;
}

export interface HealthScore {
  overallScore: number;
  components: {
    sleep: number;
    stress: number;
    exercise: number;
    nutrition: number;
    mindfulness: number;
    socialConnection: number;
  };
  trend: 'improving' | 'stable' | 'declining';
  timestamp: Date;
}

export interface WellnessGoal {
  id: string;
  title: string;
  category: 'health' | 'fitness' | 'mental' | 'productivity';
  targetValue: number;
  currentValue: number;
  unit: string;
  dueDate: Date;
  priority: 'low' | 'medium' | 'high';
}

// Orbit State and Physics
export interface OrbitState {
  rotation: number;
  particles: any[];
  instability: number;
  glowIntensity: number;
  speed: number;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  emotionalState: 'thriving' | 'balanced' | 'struggling' | 'critical';
}

export interface EmotionalContext {
  currentMood: number;
  emotionalState: 'thriving' | 'balanced' | 'struggling' | 'critical';
  burnoutRisk: number;
  recoveryMode: boolean;
  recommendations: string[];
  lastMoodShift: Date;
  moodTrend: 'improving' | 'stable' | 'declining';
}

// AI Insights
export interface AIInsight {
  id: string;
  userId: string;
  type: 'warning' | 'recommendation' | 'celebration' | 'pattern';
  category: 'sleep' | 'stress' | 'exercise' | 'nutrition' | 'mental' | 'social' | 'work';
  title: string;
  content: string;
  actionItem?: string;
  severity: 'low' | 'medium' | 'high';
  timestamp: Date;
}

// Journal Entry
export interface JournalEntry {
  id: string;
  userId: string;
  date: Date;
  timestamp: Date;
  content: string;
  mood?: number;
  tags?: string[];
}

// UI Types
export interface AnimationConfig {
  duration: number;
  delay: number;
  easing: string;
}

export interface Theme {
  mode: 'dark' | 'light';
  accentColor: string;
  primaryColor: string;
}

// Dashboard Types
export interface DashboardWidget {
  id: string;
  type: 'metric' | 'chart' | 'card' | 'list';
  title: string;
  data?: unknown;
  position: { x: number; y: number };
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
  read: boolean;
}
