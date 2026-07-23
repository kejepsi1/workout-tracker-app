import { Exercise } from '../constants/theme';

export const EXERCISE_LIBRARY: Exercise[] = [
  {
    id: '1',
    name: 'Power Cleans',
    type: 'strength',
    icon: 'barbell-outline',
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Traps', 'Core']
  },
  {
    id: '2',
    name: 'Back Squats',
    type: 'strength',
    icon: 'barbell-outline',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Core']
  },
  {
    id: '3',
    name: 'Romanian Deadlifts',
    type: 'strength',
    icon: 'barbell-outline',
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes', 'Lower Back']
  },
  {
    id: '4',
    name: 'Curl-up (McGill)',
    type: 'strength',
    icon: 'body-outline',
    primaryMuscle: 'Core',
    secondaryMuscles: ['Abs']
  },
  {
    id: '5',
    name: 'Side Plank (McGill)',
    type: 'strength',
    icon: 'body-outline',
    primaryMuscle: 'Core',
    secondaryMuscles: ['Obliques']
  },
  {
    id: '6',
    name: 'Bird Dog (McGill)',
    type: 'strength',
    icon: 'body-outline',
    primaryMuscle: 'Core',
    secondaryMuscles: ['Lower Back', 'Glutes']
  }
];