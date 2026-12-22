import * as XLSX from 'xlsx';
import { REQUIRED_COLUMNS, SYMPTOM_OPTIONS } from './constants';
import {
  ActivityLevel,
  DatasetValidationResult,
  GenderType,
  PatientInput,
  PatientRecord,
  PreprocessingSummary,
  YesNoType,
} from './types';

function parseBloodPressure(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val > 40 && val < 300 ? Math.round(val) : null;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    if (trimmed.includes('/')) {
      const sys = Number(trimmed.split('/')[0].trim());
      return Number.isFinite(sys) && sys > 40 && sys < 300 ? Math.round(sys) : null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed > 40 && parsed < 300 ? Math.round(parsed) : null;
  }
  return null;
}

function parseNumeric(val: unknown, min: number, max: number): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val >= min && val <= max ? val : null;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) && n >= min && n <= max ? n : null;
  }
  return null;
}

function normalizeGender(val: unknown): GenderType | null {
  if (typeof val !== 'string') return null;
  const low = val.trim().toLowerCase();
  if (low === 'male' || low === 'm') return 'Male';
  if (low === 'female' || low === 'f') return 'Female';
  return null;
}

function normalizeYesNo(val: unknown): YesNoType | null {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') return val === 1 ? 'Yes' : val === 0 ? 'No' : null;
  if (typeof val !== 'string') return null;
  const low = val.trim().toLowerCase();
  if (low === 'yes' || low === 'y' || low === 'true' || low === '1') return 'Yes';
  if (low === 'no' || low === 'n' || low === 'false' || low === '0') return 'No';
  return null;
}

function normalizeActivity(val: unknown): ActivityLevel | null {
  if (typeof val !== 'string') return null;
  const low = val.trim().toLowerCase();
  if (low === 'low') return 'Low';
  if (low === 'moderate' || low === 'medium') return 'Moderate';
  if (low === 'high') return 'High';
  return null;
}

function median(values: number[], fallback: number): number {
  if (values.length === 0) return fallback;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function mode<T extends string>(values: T[], fallback: T): T {
  if (values.length === 0) return fallback;
  const counts = new Map<T, number>();
  for (const v of values) {
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  let best = fallback;
  let bestCount = -1;
  for (const [k, c] of counts.entries()) {
    if (c > bestCount) {
      best = k;
      bestCount = c;
    }
  }
  return best;
}

export function parseAndValidateHospitalExcel(buffer: ArrayBuffer): DatasetValidationResult {
  try {
    const workbook = XLSX.read(buffer, { type: 'array' });
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return { valid: false, error: 'The uploaded Excel file does not contain any worksheets.' };
    }

    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, {
      header: 1,
      defval: '',
      blankrows: false,
    });

    if (!rawMatrix || rawMatrix.length < 2) {
      return {
        valid: false,
        error: 'The uploaded worksheet is empty or missing patient data rows.',
      };
    }

    const rawHeaders = (rawMatrix[0] as unknown[]).map((h) => String(h ?? '').trim());
    const missingColumns = REQUIRED_COLUMNS.filter((col) => !rawHeaders.includes(col));

    if (missingColumns.length > 0) {
      return {
        valid: false,
        missingColumns: [...missingColumns],
        error: `Missing required columns: ${missingColumns.join(', ')}`,
      };
    }

    const colIndex = new Map<string, number>();
    REQUIRED_COLUMNS.forEach((col) => {
      colIndex.set(col, rawHeaders.indexOf(col));
    });

    const dataRows = rawMatrix.slice(1);
    const rawRowCount = dataRows.length;

    // First pass: collect valid non-missing values to compute local imputation medians/modes
    const ages: number[] = [];
    const bps: number[] = [];
    const sugars: number[] = [];
    const chols: number[] = [];
    const hrs: number[] = [];
    const bmis: number[] = [];
    const genders: GenderType[] = [];
    const smokings: YesNoType[] = [];
    const alcohols: YesNoType[] = [];
    const families: YesNoType[] = [];
    const activities: ActivityLevel[] = [];

    for (const row of dataRows) {
      if (!Array.isArray(row)) continue;
      const age = parseNumeric(row[colIndex.get('Age')!], 1, 100);
      if (age !== null) ages.push(Math.round(age));

      const bp = parseBloodPressure(row[colIndex.get('BloodPressure')!]);
      if (bp !== null) bps.push(bp);

      const sugar = parseNumeric(row[colIndex.get('SugarLevel')!], 30, 600);
      if (sugar !== null) sugars.push(sugar);

      const chol = parseNumeric(row[colIndex.get('Cholesterol')!], 60, 600);
      if (chol !== null) chols.push(chol);

      const hr = parseNumeric(row[colIndex.get('HeartRate')!], 30, 220);
      if (hr !== null) hrs.push(hr);

      const bmi = parseNumeric(row[colIndex.get('BMI')!], 10, 70);
      if (bmi !== null) bmis.push(bmi);

      const g = normalizeGender(row[colIndex.get('Gender')!]);
      if (g !== null) genders.push(g);

      const sm = normalizeYesNo(row[colIndex.get('Smoking')!]);
      if (sm !== null) smokings.push(sm);

      const al = normalizeYesNo(row[colIndex.get('AlcoholConsumption')!]);
      if (al !== null) alcohols.push(al);

      const fh = normalizeYesNo(row[colIndex.get('FamilyHistory')!]);
      if (fh !== null) families.push(fh);

      const act = normalizeActivity(row[colIndex.get('PhysicalActivity')!]);
      if (act !== null) activities.push(act);
    }

    const medAge = Math.round(median(ages, 45));
    const medBp = Math.round(median(bps, 120));
    const medSugar = Math.round(median(sugars, 105));
    const medChol = Math.round(median(chols, 195));
    const medHr = Math.round(median(hrs, 78));
    const medBmi = Number(median(bmis, 25.0).toFixed(1));
    const modeGender = mode(genders, 'Male');
    const modeSmoking = mode(smokings, 'No');
    const modeAlcohol = mode(alcohols, 'No');
    const modeFamily = mode(families, 'No');
    const modeActivity = mode(activities, 'Moderate');

    let missingValuesImputed = 0;
    let duplicatesRemoved = 0;
    const seen = new Set<string>();
    const cleaned: PatientRecord[] = [];
    const diseaseDistribution: Record<string, number> = {};

    for (const row of dataRows) {
      if (!Array.isArray(row)) continue;
      const rawDisease = String(row[colIndex.get('Disease')!] ?? '').trim();
      if (!rawDisease) {
        missingValuesImputed++;
        continue;
      }

      const ageParsed = parseNumeric(row[colIndex.get('Age')!], 1, 100);
      if (ageParsed === null) missingValuesImputed++;
      const Age = ageParsed !== null ? Math.round(ageParsed) : medAge;

      const genderParsed = normalizeGender(row[colIndex.get('Gender')!]);
      if (genderParsed === null) missingValuesImputed++;
      const Gender = genderParsed ?? modeGender;

      const bpParsed = parseBloodPressure(row[colIndex.get('BloodPressure')!]);
      if (bpParsed === null) missingValuesImputed++;
      const BloodPressure = bpParsed ?? medBp;

      const sugarParsed = parseNumeric(row[colIndex.get('SugarLevel')!], 30, 600);
      if (sugarParsed === null) missingValuesImputed++;
      const SugarLevel = sugarParsed !== null ? Math.round(sugarParsed) : medSugar;

      const cholParsed = parseNumeric(row[colIndex.get('Cholesterol')!], 60, 600);
      if (cholParsed === null) missingValuesImputed++;
      const Cholesterol = cholParsed !== null ? Math.round(cholParsed) : medChol;

      const hrParsed = parseNumeric(row[colIndex.get('HeartRate')!], 30, 220);
      if (hrParsed === null) missingValuesImputed++;
      const HeartRate = hrParsed !== null ? Math.round(hrParsed) : medHr;

      const bmiParsed = parseNumeric(row[colIndex.get('BMI')!], 10, 70);
      if (bmiParsed === null) missingValuesImputed++;
      const BMI = bmiParsed !== null ? Number(bmiParsed.toFixed(1)) : medBmi;

      const smokingParsed = normalizeYesNo(row[colIndex.get('Smoking')!]);
      if (smokingParsed === null) missingValuesImputed++;
      const Smoking = smokingParsed ?? modeSmoking;

      const alcoholParsed = normalizeYesNo(row[colIndex.get('AlcoholConsumption')!]);
      if (alcoholParsed === null) missingValuesImputed++;
      const AlcoholConsumption = alcoholParsed ?? modeAlcohol;

      const familyParsed = normalizeYesNo(row[colIndex.get('FamilyHistory')!]);
      if (familyParsed === null) missingValuesImputed++;
      const FamilyHistory = familyParsed ?? modeFamily;

      const activityParsed = normalizeActivity(row[colIndex.get('PhysicalActivity')!]);
      if (activityParsed === null) missingValuesImputed++;
      const PhysicalActivity = activityParsed ?? modeActivity;

      const rawSymptoms = String(row[colIndex.get('Symptoms')!] ?? '').trim();
      const Symptoms = rawSymptoms || 'None';

      const sig = `${Age}|${Gender}|${BloodPressure}|${SugarLevel}|${Cholesterol}|${HeartRate}|${BMI}|${Smoking}|${AlcoholConsumption}|${FamilyHistory}|${PhysicalActivity}|${Symptoms}|${rawDisease}`;
      if (seen.has(sig)) {
        duplicatesRemoved++;
        continue;
      }
      seen.add(sig);

      diseaseDistribution[rawDisease] = (diseaseDistribution[rawDisease] || 0) + 1;
      cleaned.push({
        Age,
        Gender,
        BloodPressure,
        SugarLevel,
        Cholesterol,
        HeartRate,
        BMI,
        Smoking,
        AlcoholConsumption,
        FamilyHistory,
        PhysicalActivity,
        Symptoms,
        Disease: rawDisease,
      });
    }

    if (cleaned.length < 50) {
      return {
        valid: false,
        error: `Dataset contains too few valid patient records (${cleaned.length}). Please upload a valid hospital dataset.`,
      };
    }

    const preprocessing: PreprocessingSummary = {
      rawRowCount,
      cleanedRowCount: cleaned.length,
      duplicatesRemoved,
      missingValuesImputed,
      columnsValidated: [...REQUIRED_COLUMNS],
      diseaseDistribution,
    };

    return {
      valid: true,
      records: cleaned,
      preprocessing,
    };
  } catch (err) {
    return {
      valid: false,
      error:
        err instanceof Error
          ? `Unable to read Excel file: ${err.message}`
          : 'Unable to parse the uploaded Excel file. Ensure it is a valid .xlsx or .xls workbook.',
    };
  }
}

export function getSymptomVocabulary(): string[] {
  return [...SYMPTOM_OPTIONS];
}

export function buildFeatureNames(symptomVocab: string[]): string[] {
  return [
    'Age',
    'Gender (Male=1)',
    'BloodPressure',
    'SugarLevel',
    'Cholesterol',
    'HeartRate',
    'BMI',
    'Smoking',
    'AlcoholConsumption',
    'FamilyHistory',
    'PhysicalActivity',
    'SymptomCount',
    ...symptomVocab.map((s) => `Symptom: ${s}`),
  ];
}

export function parseSymptomTokens(symptomsText: string): Set<string> {
  const tokens = new Set<string>();
  if (!symptomsText) return tokens;
  const parts = symptomsText
    .split(/[,;|]+/)
    .map((p) => p.trim().toLowerCase())
    .filter((p) => p && p !== 'none' && p !== 'nil' && p !== 'na');
  for (const part of parts) {
    tokens.add(part);
  }
  return tokens;
}

export function encodePatientRecord(record: PatientRecord, symptomVocab: string[]): number[] {
  const tokens = parseSymptomTokens(record.Symptoms);
  const activityNum =
    record.PhysicalActivity === 'High' ? 2 : record.PhysicalActivity === 'Moderate' ? 1 : 0;

  const symptomFlags = symptomVocab.map((sym) => {
    const low = sym.toLowerCase();
    for (const tok of tokens) {
      if (tok === low || tok.includes(low) || low.includes(tok)) {
        return 1;
      }
    }
    return 0;
  });

  const symptomCount = symptomFlags.reduce<number>((sum, val) => sum + val, 0);

  return [
    record.Age,
    record.Gender === 'Male' ? 1 : 0,
    record.BloodPressure,
    record.SugarLevel,
    record.Cholesterol,
    record.HeartRate,
    record.BMI,
    record.Smoking === 'Yes' ? 1 : 0,
    record.AlcoholConsumption === 'Yes' ? 1 : 0,
    record.FamilyHistory === 'Yes' ? 1 : 0,
    activityNum,
    symptomCount,
    ...symptomFlags,
  ];
}

export function encodePatientInput(input: PatientInput, symptomVocab: string[]): number[] {
  const combinedSymptoms = [
    ...input.selectedSymptoms,
    ...(input.additionalSymptoms
      ? input.additionalSymptoms
          .split(/[,;|]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : []),
  ].join(', ');

  const record: PatientRecord = {
    Age: input.age,
    Gender: input.gender,
    BloodPressure: input.bloodPressure,
    SugarLevel: input.sugarLevel,
    Cholesterol: input.cholesterol,
    HeartRate: input.heartRate,
    BMI: input.bmi,
    Smoking: input.smoking,
    AlcoholConsumption: input.alcoholConsumption,
    FamilyHistory: input.familyHistory,
    PhysicalActivity: input.physicalActivity,
    Symptoms: combinedSymptoms || 'None',
    Disease: '',
  };

  return encodePatientRecord(record, symptomVocab);
}
