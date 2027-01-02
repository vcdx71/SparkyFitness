import { useAuth } from '@/hooks/useAuth';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import SleepEntrySection from './SleepEntrySection';
import DayNavigator from '@/components/DayNavigator';
import { CheckInForm } from './CheckInForm';
import { RecentActivity } from './RecentActivity';
import { CheckInTopRow } from './CheckInTopRow';
import { useCheckInLogic } from '@/hooks/CheckIn/useCheckInLogic';
import { useSearchParams } from 'react-router-dom';
import { CheckInPhotos } from './CheckInPhotos';
import SymptomsPanel from '../Symptoms/SymptomsPanel';
import { useCheckInPhotoDates } from '@/hooks/CheckIn/useCheckInPhotos';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { EditFastDialog } from '../Fasting/EditFastDialog';
import {
  useAddManualFastMutation,
  useUpdateFastMutation,
} from '@/hooks/Fasting/useFasting';
import { FastingLog } from '@/types/fasting';
import { CombinedMeasurement } from '@/types/checkin';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import {
  Timer,
  Activity,
  Moon,
  Camera,
  HeartPulse,
  Smile,
  Sparkles,
  Gauge,
  type LucideIcon,
  Toilet,
} from 'lucide-react';
import { filterByFeature, type FeatureKey } from '@workspace/shared';
import Tooth from '@/components/icons/Tooth';
import { useTranslation } from 'react-i18next';
import { BowelSection } from './BowelSection';
import { MindfulnessSection } from './MindfulnessSection';
import { OralCareSection } from './OralCareSection';
import { BloodPressureSection } from './BloodPressureSection';
import { FeatureRoute } from '@/components/FeatureRoute';
import { useWebFeatures } from '@/hooks/Settings/useWebFeatures';
import { PageHeader, SectionHeader } from '@/components/PageHeader';
import {
  PILL_TAB_RAIL_CLASS,
  pillTabClass,
} from '@/components/pageHeaderStyles';
import { cn } from '@/lib/utils';
import { formatMeasurement, formatWeight } from '@/utils/numberFormatting';

const CheckIn = () => {
  const { user } = useAuth();
  const { activeUserId } = useActiveUser();
  const { convertWeight, convertMeasurement, weightUnit, measurementUnit } =
    usePreferences();

  const currentUserId = activeUserId || user?.id;

  const {
    bodyFatPercentage,
    boneMassKg,
    bodyWaterPercentage,
    muscleMassKg,
    bmr,
    customCategories,
    customNotes,
    customValues,
    customPlaceholders,
    derivedIndices,
    hasRecordedBodyFat,
    handleCalculateBodyFat,
    handleDeleteMeasurementClick,
    handleSubmit,
    height,
    hips,
    loading,
    neck,
    placeholders,
    recentMeasurements,
    selectedDate,
    setBodyFatPercentage,
    setBoneMassKg,
    setBodyWaterPercentage,
    setMuscleMassKg,
    setBmr,
    setCustomNotes,
    setCustomValues,
    setHeight,
    setHips,
    setNeck,
    setSelectedDate,
    setSteps,
    setUseMostRecentForCalculation,
    setWaist,
    setWeight,
    shouldConvertCustomMeasurement,
    steps,
    useMostRecentForCalculation,
    waist,
    weight,
    moodCheckins,
    isLoadingMoodCheckins,
    isSavingMoodCheckin,
    handleCreateMoodCheckin,
    handleUpdateMoodCheckin,
    handleDeleteMoodCheckin,
  } = useCheckInLogic(currentUserId);

  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation();
  const photoDates = useCheckInPhotoDates();

  const [editingFast, setEditingFast] = useState<FastingLog | null>(null);
  const [isEditFastOpen, setIsEditFastOpen] = useState(false);
  const { mutateAsync: updateFast } = useUpdateFastMutation();
  const { mutateAsync: addManualFast } = useAddManualFastMutation();
  const [isAddPastFastOpen, setIsAddPastFastOpen] = useState(false);

  const handleEditFastClick = (measurement: CombinedMeasurement) => {
    if (measurement.originalFast) {
      setEditingFast(measurement.originalFast);
      setIsEditFastOpen(true);
    }
  };

  const activeTab = searchParams.get('tab') || 'measurements';
  const { isShown } = useWebFeatures();
  // Mood shares the fasting tab, so the tab stays while fasting is off
  // (Settings > Features): it is then named Mood and holds only the check-ins.
  // Its id and `?tab=fasting` never change.
  const showFasting = isShown('fasting');

  // A tab of an optional feature names it in `feature`; its button leaves
  // while that feature is off (Settings > Features).
  const checkInTabs: {
    id: string;
    label: string;
    icon: LucideIcon;
    feature?: FeatureKey;
  }[] = [
    {
      id: 'measurements',
      label: t('checkIn.tabs.measurements', 'Measurements'),
      icon: Activity,
    },
    {
      id: 'fasting',
      label: showFasting
        ? t('checkIn.tabs.fasting', 'Fasting & Mood')
        : t('checkIn.tabs.mood', 'Mood'),
      icon: showFasting ? Timer : Smile,
    },
    {
      id: 'mindfulness',
      label: t('checkIn.tabs.mindfulness', 'Mindfulness'),
      icon: Sparkles,
      feature: 'mindfulness',
    },
    {
      id: 'oralCare',
      label: t('checkIn.tabs.oralCare', 'Oral care'),
      icon: Tooth,
      feature: 'oralCare',
    },
    {
      id: 'bowel',
      label: t('checkIn.tabs.bowel', 'Bowel'),
      icon: Toilet,
      feature: 'bowelTracking',
    },
    {
      id: 'bloodPressure',
      label: t('checkIn.tabs.bloodPressure', 'Blood pressure'),
      icon: Gauge,
      feature: 'bloodPressure',
    },
    {
      id: 'sleep',
      label: t('checkIn.tabs.sleep', 'Sleep'),
      icon: Moon,
    },
    {
      id: 'photos',
      label: t('checkIn.tabs.photos', 'Photos'),
      icon: Camera,
    },
    {
      id: 'symptoms',
      label: t('checkIn.tabs.symptoms', 'Symptoms'),
      icon: HeartPulse,
      feature: 'symptoms',
    },
  ];

  const handleTabChange = (value: string) => {
    setSearchParams((prev) => {
      prev.set('tab', value);
      return prev;
    });
  };

  const snapshotWeight = weight || (placeholders?.weight?.toString() ?? '');
  const snapshotBodyFat =
    bodyFatPercentage || (placeholders?.bodyFatPercentage?.toString() ?? '');
  const snapshotWaist = waist || (placeholders?.waist?.toString() ?? '');
  const snapshotSteps = steps || '';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('pageHeader.eyebrows.checkIn', 'Daily Check-In')}
        title={t('nav.checkin', 'Check-In')}
        description={t(
          'pageHeader.subtitles.checkIn',
          'Log weight, body composition, sleep, mood, and daily vitals.'
        )}
        actions={
          <DayNavigator
            selectedDate={selectedDate}
            onDateChange={(dateString) => {
              setSelectedDate(dateString);
              setSearchParams((prev) => {
                prev.set('date', dateString);
                return prev;
              });
            }}
            markedDates={photoDates}
            markedDatesLabel={t(
              'checkIn.photos.calendarLegend',
              'Progress photos'
            )}
            className="grid-cols-none flex mb-0 items-center gap-2"
          />
        }
      />

      <Tabs
        value={activeTab}
        onValueChange={handleTabChange}
        className="w-full"
      >
        <div className="mb-6">
          <div className={cn(PILL_TAB_RAIL_CLASS, 'w-full sm:w-auto')}>
            {filterByFeature(checkInTabs, isShown).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <Button
                  key={tab.id}
                  variant="ghost"
                  size="sm"
                  onClick={() => handleTabChange(tab.id)}
                  className={pillTabClass(isActive)}
                >
                  <Icon
                    className={cn(
                      'w-4 h-4',
                      isActive ? 'text-primary' : 'text-muted-foreground'
                    )}
                  />
                  <span>{tab.label}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <TabsContent
          value="fasting"
          className="focus-visible:outline-none space-y-6"
        >
          <CheckInTopRow
            selectedDate={selectedDate}
            checkins={moodCheckins}
            isLoadingCheckins={isLoadingMoodCheckins}
            isSavingCheckin={isSavingMoodCheckin}
            onCreateCheckin={handleCreateMoodCheckin}
            onUpdateCheckin={handleUpdateMoodCheckin}
            onDeleteCheckin={handleDeleteMoodCheckin}
            showFasting={showFasting}
          />
          {showFasting && (
            <RecentActivity
              convertMeasurement={convertMeasurement}
              convertWeight={convertWeight}
              handleDeleteMeasurementClick={handleDeleteMeasurementClick}
              recentMeasurements={recentMeasurements.filter(
                (m) => m.type === 'fasting'
              )}
              shouldConvertCustomMeasurement={shouldConvertCustomMeasurement}
              handleEditFastClick={handleEditFastClick}
              onAddPastFast={() => setIsAddPastFastOpen(true)}
              title={t('checkIn.recentFasts', 'Recent Fasts')}
              description={t(
                'checkIn.recentFastsDescription',
                'Your latest fasting logs and status.'
              )}
            />
          )}
        </TabsContent>

        <TabsContent
          value="measurements"
          className="focus-visible:outline-none"
        >
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
            <CheckInForm
              derivedIndices={derivedIndices}
              hasRecordedBodyFat={hasRecordedBodyFat}
              activeUserId={currentUserId}
              bodyFatPercentage={bodyFatPercentage}
              boneMassKg={boneMassKg}
              bodyWaterPercentage={bodyWaterPercentage}
              muscleMassKg={muscleMassKg}
              bmr={bmr}
              customCategories={customCategories}
              selectedDate={selectedDate}
              customNotes={customNotes}
              customPlaceholders={customPlaceholders}
              customValues={customValues}
              handleCalculateBodyFat={handleCalculateBodyFat}
              handleSubmit={handleSubmit}
              height={height}
              hips={hips}
              loading={loading}
              neck={neck}
              placeholders={placeholders}
              setBodyFatPercentage={setBodyFatPercentage}
              setBoneMassKg={setBoneMassKg}
              setBodyWaterPercentage={setBodyWaterPercentage}
              setMuscleMassKg={setMuscleMassKg}
              setBmr={setBmr}
              setCustomNotes={setCustomNotes}
              setCustomValues={setCustomValues}
              setHeight={setHeight}
              setHips={setHips}
              setNeck={setNeck}
              setSteps={setSteps}
              setUseMostRecentForCalculation={setUseMostRecentForCalculation}
              setWaist={setWaist}
              setWeight={setWeight}
              shouldConvertCustomMeasurement={shouldConvertCustomMeasurement}
              steps={steps}
              useMostRecentForCalculation={useMostRecentForCalculation}
              waist={waist}
              weight={weight}
            />

            <div className="space-y-5">
              <section className="sf-card rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
                <SectionHeader
                  icon={Activity}
                  tone="emerald"
                  eyebrow={t('pageHeader.sections.snapshot', 'Latest Snapshot')}
                  title={t('pageHeader.sections.bodyMetrics', 'Body metrics')}
                />
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
                      {t('checkIn.weight', 'Weight')}
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                      {snapshotWeight
                        ? formatWeight(Number(snapshotWeight), weightUnit)
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
                      {t('checkIn.bodyFatPercentage', 'Body Fat %')}
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                      {snapshotBodyFat
                        ? `${Number(snapshotBodyFat).toFixed(1)}%`
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
                      {t('checkIn.steps', 'Steps')}
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                      {snapshotSteps
                        ? Number(snapshotSteps).toLocaleString()
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-muted-foreground">
                      {t('checkIn.waist', 'Waist')}
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                      {snapshotWaist
                        ? formatMeasurement(
                            Number(snapshotWaist),
                            measurementUnit
                          )
                        : '—'}
                    </p>
                  </div>
                </div>
              </section>

              <RecentActivity
                convertMeasurement={convertMeasurement}
                convertWeight={convertWeight}
                handleDeleteMeasurementClick={handleDeleteMeasurementClick}
                recentMeasurements={recentMeasurements.filter(
                  (m) => m.type === 'standard' || m.type === 'custom'
                )}
                shouldConvertCustomMeasurement={shouldConvertCustomMeasurement}
                title={t('checkIn.recentMeasurements', 'Recent Measurements')}
                description={t(
                  'checkIn.recentMeasurementsDescription',
                  'Your latest logged weight, body metrics, and custom categories.'
                )}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="mindfulness" className="focus-visible:outline-none">
          <FeatureRoute feature="mindfulness">
            <MindfulnessSection selectedDate={selectedDate} />
          </FeatureRoute>
        </TabsContent>

        <TabsContent value="oralCare" className="focus-visible:outline-none">
          <FeatureRoute feature="oralCare">
            <OralCareSection selectedDate={selectedDate} />
          </FeatureRoute>
        </TabsContent>

        <TabsContent value="bowel" className="focus-visible:outline-none">
          <FeatureRoute feature="bowelTracking">
            <BowelSection
              selectedDate={selectedDate}
              onDateChange={(dateString) => {
                setSelectedDate(dateString);
                setSearchParams((prev) => {
                  prev.set('date', dateString);
                  return prev;
                });
              }}
            />
          </FeatureRoute>
        </TabsContent>

        <TabsContent
          value="bloodPressure"
          className="focus-visible:outline-none"
        >
          <FeatureRoute feature="bloodPressure">
            <BloodPressureSection selectedDate={selectedDate} />
          </FeatureRoute>
        </TabsContent>

        <TabsContent value="sleep" className="focus-visible:outline-none">
          <SleepEntrySection key={selectedDate} selectedDate={selectedDate} />
        </TabsContent>

        <TabsContent value="photos" className="focus-visible:outline-none">
          <CheckInPhotos
            selectedDate={selectedDate}
            onLogWeight={(dateString) => {
              setSelectedDate(dateString);
              setSearchParams((prev) => {
                prev.set('tab', 'measurements');
                prev.set('date', dateString);
                return prev;
              });
            }}
          />
        </TabsContent>

        <TabsContent value="symptoms" className="focus-visible:outline-none">
          <FeatureRoute feature="symptoms">
            <SymptomsPanel
              selectedDate={selectedDate}
              onDateChange={(dateString) => {
                setSelectedDate(dateString);
                setSearchParams((prev) => {
                  prev.set('date', dateString);
                  return prev;
                });
              }}
            />
          </FeatureRoute>
        </TabsContent>
      </Tabs>

      {showFasting && (
        <EditFastDialog
          isOpen={isEditFastOpen}
          onClose={() => setIsEditFastOpen(false)}
          fast={editingFast}
          onSave={updateFast}
        />
      )}
      {showFasting && (
        <EditFastDialog
          mode="create"
          isOpen={isAddPastFastOpen}
          onClose={() => setIsAddPastFastOpen(false)}
          fast={null}
          onSave={updateFast}
          onCreate={addManualFast}
        />
      )}
    </div>
  );
};

export default CheckIn;
