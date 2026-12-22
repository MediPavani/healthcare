import { HospitalDefinition } from './types';

export const HOSPITALS: HospitalDefinition[] = [
  {
    id: 'city-care',
    name: 'City Care Hospital',
    shortName: 'City Care',
    fileName: 'City_Care_Hospital.xlsx',
    specialtyFocus: 'Cardiology & Hypertension Cohort',
    location: 'Metro Central Campus',
  },
  {
    id: 'sunrise-multispeciality',
    name: 'Sunrise Multispeciality Hospital',
    shortName: 'Sunrise Multispeciality',
    fileName: 'Sunrise_Multispeciality_Hospital.xlsx',
    specialtyFocus: 'Endocrinology & Metabolic Care',
    location: 'Eastside Medical District',
  },
  {
    id: 'green-life',
    name: 'Green Life Hospital',
    shortName: 'Green Life',
    fileName: 'Green_Life_Hospital.xlsx',
    specialtyFocus: 'Pulmonology & Respiratory Health',
    location: 'North Valley Wing',
  },
  {
    id: 'apollo-community',
    name: 'Apollo Community Hospital',
    shortName: 'Apollo Community',
    fileName: 'Apollo_Community_Hospital.xlsx',
    specialtyFocus: 'Nephrology & Chronic Care',
    location: 'South Community Center',
  },
  {
    id: 'global-health',
    name: 'Global Health Hospital',
    shortName: 'Global Health',
    fileName: 'Global_Health_Hospital.xlsx',
    specialtyFocus: 'Preventive & General Medicine',
    location: 'Westgate Clinical Hub',
  },
];

export const REQUIRED_COLUMNS = [
  'Age',
  'Gender',
  'BloodPressure',
  'SugarLevel',
  'Cholesterol',
  'HeartRate',
  'BMI',
  'Smoking',
  'AlcoholConsumption',
  'FamilyHistory',
  'PhysicalActivity',
  'Symptoms',
  'Disease',
] as const;

export const EXPECTED_RECORDS_PER_HOSPITAL = 2000;

export const SUPPORTED_DISEASES = [
  'Normal',
  'Diabetes',
  'Heart Disease',
  'Hypertension',
  'Respiratory Disease',
  'Kidney Disease',
] as const;

export const SYMPTOM_OPTIONS = [
  'Chest Pain',
  'Headache',
  'Fever',
  'Cough',
  'Shortness of Breath',
  'Fatigue',
  'Dizziness',
  'Excessive Thirst',
  'Frequent Urination',
  'Joint Pain',
  'Stomach Pain',
  'Nausea',
  'Blurred Vision',
  'Weakness',
  'Swelling',
  'Back Pain',
] as const;

export const SPECIALIST_MAPPING: Record<
  string,
  { specialist: string; reason: string }
> = {
  'Heart Disease': {
    specialist: 'Cardiologist',
    reason:
      'Cardiovascular indicators such as elevated cholesterol, chest discomfort, blood pressure strain, or heart rate patterns warrant specialized cardiac assessment.',
  },
  Diabetes: {
    specialist: 'Endocrinologist / Diabetologist',
    reason:
      'Elevated blood sugar levels alongside metabolic risk factors and glycemic symptoms require targeted endocrine and blood glucose evaluation.',
  },
  Hypertension: {
    specialist: 'General Physician / Cardiologist',
    reason:
      'Persistent elevated blood pressure readings and vascular strain indicators should be evaluated for blood pressure management and cardiovascular protection.',
  },
  'Respiratory Disease': {
    specialist: 'Pulmonologist',
    reason:
      'Respiratory symptoms such as shortness of breath, cough, or reduced respiratory resilience are best evaluated by a lung and airway specialist.',
  },
  'Kidney Disease': {
    specialist: 'Nephrologist',
    reason:
      'Renal risk indicators including swelling, back pain, urinary changes, and hypertensive/metabolic load require kidney function evaluation.',
  },
  'Neurological Disease': {
    specialist: 'Neurologist',
    reason:
      'Neurological symptom patterns such as recurrent dizziness, headaches, or visual changes benefit from specialist neurological screening.',
  },
  'Skin Disease': {
    specialist: 'Dermatologist',
    reason:
      'Dermatological conditions require targeted skin and tissue evaluation by a dermatologist.',
  },
  'Bone and Joint Disease': {
    specialist: 'Orthopedic Specialist',
    reason:
      'Musculoskeletal complaints and joint pain patterns are best assessed by an orthopedic specialist.',
  },
  'Digestive Disease': {
    specialist: 'Gastroenterologist',
    reason:
      'Abdominal discomfort, nausea, and digestive symptom patterns require gastrointestinal assessment.',
  },
  'Eye Disease': {
    specialist: 'Ophthalmologist',
    reason:
      'Visual changes and ocular symptoms warrant a comprehensive eye examination.',
  },
  Normal: {
    specialist: 'General Physician',
    reason:
      'The model did not identify a specific disease category. A General Physician can review any ongoing symptoms and perform routine preventive screening.',
  },
};

export const HEALTH_RECOMMENDATIONS: Record<string, string[]> = {
  Diabetes: [
    'Monitor fasting and post-meal blood sugar levels regularly and keep a log for your doctor.',
    'Follow a balanced, fiber-rich diet with controlled refined carbohydrates and reduced added sugars.',
    'Engage in regular, moderate physical activity such as brisk walking for at least 30 minutes most days.',
    'Stay well hydrated with water and avoid sugar-sweetened beverages.',
    'Consult an Endocrinologist or Diabetologist for confirmatory HbA1c and clinical evaluation.',
  ],
  'Heart Disease': [
    'Monitor blood pressure, resting heart rate, and lipid/cholesterol levels regularly.',
    'Avoid smoking and limit exposure to secondhand smoke and excessive alcohol.',
    'Follow a heart-healthy diet low in saturated fats, trans fats, and excess sodium.',
    'Maintain safe, physician-approved physical activity and manage stress effectively.',
    'Consult a Cardiologist promptly for diagnostic testing such as ECG or echocardiogram.',
  ],
  Hypertension: [
    'Monitor blood pressure at consistent times each day and record readings.',
    'Reduce excess dietary salt (sodium) and processed food intake.',
    'Exercise regularly and work toward maintaining a healthy body weight (BMI).',
    'Limit alcohol consumption, avoid tobacco, and prioritize consistent sleep.',
    'Consult a General Physician or Cardiologist for blood pressure evaluation.',
  ],
  'Respiratory Disease': [
    'Avoid dust, air pollution, chemical fumes, and smoke exposure.',
    'Avoid smoking and vaping completely to protect airway function.',
    'Practice gentle breathing exercises and stay hydrated to support airway comfort.',
    'Seek prompt medical evaluation if cough or breathlessness persists or worsens.',
    'Consult a Pulmonologist for lung function testing when appropriate.',
  ],
  'Kidney Disease': [
    'Monitor blood pressure and blood sugar closely, as both strongly impact kidney health.',
    'Follow balanced hydration guidance and avoid excessive salt or unnecessary over-the-counter NSAIDs.',
    'Maintain a balanced diet appropriate for renal wellness and avoid tobacco.',
    'Schedule routine kidney function blood and urine tests (creatinine, eGFR, urinalysis).',
    'Consult a Nephrologist for specialized renal assessment.',
  ],
  Normal: [
    'Maintain a balanced lifestyle with whole foods, vegetables, fruits, and lean proteins.',
    'Exercise regularly (aiming for at least 150 minutes of moderate activity per week).',
    'Drink sufficient water throughout the day and prioritize 7–8 hours of quality sleep.',
    'Schedule periodic preventive health check-ups to track blood pressure, sugar, and cholesterol.',
    'Consult a General Physician if any symptoms persist, worsen, or feel unusual.',
  ],
};

export const MULTI_AGENT_ROLES = [
  {
    name: 'Data Preprocessing Agent',
    responsibility:
      'Parses hospital Excel files, validates the 13 required columns, removes duplicates, imputes missing values, and encodes clinical & symptom features.',
  },
  {
    name: 'Training Agent',
    responsibility:
      'Trains individual Random Forest classifiers locally on each hospital training split and computes actual local and held-out accuracies.',
  },
  {
    name: 'Aggregation Agent',
    responsibility:
      'Executes multi-round Federated Averaging (FedAvg) across permitted hospital model weights without transferring raw patient records.',
  },
  {
    name: 'Prediction Agent',
    responsibility:
      'Applies identical federated preprocessing to new patient inputs and computes disease class probabilities via the aggregated global model.',
  },
  {
    name: 'Risk Assessment Agent',
    responsibility:
      'Translates calibrated prediction probabilities into Low, Moderate, or High risk tiers with feature attribution explanations.',
  },
  {
    name: 'Doctor Recommendation Agent',
    responsibility:
      'Maps predicted conditions to clinical specialists, detects emergency warning signs, and tailors safe lifestyle guidance.',
  },
  {
    name: 'Analytics Agent',
    responsibility:
      'Computes live demographic, disease prevalence, hospital comparison, and clinical parameter statistics from uploaded Excel datasets.',
  },
] as const;
