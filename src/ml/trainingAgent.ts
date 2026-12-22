import { buildFeatureNames, encodePatientRecord, getSymptomVocabulary } from './dataPreprocessingAgent';
import { computeClassificationMetrics, RandomForestClassifier } from './randomForest';
import { LocalModelResult, PatientRecord, UploadedHospitalDataset } from './types';

export interface SplitDataset {
  hospitalId: string;
  hospitalName: string;
  XTrain: number[][];
  yTrain: number[];
  XTest: number[][];
  yTest: number[];
}

export interface PreparedTrainingCorpus {
  classes: string[];
  symptomVocab: string[];
  featureNames: string[];
  hospitalSplits: SplitDataset[];
  commonXTest: number[][];
  commonYTest: number[];
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let state = seed >>> 0;
  const rng = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function prepareStratifiedSplits(datasets: UploadedHospitalDataset[]): PreparedTrainingCorpus {
  const symptomVocab = getSymptomVocabulary();
  const featureNames = buildFeatureNames(symptomVocab);

  const classSet = new Set<string>();
  for (const ds of datasets) {
    for (const rec of ds.records) {
      classSet.add(rec.Disease);
    }
  }
  // Keep Normal first if present, then alphabetical for deterministic label indexing
  const classes = Array.from(classSet).sort((a, b) => {
    if (a === 'Normal') return -1;
    if (b === 'Normal') return 1;
    return a.localeCompare(b);
  });
  const classToIdx = new Map<string, number>();
  classes.forEach((c, i) => classToIdx.set(c, i));

  const hospitalSplits: SplitDataset[] = [];
  const commonXTest: number[][] = [];
  const commonYTest: number[] = [];

  datasets.forEach((ds, hIdx) => {
    // Stratified 80/20 split per disease class inside each hospital
    const byClass = new Map<number, PatientRecord[]>();
    for (const rec of ds.records) {
      const cIdx = classToIdx.get(rec.Disease)!;
      if (!byClass.has(cIdx)) byClass.set(cIdx, []);
      byClass.get(cIdx)!.push(rec);
    }

    const trainRecords: PatientRecord[] = [];
    const testRecords: PatientRecord[] = [];

    for (const [cIdx, group] of byClass.entries()) {
      const shuffled = deterministicShuffle(group, 1000 + hIdx * 97 + cIdx);
      const splitPoint = Math.max(1, Math.floor(shuffled.length * 0.8));
      trainRecords.push(...shuffled.slice(0, splitPoint));
      testRecords.push(...shuffled.slice(splitPoint));
    }

    const shuffledTrain = deterministicShuffle(trainRecords, 5001 + hIdx * 31);
    const shuffledTest = deterministicShuffle(testRecords, 7001 + hIdx * 31);

    const XTrain = shuffledTrain.map((r) => encodePatientRecord(r, symptomVocab));
    const yTrain = shuffledTrain.map((r) => classToIdx.get(r.Disease)!);

    const XTest = shuffledTest.map((r) => encodePatientRecord(r, symptomVocab));
    const yTest = shuffledTest.map((r) => classToIdx.get(r.Disease)!);

    hospitalSplits.push({
      hospitalId: ds.hospitalId,
      hospitalName: ds.hospitalName,
      XTrain,
      yTrain,
      XTest,
      yTest,
    });

    commonXTest.push(...XTest);
    commonYTest.push(...yTest);
  });

  return {
    classes,
    symptomVocab,
    featureNames,
    hospitalSplits,
    commonXTest,
    commonYTest,
  };
}

export function trainLocalHospitalModel(
  split: SplitDataset,
  corpus: PreparedTrainingCorpus,
  hospitalIndex: number
): LocalModelResult {
  const start = performance.now();

  const rf = new RandomForestClassifier({
    nTrees: 22,
    maxDepth: 7,
    minSamplesSplit: 8,
    seed: 2026 + hospitalIndex * 113,
  });

  rf.fit(split.XTrain, split.yTrain, corpus.classes.length);

  const localPreds = rf.predict(split.XTest);
  const localMetrics = computeClassificationMetrics(split.yTest, localPreds, corpus.classes);

  const commonPreds = rf.predict(corpus.commonXTest);
  const commonMetrics = computeClassificationMetrics(
    corpus.commonYTest,
    commonPreds,
    corpus.classes
  );

  const featureImportances = rf.getFeatureImportances(corpus.featureNames).slice(0, 8);
  const duration = Math.max(1, Math.round(performance.now() - start));

  return {
    hospitalId: split.hospitalId,
    hospitalName: split.hospitalName,
    algorithm: 'Random Forest (22 trees, max depth 7)',
    trainSamples: split.XTrain.length,
    localTestSamples: split.XTest.length,
    commonTestSamples: corpus.commonXTest.length,
    localTestAccuracy: localMetrics.accuracy,
    commonTestAccuracy: commonMetrics.accuracy,
    macroF1: commonMetrics.macroF1,
    classMetrics: commonMetrics.classMetrics,
    featureImportances,
    trainingDurationMs: duration,
  };
}
