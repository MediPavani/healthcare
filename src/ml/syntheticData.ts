import { HOSPITALS } from './constants';
import { ActivityLevel, GenderType, PatientRecord, YesNoType } from './types';

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function normalSample(rng: () => number, mean: number, std: number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return mean + z * std;
}

function pickWeighted<T>(rng: () => number, items: { value: T; weight: number }[]): T {
  const total = items.reduce((acc, item) => acc + item.weight, 0);
  let r = rng() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

function pickSymptoms(
  rng: () => number,
  primaryPool: string[],
  secondaryPool: string[],
  minPrimary: number,
  maxPrimary: number,
  secondaryProb: number
): string {
  const chosen = new Set<string>();
  const count = randInt(rng, minPrimary, maxPrimary);
  const shuffledPrimary = [...primaryPool].sort(() => rng() - 0.5);
  for (let i = 0; i < Math.min(count, shuffledPrimary.length); i++) {
    chosen.add(shuffledPrimary[i]);
  }
  for (const sym of secondaryPool) {
    if (rng() < secondaryProb && chosen.size < 4) {
      chosen.add(sym);
    }
  }
  if (chosen.size === 0) {
    return 'None';
  }
  return Array.from(chosen).join(', ');
}

interface HospitalCohortProfile {
  seed: number;
  maleProb: number;
  ageShift: number;
  // Non-IID hospital distributions summing to 2,000 records each
  diseaseCounts: Record<string, number>;
}

const HOSPITAL_PROFILES: Record<string, HospitalCohortProfile> = {
  'city-care': {
    seed: 104729,
    maleProb: 0.56,
    ageShift: 4,
    // Specialty: Cardiology & Hypertension
    diseaseCounts: {
      'Heart Disease': 680,
      Hypertension: 560,
      Normal: 420,
      Diabetes: 130,
      'Respiratory Disease': 110,
      'Kidney Disease': 100,
    },
  },
  'sunrise-multispeciality': {
    seed: 224737,
    maleProb: 0.49,
    ageShift: 2,
    // Specialty: Endocrinology & Diabetes
    diseaseCounts: {
      Diabetes: 720,
      Normal: 440,
      Hypertension: 320,
      'Kidney Disease': 220,
      'Heart Disease': 170,
      'Respiratory Disease': 130,
    },
  },
  'green-life': {
    seed: 350377,
    maleProb: 0.51,
    ageShift: -4,
    // Specialty: Pulmonology & Respiratory Care
    diseaseCounts: {
      'Respiratory Disease': 720,
      Normal: 560,
      Hypertension: 260,
      Diabetes: 170,
      'Heart Disease': 160,
      'Kidney Disease': 130,
    },
  },
  'apollo-community': {
    seed: 479909,
    maleProb: 0.53,
    ageShift: 5,
    // Specialty: Nephrology & Chronic Kidney Care
    diseaseCounts: {
      'Kidney Disease': 680,
      Hypertension: 460,
      Diabetes: 320,
      Normal: 280,
      'Heart Disease': 150,
      'Respiratory Disease': 110,
    },
  },
  'global-health': {
    seed: 611953,
    maleProb: 0.48,
    ageShift: -2,
    // Specialty: Preventive Medicine & Multi-Specialty
    diseaseCounts: {
      Normal: 760,
      Hypertension: 380,
      Diabetes: 280,
      'Heart Disease': 220,
      'Respiratory Disease': 190,
      'Kidney Disease': 170,
    },
  },
};

const SHARED_GENERAL_SYMPTOMS = [
  'Fatigue',
  'Weakness',
  'Headache',
  'Dizziness',
  'Nausea',
  'Joint Pain',
];

function generatePatientForDisease(
  rng: () => number,
  disease: string,
  profile: HospitalCohortProfile
): PatientRecord {
  const gender: GenderType = rng() < profile.maleProb ? 'Male' : 'Female';

  let age = 40;
  let bp = 118;
  let sugar = 95;
  let chol = 175;
  let hr = 74;
  let bmi = 23.5;
  let smokingProb = 0.15;
  let alcoholProb = 0.18;
  let familyProb = 0.25;
  let activity: ActivityLevel = 'Moderate';
  let symptoms = 'None';

  // Realistic subclinical / overlapping clinical presentations (~18%)
  const isBorderline = rng() < 0.18;

  switch (disease) {
    case 'Normal': {
      age = Math.round(clamp(normalSample(rng, 36 + profile.ageShift * 0.4, 14), 8, 86));
      bp = Math.round(clamp(normalSample(rng, isBorderline ? 129 : 115, 11), 90, 148));
      sugar = Math.round(clamp(normalSample(rng, isBorderline ? 118 : 94, 15), 68, 145));
      chol = Math.round(clamp(normalSample(rng, isBorderline ? 205 : 174, 24), 120, 245));
      hr = Math.round(clamp(normalSample(rng, 73, 10), 54, 102));
      bmi = Number(clamp(normalSample(rng, 23.4, 3.2), 16.5, 32.0).toFixed(1));
      smokingProb = 0.14;
      alcoholProb = 0.18;
      familyProb = 0.22;
      activity = pickWeighted(rng, [
        { value: 'High' as ActivityLevel, weight: 0.40 },
        { value: 'Moderate' as ActivityLevel, weight: 0.42 },
        { value: 'Low' as ActivityLevel, weight: 0.18 },
      ]);
      symptoms =
        rng() < 0.56
          ? 'None'
          : pickSymptoms(rng, SHARED_GENERAL_SYMPTOMS, ['Back Pain', 'Cough'], 1, 2, 0.15);
      break;
    }

    case 'Diabetes': {
      age = Math.round(clamp(normalSample(rng, 50 + profile.ageShift * 0.5, 13), 18, 92));
      bp = Math.round(clamp(normalSample(rng, 134, 16), 100, 178));
      sugar = Math.round(clamp(normalSample(rng, isBorderline ? 142 : 196, 38), 112, 335));
      chol = Math.round(clamp(normalSample(rng, 208, 28), 145, 295));
      hr = Math.round(clamp(normalSample(rng, 81, 11), 60, 114));
      bmi = Number(clamp(normalSample(rng, 29.8, 4.1), 20.5, 43.0).toFixed(1));
      smokingProb = 0.26;
      alcoholProb = 0.28;
      familyProb = 0.62;
      activity = pickWeighted(rng, [
        { value: 'Low' as ActivityLevel, weight: 0.54 },
        { value: 'Moderate' as ActivityLevel, weight: 0.34 },
        { value: 'High' as ActivityLevel, weight: 0.12 },
      ]);
      symptoms = pickSymptoms(
        rng,
        ['Excessive Thirst', 'Frequent Urination', 'Fatigue', 'Blurred Vision'],
        ['Weakness', 'Dizziness', 'Headache'],
        isBorderline ? 1 : 1,
        isBorderline ? 2 : 3,
        0.30
      );
      break;
    }

    case 'Heart Disease': {
      age = Math.round(clamp(normalSample(rng, 58 + profile.ageShift * 0.5, 12), 26, 96));
      bp = Math.round(clamp(normalSample(rng, 148, 17), 112, 198));
      sugar = Math.round(clamp(normalSample(rng, 126, 28), 78, 220));
      chol = Math.round(clamp(normalSample(rng, isBorderline ? 215 : 254, 32), 168, 345));
      hr = Math.round(clamp(normalSample(rng, isBorderline ? 84 : 98, 14), 64, 142));
      bmi = Number(clamp(normalSample(rng, 28.4, 3.8), 19.5, 40.5).toFixed(1));
      smokingProb = 0.52;
      alcoholProb = 0.40;
      familyProb = 0.60;
      activity = pickWeighted(rng, [
        { value: 'Low' as ActivityLevel, weight: 0.58 },
        { value: 'Moderate' as ActivityLevel, weight: 0.31 },
        { value: 'High' as ActivityLevel, weight: 0.11 },
      ]);
      symptoms = pickSymptoms(
        rng,
        ['Chest Pain', 'Shortness of Breath', 'Fatigue', 'Dizziness'],
        ['Nausea', 'Weakness', 'Headache'],
        1,
        3,
        0.28
      );
      break;
    }

    case 'Hypertension': {
      age = Math.round(clamp(normalSample(rng, 52 + profile.ageShift * 0.5, 13), 22, 94));
      bp = Math.round(clamp(normalSample(rng, isBorderline ? 136 : 158, 16), 124, 210));
      sugar = Math.round(clamp(normalSample(rng, 112, 22), 75, 185));
      chol = Math.round(clamp(normalSample(rng, 216, 28), 150, 295));
      hr = Math.round(clamp(normalSample(rng, 83, 11), 60, 118));
      bmi = Number(clamp(normalSample(rng, 27.8, 3.7), 19.5, 39.5).toFixed(1));
      smokingProb = 0.36;
      alcoholProb = 0.38;
      familyProb = 0.55;
      activity = pickWeighted(rng, [
        { value: 'Low' as ActivityLevel, weight: 0.48 },
        { value: 'Moderate' as ActivityLevel, weight: 0.37 },
        { value: 'High' as ActivityLevel, weight: 0.15 },
      ]);
      symptoms = pickSymptoms(
        rng,
        ['Headache', 'Dizziness', 'Blurred Vision', 'Fatigue'],
        ['Chest Pain', 'Weakness'],
        1,
        2,
        0.24
      );
      break;
    }

    case 'Respiratory Disease': {
      age = Math.round(clamp(normalSample(rng, 43 + profile.ageShift * 0.4, 16), 8, 90));
      bp = Math.round(clamp(normalSample(rng, 125, 14), 94, 165));
      sugar = Math.round(clamp(normalSample(rng, 102, 18), 70, 165));
      chol = Math.round(clamp(normalSample(rng, 186, 26), 130, 265));
      hr = Math.round(clamp(normalSample(rng, 90, 13), 62, 128));
      bmi = Number(clamp(normalSample(rng, 24.5, 3.8), 16.5, 35.0).toFixed(1));
      smokingProb = 0.62;
      alcoholProb = 0.25;
      familyProb = 0.34;
      activity = pickWeighted(rng, [
        { value: 'Low' as ActivityLevel, weight: 0.44 },
        { value: 'Moderate' as ActivityLevel, weight: 0.39 },
        { value: 'High' as ActivityLevel, weight: 0.17 },
      ]);
      symptoms = pickSymptoms(
        rng,
        ['Cough', 'Shortness of Breath', 'Fever', 'Fatigue'],
        ['Chest Pain', 'Headache', 'Weakness'],
        1,
        3,
        0.26
      );
      break;
    }

    case 'Kidney Disease': {
      age = Math.round(clamp(normalSample(rng, 56 + profile.ageShift * 0.5, 13), 20, 95));
      bp = Math.round(clamp(normalSample(rng, 146, 17), 112, 198));
      sugar = Math.round(clamp(normalSample(rng, 138, 34), 78, 240));
      chol = Math.round(clamp(normalSample(rng, 212, 28), 145, 295));
      hr = Math.round(clamp(normalSample(rng, 82, 11), 60, 118));
      bmi = Number(clamp(normalSample(rng, 26.6, 3.9), 18.0, 38.5).toFixed(1));
      smokingProb = 0.32;
      alcoholProb = 0.33;
      familyProb = 0.52;
      activity = pickWeighted(rng, [
        { value: 'Low' as ActivityLevel, weight: 0.54 },
        { value: 'Moderate' as ActivityLevel, weight: 0.34 },
        { value: 'High' as ActivityLevel, weight: 0.12 },
      ]);
      symptoms = pickSymptoms(
        rng,
        ['Swelling', 'Back Pain', 'Frequent Urination', 'Nausea'],
        ['Fatigue', 'Weakness', 'Dizziness'],
        1,
        3,
        0.28
      );
      break;
    }
  }

  const smoking: YesNoType = rng() < smokingProb ? 'Yes' : 'No';
  const alcohol: YesNoType = rng() < alcoholProb ? 'Yes' : 'No';
  const familyHistory: YesNoType = rng() < familyProb ? 'Yes' : 'No';

  return {
    Age: clamp(age, 1, 100),
    Gender: gender,
    BloodPressure: bp,
    SugarLevel: sugar,
    Cholesterol: chol,
    HeartRate: hr,
    BMI: bmi,
    Smoking: smoking,
    AlcoholConsumption: alcohol,
    FamilyHistory: familyHistory,
    PhysicalActivity: activity,
    Symptoms: symptoms,
    Disease: disease,
  };
}

export function generateHospitalRecords(hospitalId: string): PatientRecord[] {
  const profile = HOSPITAL_PROFILES[hospitalId];
  if (!profile) {
    throw new Error(`Unknown hospital ID: ${hospitalId}`);
  }

  const rng = createRng(profile.seed);
  const records: PatientRecord[] = [];
  const seenSignatures = new Set<string>();

  for (const [disease, count] of Object.entries(profile.diseaseCounts)) {
    let created = 0;
    while (created < count) {
      const rec = generatePatientForDisease(rng, disease, profile);
      const sig = `${rec.Age}|${rec.Gender}|${rec.BloodPressure}|${rec.SugarLevel}|${rec.Cholesterol}|${rec.HeartRate}|${rec.BMI}|${rec.Smoking}|${rec.AlcoholConsumption}|${rec.FamilyHistory}|${rec.PhysicalActivity}|${rec.Symptoms}|${rec.Disease}`;
      if (!seenSignatures.has(sig)) {
        seenSignatures.add(sig);
        records.push(rec);
        created++;
      }
    }
  }

  for (let i = records.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [records[i], records[j]] = [records[j], records[i]];
  }

  return records;
}

export function getAllHospitalDefinitions() {
  return HOSPITALS;
}
