export type GenderType = 'Male' | 'Female';
export type YesNoType = 'Yes' | 'No';
export type ActivityLevel = 'Low' | 'Moderate' | 'High';

export type NavSection =
  | 'dashboard'
  | 'upload'
  | 'train'
  | 'accuracy'
  | 'federated'
  | 'analytics'
  | 'predict'
  | 'reports'
  | 'about';

export interface HospitalDefinition {
  id: string;
  name: string;
  shortName: string;
  fileName: string;
  specialtyFocus: string;
  location: string;
}

export interface PatientRecord {
  Age: number;
  Gender: GenderType;
  BloodPressure: number;
  SugarLevel: number;
  Cholesterol: number;
  HeartRate: number;
  BMI: number;
  Smoking: YesNoType;
  AlcoholConsumption: YesNoType;
  FamilyHistory: YesNoType;
  PhysicalActivity: ActivityLevel;
  Symptoms: string;
  Disease: string;
}

export interface PreprocessingSummary {
  rawRowCount: number;
  cleanedRowCount: number;
  duplicatesRemoved: number;
  missingValuesImputed: number;
  columnsValidated: string[];
  diseaseDistribution: Record<string, number>;
}

export interface UploadedHospitalDataset {
  hospitalId: string;
  hospitalName: string;
  fileName: string;
  uploadedAt: string;
  records: PatientRecord[];
  preprocessing: PreprocessingSummary;
}

export interface DatasetValidationResult {
  valid: boolean;
  error?: string;
  missingColumns?: string[];
  records?: PatientRecord[];
  preprocessing?: PreprocessingSummary;
}

export interface ClassMetrics {
  label: string;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface LocalModelResult {
  hospitalId: string;
  hospitalName: string;
  algorithm: string;
  trainSamples: number;
  localTestSamples: number;
  commonTestSamples: number;
  localTestAccuracy: number;
  commonTestAccuracy: number;
  macroF1: number;
  classMetrics: ClassMetrics[];
  featureImportances: { feature: string; importance: number }[];
  trainingDurationMs: number;
}

export interface FederatedRoundMetric {
  round: number;
  globalAccuracy: number;
  globalLoss: number;
  participatingHospitals: number;
  localAvgAccuracy: number;
}

export interface FeatureScaler {
  featureNames: string[];
  means: number[];
  stds: number[];
}

export interface SerializedMLP {
  inputDim: number;
  hiddenDim: number;
  outputDim: number;
  classes: string[];
  w1: number[];
  b1: number[];
  w2: number[];
  b2: number[];
  scaler: FeatureScaler;
  symptomVocabulary: string[];
}

export interface FederatedGlobalModelResult {
  algorithm: string;
  rounds: number;
  localEpochsPerRound: number;
  participatingHospitals: number;
  totalTrainingSamples: number;
  commonTestSamples: number;
  globalAccuracy: number;
  macroF1: number;
  classMetrics: ClassMetrics[];
  roundHistory: FederatedRoundMetric[];
  model: SerializedMLP;
  trainedAt: string;
}

export interface AgentActivityLog {
  id: string;
  agentName: string;
  action: string;
  detail: string;
  timestamp: string;
  status: 'completed' | 'running' | 'pending';
}

export interface HospitalAnalyticsItem {
  hospitalId: string;
  hospitalName: string;
  totalPatients: number;
  maleCount: number;
  femaleCount: number;
  avgAge: number;
  avgBloodPressure: number;
  avgSugarLevel: number;
  avgCholesterol: number;
  avgBMI: number;
  diseaseCounts: Record<string, number>;
}

export interface DistributionBucket {
  label: string;
  count: number;
  percentage: number;
}

export interface DatasetAnalyticsSummary {
  totalPatients: number;
  totalHospitals: number;
  totalDiseaseCategories: number;
  diseaseCategories: string[];
  maleCount: number;
  femaleCount: number;
  malePercentage: number;
  femalePercentage: number;
  diseaseDistribution: DistributionBucket[];
  hospitalBreakdown: HospitalAnalyticsItem[];
  ageGroups: DistributionBucket[];
  bloodPressureRanges: DistributionBucket[];
  sugarRanges: DistributionBucket[];
  cholesterolRanges: DistributionBucket[];
  bmiCategories: DistributionBucket[];
  smokingBreakdown: DistributionBucket[];
  alcoholBreakdown: DistributionBucket[];
  familyHistoryBreakdown: DistributionBucket[];
  physicalActivityBreakdown: DistributionBucket[];
}

export interface PatientInput {
  age: number;
  gender: GenderType;
  bloodPressure: number;
  sugarLevel: number;
  cholesterol: number;
  heartRate: number;
  bmi: number;
  smoking: YesNoType;
  alcoholConsumption: YesNoType;
  familyHistory: YesNoType;
  physicalActivity: ActivityLevel;
  selectedSymptoms: string[];
  additionalSymptoms: string;
  daysSuffering: number;
}

export interface ContributingFactor {
  feature: string;
  patientValue: string;
  impactScore: number;
  direction: 'elevated' | 'protective' | 'symptom';
}

export type RiskCategory = 'Low Risk' | 'Moderate Risk' | 'High Risk';

export interface PredictionReport {
  id: string;
  generatedAt: string;
  patientInput: PatientInput;
  predictedDisease: string;
  isNormal: boolean;
  confidencePercentage: number;
  riskPercentage: number;
  riskCategory: RiskCategory;
  allClassProbabilities: { disease: string; probability: number }[];
  contributingFactors: ContributingFactor[];
  recommendedSpecialist: string;
  specialistReason: string;
  recommendations: string[];
  emergencyWarning: string | null;
  uncertaintyNote: string | null;
}
