import { useCallback } from 'react';
import type { DashboardCardKey } from '../constants/dashboardCards';
import { useAppPreferencesStore } from '../stores/appPreferencesStore';

/**
 * Unified read/write access to every Dashboard card's visibility toggle so
 * inline Dashboard editing and Dashboard Settings share one contract.
 */
export function useDashboardCardVisibility() {
  const calorieRing = useAppPreferencesStore((s) => s.calorieRingCardVisible);
  const setCalorieRing = useAppPreferencesStore(
    (s) => s.setCalorieRingCardVisible
  );
  const askSparky = useAppPreferencesStore((s) => s.askSparkyVisible);
  const setAskSparky = useAppPreferencesStore((s) => s.setAskSparkyVisible);
  const macros = useAppPreferencesStore((s) => s.macrosCardVisible);
  const setMacros = useAppPreferencesStore((s) => s.setMacrosCardVisible);
  const exercise = useAppPreferencesStore((s) => s.exerciseCardVisible);
  const setExercise = useAppPreferencesStore((s) => s.setExerciseCardVisible);
  const trainingLoad = useAppPreferencesStore((s) => s.trainingLoadCardVisible);
  const setTrainingLoad = useAppPreferencesStore(
    (s) => s.setTrainingLoadCardVisible
  );
  const dailyScores = useAppPreferencesStore((s) => s.dailyScoresCardVisible);
  const setDailyScores = useAppPreferencesStore(
    (s) => s.setDailyScoresCardVisible
  );
  const bodyBatteryStress = useAppPreferencesStore(
    (s) => s.bodyBatteryStressCardVisible
  );
  const setBodyBatteryStress = useAppPreferencesStore(
    (s) => s.setBodyBatteryStressCardVisible
  );
  const hydration = useAppPreferencesStore((s) => s.hydrationCardVisible);
  const setHydration = useAppPreferencesStore((s) => s.setHydrationCardVisible);
  const caffeine = useAppPreferencesStore((s) => s.caffeineCardVisible);
  const setCaffeine = useAppPreferencesStore((s) => s.setCaffeineCardVisible);
  const bloodAlcohol = useAppPreferencesStore((s) => s.bloodAlcoholCardVisible);
  const setBloodAlcohol = useAppPreferencesStore(
    (s) => s.setBloodAlcoholCardVisible
  );
  const fasting = useAppPreferencesStore((s) => s.fastingCardVisible);
  const setFasting = useAppPreferencesStore((s) => s.setFastingCardVisible);
  const cycle = useAppPreferencesStore((s) => s.cycleCardVisible);
  const setCycle = useAppPreferencesStore((s) => s.setCycleCardVisible);
  const medications = useAppPreferencesStore((s) => s.medicationsCardVisible);
  const setMedications = useAppPreferencesStore(
    (s) => s.setMedicationsCardVisible
  );
  const symptoms = useAppPreferencesStore((s) => s.symptomsCardVisible);
  const setSymptoms = useAppPreferencesStore((s) => s.setSymptomsCardVisible);
  const mood = useAppPreferencesStore((s) => s.moodCardVisible);
  const setMood = useAppPreferencesStore((s) => s.setMoodCardVisible);
  const progressPhotos = useAppPreferencesStore(
    (s) => s.progressPhotosCardVisible
  );
  const setProgressPhotos = useAppPreferencesStore(
    (s) => s.setProgressPhotosCardVisible
  );
  const healthTrends = useAppPreferencesStore((s) => s.healthTrendsCardVisible);
  const setHealthTrends = useAppPreferencesStore(
    (s) => s.setHealthTrendsCardVisible
  );
  const mindfulness = useAppPreferencesStore((s) => s.mindfulnessCardVisible);
  const setMindfulness = useAppPreferencesStore(
    (s) => s.setMindfulnessCardVisible
  );
  const oralCare = useAppPreferencesStore((s) => s.oralCareCardVisible);
  const setOralCare = useAppPreferencesStore((s) => s.setOralCareCardVisible);
  const routines = useAppPreferencesStore((s) => s.routinesCardVisible);
  const setRoutines = useAppPreferencesStore((s) => s.setRoutinesCardVisible);
  const labResults = useAppPreferencesStore((s) => s.labResultsCardVisible);
  const setLabResults = useAppPreferencesStore(
    (s) => s.setLabResultsCardVisible
  );
  const challenges = useAppPreferencesStore((s) => s.challengesCardVisible);
  const setChallenges = useAppPreferencesStore(
    (s) => s.setChallengesCardVisible
  );
  const achievements = useAppPreferencesStore((s) => s.achievementsCardVisible);
  const setAchievements = useAppPreferencesStore(
    (s) => s.setAchievementsCardVisible
  );

  const visibility: Record<DashboardCardKey, boolean> = {
    calorieRing,
    askSparky,
    macros,
    exercise,
    trainingLoad,
    dailyScores,
    bodyBatteryStress,
    hydration,
    caffeine,
    bloodAlcohol,
    fasting,
    cycle,
    medications,
    symptoms,
    mood,
    progressPhotos,
    healthTrends,
    mindfulness,
    oralCare,
    routines,
    labResults,
    challenges,
    achievements,
  };

  const setCardVisible = useCallback(
    (key: DashboardCardKey, visible: boolean) => {
      switch (key) {
        case 'calorieRing':
          setCalorieRing(visible);
          break;
        case 'askSparky':
          setAskSparky(visible);
          break;
        case 'macros':
          setMacros(visible);
          break;
        case 'exercise':
          setExercise(visible);
          break;
        case 'trainingLoad':
          setTrainingLoad(visible);
          break;
        case 'dailyScores':
          setDailyScores(visible);
          break;
        case 'bodyBatteryStress':
          setBodyBatteryStress(visible);
          break;
        case 'hydration':
          setHydration(visible);
          break;
        case 'caffeine':
          setCaffeine(visible);
          break;
        case 'bloodAlcohol':
          setBloodAlcohol(visible);
          break;
        case 'fasting':
          setFasting(visible);
          break;
        case 'cycle':
          setCycle(visible);
          break;
        case 'medications':
          setMedications(visible);
          break;
        case 'symptoms':
          setSymptoms(visible);
          break;
        case 'mood':
          setMood(visible);
          break;
        case 'progressPhotos':
          setProgressPhotos(visible);
          break;
        case 'healthTrends':
          setHealthTrends(visible);
          break;
        case 'mindfulness':
          setMindfulness(visible);
          break;
        case 'oralCare':
          setOralCare(visible);
          break;
        case 'routines':
          setRoutines(visible);
          break;
        case 'labResults':
          setLabResults(visible);
          break;
        case 'challenges':
          setChallenges(visible);
          break;
        case 'achievements':
          setAchievements(visible);
          break;
      }
    },
    [
      setCalorieRing,
      setAskSparky,
      setMacros,
      setExercise,
      setTrainingLoad,
      setDailyScores,
      setBodyBatteryStress,
      setHydration,
      setCaffeine,
      setBloodAlcohol,
      setFasting,
      setCycle,
      setMedications,
      setSymptoms,
      setMood,
      setProgressPhotos,
      setHealthTrends,
      setMindfulness,
      setOralCare,
      setRoutines,
      setLabResults,
      setChallenges,
      setAchievements,
    ]
  );

  return { visibility, setCardVisible };
}
