import {
  DatasetAnalyticsSummary,
  DistributionBucket,
  HospitalAnalyticsItem,
  PatientRecord,
  UploadedHospitalDataset,
} from './types';

function toBuckets(counts: Map<string, number>, total: number, order?: string[]): DistributionBucket[] {
  const keys = order
    ? order.filter((k) => counts.has(k)).concat(Array.from(counts.keys()).filter((k) => !order.includes(k)))
    : Array.from(counts.keys());

  return keys.map((label) => {
    const count = counts.get(label) || 0;
    const percentage = total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0;
    return { label, count, percentage };
  });
}

// Agent 7: Analytics Agent
export function runAnalyticsAgent(datasets: UploadedHospitalDataset[]): DatasetAnalyticsSummary {
  const allRecords: PatientRecord[] = [];
  const diseaseCategoriesSet = new Set<string>();

  const hospitalBreakdown: HospitalAnalyticsItem[] = datasets.map((ds) => {
    let maleCount = 0;
    let femaleCount = 0;
    let sumAge = 0;
    let sumBP = 0;
    let sumSugar = 0;
    let sumChol = 0;
    let sumBMI = 0;
    const diseaseCounts: Record<string, number> = {};

    for (const rec of ds.records) {
      allRecords.push(rec);
      diseaseCategoriesSet.add(rec.Disease);
      if (rec.Gender === 'Male') maleCount++;
      else femaleCount++;

      sumAge += rec.Age;
      sumBP += rec.BloodPressure;
      sumSugar += rec.SugarLevel;
      sumChol += rec.Cholesterol;
      sumBMI += rec.BMI;
      diseaseCounts[rec.Disease] = (diseaseCounts[rec.Disease] || 0) + 1;
    }

    const n = ds.records.length || 1;
    return {
      hospitalId: ds.hospitalId,
      hospitalName: ds.hospitalName,
      totalPatients: ds.records.length,
      maleCount,
      femaleCount,
      avgAge: Number((sumAge / n).toFixed(1)),
      avgBloodPressure: Number((sumBP / n).toFixed(1)),
      avgSugarLevel: Number((sumSugar / n).toFixed(1)),
      avgCholesterol: Number((sumChol / n).toFixed(1)),
      avgBMI: Number((sumBMI / n).toFixed(1)),
      diseaseCounts,
    };
  });

  const totalPatients = allRecords.length;
  const diseaseCategories = Array.from(diseaseCategoriesSet).sort((a, b) => {
    if (a === 'Normal') return -1;
    if (b === 'Normal') return 1;
    return a.localeCompare(b);
  });

  let maleCount = 0;
  let femaleCount = 0;
  const diseaseMap = new Map<string, number>();
  const ageMap = new Map<string, number>();
  const bpMap = new Map<string, number>();
  const sugarMap = new Map<string, number>();
  const cholMap = new Map<string, number>();
  const bmiMap = new Map<string, number>();
  const smokingMap = new Map<string, number>();
  const alcoholMap = new Map<string, number>();
  const familyMap = new Map<string, number>();
  const activityMap = new Map<string, number>();

  for (const rec of allRecords) {
    if (rec.Gender === 'Male') maleCount++;
    else femaleCount++;

    diseaseMap.set(rec.Disease, (diseaseMap.get(rec.Disease) || 0) + 1);

    // Age groups
    const ageGroup =
      rec.Age <= 18
        ? '1–18 yrs'
        : rec.Age <= 35
          ? '19–35 yrs'
          : rec.Age <= 50
            ? '36–50 yrs'
            : rec.Age <= 65
              ? '51–65 yrs'
              : '66–100 yrs';
    ageMap.set(ageGroup, (ageMap.get(ageGroup) || 0) + 1);

    // Blood pressure ranges (systolic mmHg)
    const bpGroup =
      rec.BloodPressure < 120
        ? 'Normal (<120)'
        : rec.BloodPressure < 140
          ? 'Elevated (120–139)'
          : rec.BloodPressure < 160
            ? 'Stage 2 (140–159)'
            : 'High (≥160)';
    bpMap.set(bpGroup, (bpMap.get(bpGroup) || 0) + 1);

    // Sugar levels
    const sugarGroup =
      rec.SugarLevel < 100
        ? 'Normal (<100)'
        : rec.SugarLevel < 140
          ? 'Prediabetic (100–139)'
          : 'Elevated (≥140)';
    sugarMap.set(sugarGroup, (sugarMap.get(sugarGroup) || 0) + 1);

    // Cholesterol
    const cholGroup =
      rec.Cholesterol < 200
        ? 'Desirable (<200)'
        : rec.Cholesterol < 240
          ? 'Borderline (200–239)'
          : 'High (≥240)';
    cholMap.set(cholGroup, (cholMap.get(cholGroup) || 0) + 1);

    // BMI categories
    const bmiGroup =
      rec.BMI < 18.5
        ? 'Underweight (<18.5)'
        : rec.BMI < 25
          ? 'Healthy (18.5–24.9)'
          : rec.BMI < 30
            ? 'Overweight (25–29.9)'
            : 'Obese (≥30)';
    bmiMap.set(bmiGroup, (bmiMap.get(bmiGroup) || 0) + 1);

    smokingMap.set(rec.Smoking, (smokingMap.get(rec.Smoking) || 0) + 1);
    alcoholMap.set(rec.AlcoholConsumption, (alcoholMap.get(rec.AlcoholConsumption) || 0) + 1);
    familyMap.set(rec.FamilyHistory, (familyMap.get(rec.FamilyHistory) || 0) + 1);
    activityMap.set(rec.PhysicalActivity, (activityMap.get(rec.PhysicalActivity) || 0) + 1);
  }

  return {
    totalPatients,
    totalHospitals: datasets.length,
    totalDiseaseCategories: diseaseCategories.length,
    diseaseCategories,
    maleCount,
    femaleCount,
    malePercentage: totalPatients > 0 ? Number(((maleCount / totalPatients) * 100).toFixed(1)) : 0,
    femalePercentage:
      totalPatients > 0 ? Number(((femaleCount / totalPatients) * 100).toFixed(1)) : 0,
    diseaseDistribution: toBuckets(diseaseMap, totalPatients, diseaseCategories),
    hospitalBreakdown,
    ageGroups: toBuckets(ageMap, totalPatients, [
      '1–18 yrs',
      '19–35 yrs',
      '36–50 yrs',
      '51–65 yrs',
      '66–100 yrs',
    ]),
    bloodPressureRanges: toBuckets(bpMap, totalPatients, [
      'Normal (<120)',
      'Elevated (120–139)',
      'Stage 2 (140–159)',
      'High (≥160)',
    ]),
    sugarRanges: toBuckets(sugarMap, totalPatients, [
      'Normal (<100)',
      'Prediabetic (100–139)',
      'Elevated (≥140)',
    ]),
    cholesterolRanges: toBuckets(cholMap, totalPatients, [
      'Desirable (<200)',
      'Borderline (200–239)',
      'High (≥240)',
    ]),
    bmiCategories: toBuckets(bmiMap, totalPatients, [
      'Underweight (<18.5)',
      'Healthy (18.5–24.9)',
      'Overweight (25–29.9)',
      'Obese (≥30)',
    ]),
    smokingBreakdown: toBuckets(smokingMap, totalPatients, ['No', 'Yes']),
    alcoholBreakdown: toBuckets(alcoholMap, totalPatients, ['No', 'Yes']),
    familyHistoryBreakdown: toBuckets(familyMap, totalPatients, ['No', 'Yes']),
    physicalActivityBreakdown: toBuckets(activityMap, totalPatients, ['Low', 'Moderate', 'High']),
  };
}
