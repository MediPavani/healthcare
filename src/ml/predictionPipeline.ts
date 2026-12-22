import {
  HEALTH_RECOMMENDATIONS,
  SPECIALIST_MAPPING,
} from './constants';
import { encodePatientInput } from './dataPreprocessingAgent';
import { predictWithGlobalModel } from './federatedLearning';
import {
  ContributingFactor,
  FederatedGlobalModelResult,
  PatientInput,
  PredictionReport,
  RiskCategory,
  SerializedMLP,
} from './types';

function computeInputFeatureContributions(
  model: SerializedMLP,
  rawVector: number[],
  targetClassIdx: number,
  patientInput: PatientInput
): ContributingFactor[] {
  const { probs: baseProbs } = predictWithGlobalModel(model, rawVector);
  const baseTargetProb = baseProbs[targetClassIdx];

  // Perturbation attribution: measure how replacing each feature with the population mean changes the predicted probability
  const contributions: ContributingFactor[] = [];
  const featureNames = model.scaler.featureNames;

  const displayValues: Record<string, string> = {
    Age: `${patientInput.age} yrs`,
    'Gender (Male=1)': patientInput.gender,
    BloodPressure: `${patientInput.bloodPressure} mmHg`,
    SugarLevel: `${patientInput.sugarLevel} mg/dL`,
    Cholesterol: `${patientInput.cholesterol} mg/dL`,
    HeartRate: `${patientInput.heartRate} bpm`,
    BMI: `${patientInput.bmi} kg/m²`,
    Smoking: patientInput.smoking,
    AlcoholConsumption: patientInput.alcoholConsumption,
    FamilyHistory: patientInput.familyHistory,
    PhysicalActivity: patientInput.physicalActivity,
    SymptomCount: `${patientInput.selectedSymptoms.length} selected`,
  };

  for (let i = 0; i < rawVector.length; i++) {
    const fName = featureNames[i];
    // Only evaluate symptoms that the patient actually has, plus all clinical/lifestyle features
    if (fName.startsWith('Symptom:') && rawVector[i] === 0) continue;

    const perturbed = [...rawVector];
    perturbed[i] = fName.startsWith('Symptom:') ? 0 : model.scaler.means[i];
    const { probs: pertProbs } = predictWithGlobalModel(model, perturbed);
    const delta = baseTargetProb - pertProbs[targetClassIdx];

    if (Math.abs(delta) < 0.005) continue;

    const isSymptom = fName.startsWith('Symptom:') || fName === 'SymptomCount';
    const patientVal = fName.startsWith('Symptom:')
      ? 'Present'
      : displayValues[fName] ?? String(rawVector[i]);

    contributions.push({
      feature: fName.replace('Symptom: ', 'Symptom — '),
      patientValue: patientVal,
      impactScore: Number((delta * 100).toFixed(1)),
      direction: isSymptom ? 'symptom' : delta >= 0 ? 'elevated' : 'protective',
    });
  }

  return contributions
    .sort((a, b) => Math.abs(b.impactScore) - Math.abs(a.impactScore))
    .slice(0, 6);
}

// Agent 4: Prediction Agent
export function runPredictionAgent(
  globalModelResult: FederatedGlobalModelResult,
  input: PatientInput
): {
  rawVector: number[];
  predictedDisease: string;
  isNormal: boolean;
  predictedClassIdx: number;
  allClassProbabilities: { disease: string; probability: number }[];
  contributingFactors: ContributingFactor[];
} {
  const model = globalModelResult.model;
  const rawVector = encodePatientInput(input, model.symptomVocabulary);
  const { probs } = predictWithGlobalModel(model, rawVector);

  let bestIdx = 0;
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[bestIdx]) bestIdx = i;
  }

  const predictedDisease = model.classes[bestIdx];
  const isNormal = predictedDisease.toLowerCase() === 'normal';

  const allClassProbabilities = model.classes
    .map((disease, idx) => ({
      disease,
      probability: Number((probs[idx] * 100).toFixed(1)),
    }))
    .sort((a, b) => b.probability - a.probability);

  const contributingFactors = computeInputFeatureContributions(
    model,
    rawVector,
    bestIdx,
    input
  );

  return {
    rawVector,
    predictedDisease,
    isNormal,
    predictedClassIdx: bestIdx,
    allClassProbabilities,
    contributingFactors,
  };
}

// Agent 5: Risk Assessment Agent
export function runRiskAssessmentAgent(
  predictedDisease: string,
  isNormal: boolean,
  allClassProbabilities: { disease: string; probability: number }[]
): {
  confidencePercentage: number;
  riskPercentage: number;
  riskCategory: RiskCategory;
  uncertaintyNote: string | null;
} {
  const topEntry = allClassProbabilities[0];
  const secondEntry = allClassProbabilities[1];
  const confidencePercentage = topEntry ? topEntry.probability : 0;

  // Calibrated probability-based risk:
  // If a specific disease is predicted, the model's calibrated softmax probability for that disease represents the estimated disease probability.
  // If Normal is predicted, the residual non-normal probability (100 - P(Normal)) represents estimated residual disease probability.
  const normalEntry = allClassProbabilities.find(
    (item) => item.disease.toLowerCase() === 'normal'
  );
  const nonNormalProb = normalEntry
    ? Number((100 - normalEntry.probability).toFixed(1))
    : confidencePercentage;

  const riskPercentage = isNormal ? nonNormalProb : confidencePercentage;

  let riskCategory: RiskCategory = 'Low Risk';
  if (riskPercentage >= 70) {
    riskCategory = 'High Risk';
  } else if (riskPercentage >= 40) {
    riskCategory = 'Moderate Risk';
  } else {
    riskCategory = 'Low Risk';
  }

  let uncertaintyNote: string | null = null;
  if (secondEntry && topEntry && topEntry.probability - secondEntry.probability < 12) {
    uncertaintyNote = `Model probability is closely divided between ${topEntry.disease} (${topEntry.probability}%) and ${secondEntry.disease} (${secondEntry.probability}%). Clinical evaluation is recommended to differentiate these findings.`;
  } else if (confidencePercentage < 50) {
    uncertaintyNote =
      'Model confidence is below 50%, indicating mixed or borderline clinical indicators. Please consult a General Physician for clinical evaluation.';
  }

  return {
    confidencePercentage,
    riskPercentage,
    riskCategory,
    uncertaintyNote,
  };
}

// Agent 6: Doctor Recommendation Agent
export function runDoctorRecommendationAgent(
  predictedDisease: string,
  isNormal: boolean,
  uncertaintyNote: string | null,
  input: PatientInput
): {
  recommendedSpecialist: string;
  specialistReason: string;
  recommendations: string[];
  emergencyWarning: string | null;
} {
  // If model is uncertain or low-confidence on a non-normal prediction, safely recommend General Physician
  const useGeneralDueToUncertainty =
    !isNormal && uncertaintyNote !== null && input.selectedSymptoms.length === 0;

  const mappingKey = useGeneralDueToUncertainty
    ? 'Normal'
    : SPECIALIST_MAPPING[predictedDisease]
      ? predictedDisease
      : 'Normal';

  const mapping = SPECIALIST_MAPPING[mappingKey] ?? SPECIALIST_MAPPING.Normal;

  const baseRecs =
    HEALTH_RECOMMENDATIONS[predictedDisease] ?? HEALTH_RECOMMENDATIONS.Normal;

  const tailoredRecs = [...baseRecs];
  if (input.smoking === 'Yes' && !tailoredRecs.some((r) => r.toLowerCase().includes('smok'))) {
    tailoredRecs.push(
      'Consider structured smoking cessation support, as tobacco use increases cardiovascular and respiratory strain.'
    );
  }
  if (
    input.physicalActivity === 'Low' &&
    !tailoredRecs.some((r) => r.toLowerCase().includes('exercise') || r.toLowerCase().includes('activity'))
  ) {
    tailoredRecs.push(
      'Gradually increase daily physical activity (such as 20–30 minutes of walking) after discussing safe intensity with a doctor.'
    );
  }
  if (input.daysSuffering >= 14) {
    tailoredRecs.push(
      `Because symptoms or concerns have persisted for ${input.daysSuffering} days, schedule an in-person clinical visit promptly rather than delaying care.`
    );
  }

  // Emergency warning symptom detection
  const lowerSymptoms = new Set(input.selectedSymptoms.map((s) => s.toLowerCase()));
  const extraLower = input.additionalSymptoms.toLowerCase();
  const hasChestPain = lowerSymptoms.has('chest pain') || extraLower.includes('chest pain');
  const hasBreathlessness =
    lowerSymptoms.has('shortness of breath') ||
    extraLower.includes('breath') ||
    extraLower.includes('breathing');

  let emergencyWarning: string | null = null;
  if (hasChestPain && hasBreathlessness) {
    emergencyWarning =
      'URGENT WARNING: You reported both Chest Pain and Shortness of Breath. Seek immediate emergency medical attention or call emergency services right away.';
  } else if (hasChestPain && (input.bloodPressure >= 160 || input.heartRate >= 115)) {
    emergencyWarning =
      'URGENT WARNING: Chest Pain combined with severely elevated blood pressure or heart rate requires immediate emergency medical evaluation.';
  } else if (hasBreathlessness && input.daysSuffering >= 7) {
    emergencyWarning =
      'CLINICAL CAUTION: Persistent shortness of breath requires prompt urgent medical assessment. If breathing difficulty is severe or sudden, seek emergency care immediately.';
  } else if (hasChestPain || hasBreathlessness) {
    emergencyWarning =
      'MEDICAL CAUTION: If chest pain or breathing difficulty is severe, sudden, radiating, or worsening, seek immediate emergency medical attention.';
  }

  return {
    recommendedSpecialist: mapping.specialist,
    specialistReason: mapping.reason,
    recommendations: tailoredRecs,
    emergencyWarning,
  };
}

export function generateFullPatientPrediction(
  globalModelResult: FederatedGlobalModelResult,
  input: PatientInput
): PredictionReport {
  const pred = runPredictionAgent(globalModelResult, input);
  const risk = runRiskAssessmentAgent(
    pred.predictedDisease,
    pred.isNormal,
    pred.allClassProbabilities
  );
  const doc = runDoctorRecommendationAgent(
    pred.predictedDisease,
    pred.isNormal,
    risk.uncertaintyNote,
    input
  );

  return {
    id: `RPT-${Date.now()}-${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')}`,
    generatedAt: new Date().toISOString(),
    patientInput: input,
    predictedDisease: pred.predictedDisease,
    isNormal: pred.isNormal,
    confidencePercentage: risk.confidencePercentage,
    riskPercentage: risk.riskPercentage,
    riskCategory: risk.riskCategory,
    allClassProbabilities: pred.allClassProbabilities,
    contributingFactors: pred.contributingFactors,
    recommendedSpecialist: doc.recommendedSpecialist,
    specialistReason: doc.specialistReason,
    recommendations: doc.recommendations,
    emergencyWarning: doc.emergencyWarning,
    uncertaintyNote: risk.uncertaintyNote,
  };
}
