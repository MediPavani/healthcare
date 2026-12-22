import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import { HOSPITALS, REQUIRED_COLUMNS } from '../src/ml/constants';
import { parseAndValidateHospitalExcel } from '../src/ml/dataPreprocessingAgent';
import { prepareStratifiedSplits, trainLocalHospitalModel } from '../src/ml/trainingAgent';
import { runFederatedLearning } from '../src/ml/federatedLearning';
import { runAnalyticsAgent } from '../src/ml/analyticsAgent';
import { generateFullPatientPrediction } from '../src/ml/predictionPipeline';
import { UploadedHospitalDataset } from '../src/ml/types';

async function main() {
  console.log('=== 1. VERIFY 5 GENERATED EXCEL FILES (EXACT 2,000 ROWS & 13 COLUMNS) ===');
  const datasets: UploadedHospitalDataset[] = [];

  for (const h of HOSPITALS) {
    const filePath = path.resolve(process.cwd(), 'public', 'datasets', h.fileName);
    const buf = fs.readFileSync(filePath);
    const wb = XLSX.read(buf, { type: 'buffer' });
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[wb.SheetNames[0]], { header: 1 });
    const headers = (rows[0] as unknown[]).map((c) => String(c));
    if (JSON.stringify(headers) !== JSON.stringify([...REQUIRED_COLUMNS])) {
      throw new Error(`Column order mismatch in ${h.fileName}: ${headers.join(',')}`);
    }
    if (rows.length - 1 !== 2000) {
      throw new Error(`Expected 2000 records in ${h.fileName}, found ${rows.length - 1}`);
    }

    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const res = parseAndValidateHospitalExcel(ab);
    if (!res.valid || !res.records || !res.preprocessing) {
      throw new Error(`Validation failed for ${h.name}: ${res.error}`);
    }
    datasets.push({
      hospitalId: h.id,
      hospitalName: h.name,
      fileName: h.fileName,
      uploadedAt: new Date().toISOString(),
      records: res.records,
      preprocessing: res.preprocessing,
    });
    console.log(`  PASS ${h.name}: ${res.records.length} records, 13 columns verified`);
  }

  console.log('\n=== 2. VERIFY INVALID EXCEL ERROR HANDLING & IMPUTATION ===');
  const badWs = XLSX.utils.json_to_sheet([{ Age: 40, Gender: 'Male' }]);
  const badWb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(badWb, badWs, 'Bad');
  const badBuf = XLSX.write(badWb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const badRes = parseAndValidateHospitalExcel(badBuf);
  if (badRes.valid || !badRes.missingColumns || badRes.missingColumns.length === 0) {
    throw new Error('Expected missing column validation error for incomplete worksheet');
  }
  console.log(`  PASS Missing column rejection: ${badRes.error}`);

  console.log('\n=== 3. VERIFY ANALYTICS AGENT ===');
  const analytics = runAnalyticsAgent(datasets);
  if (analytics.totalPatients !== 10000 || analytics.totalHospitals !== 5) {
    throw new Error(`Expected 10,000 total patients across 5 hospitals, got ${analytics.totalPatients}`);
  }
  console.log(
    `  PASS Total=${analytics.totalPatients}, Male=${analytics.maleCount} (${analytics.malePercentage}%), Female=${analytics.femaleCount} (${analytics.femalePercentage}%)`
  );

  console.log('\n=== 4. VERIFY LOCAL TRAINING & FEDAVG GLOBAL MODEL ===');
  const corpus = prepareStratifiedSplits(datasets);
  const localResults = corpus.hospitalSplits.map((split, i) =>
    trainLocalHospitalModel(split, corpus, i)
  );
  for (const r of localResults) {
    console.log(
      `  ${r.hospitalName}: Local=${(r.localTestAccuracy * 100).toFixed(2)}% | Common=${r.commonTestAccuracy.toFixed(4)} (${(r.commonTestAccuracy * 100).toFixed(2)}%)`
    );
  }
  const globalRes = await runFederatedLearning(corpus);
  console.log(
    `  GLOBAL FEDAVG MODEL: ${globalRes.globalAccuracy.toFixed(4)} (${(globalRes.globalAccuracy * 100).toFixed(2)}%) | Macro F1=${(globalRes.macroF1 * 100).toFixed(2)}%`
  );

  console.log('\n=== 5. VERIFY PATIENT PREDICTIONS, RISK, SPECIALISTS & WARNINGS ===');
  const cases = [
    {
      label: 'Normal Case',
      input: {
        age: 29,
        gender: 'Female' as const,
        bloodPressure: 112,
        sugarLevel: 88,
        cholesterol: 162,
        heartRate: 68,
        bmi: 21.8,
        smoking: 'No' as const,
        alcoholConsumption: 'No' as const,
        familyHistory: 'No' as const,
        physicalActivity: 'High' as const,
        selectedSymptoms: [],
        additionalSymptoms: '',
        daysSuffering: 1,
      },
    },
    {
      label: 'Borderline Diabetes Case',
      input: {
        age: 52,
        gender: 'Male' as const,
        bloodPressure: 132,
        sugarLevel: 175,
        cholesterol: 204,
        heartRate: 80,
        bmi: 28.5,
        smoking: 'No' as const,
        alcoholConsumption: 'No' as const,
        familyHistory: 'Yes' as const,
        physicalActivity: 'Low' as const,
        selectedSymptoms: ['Excessive Thirst', 'Fatigue'],
        additionalSymptoms: '',
        daysSuffering: 14,
      },
    },
    {
      label: 'Emergency Heart Case',
      input: {
        age: 63,
        gender: 'Male' as const,
        bloodPressure: 164,
        sugarLevel: 120,
        cholesterol: 274,
        heartRate: 108,
        bmi: 29.8,
        smoking: 'Yes' as const,
        alcoholConsumption: 'Yes' as const,
        familyHistory: 'Yes' as const,
        physicalActivity: 'Low' as const,
        selectedSymptoms: ['Chest Pain', 'Shortness of Breath', 'Dizziness'],
        additionalSymptoms: '',
        daysSuffering: 5,
      },
    },
  ];

  for (const c of cases) {
    const rep = generateFullPatientPrediction(globalRes, c.input);
    console.log(
      `  ${c.label}: Pred=${rep.predictedDisease} | Risk=${rep.riskPercentage}% (${rep.riskCategory}) | Specialist=${rep.recommendedSpecialist} | Emergency=${Boolean(rep.emergencyWarning)}`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
