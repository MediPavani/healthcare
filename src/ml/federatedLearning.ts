import { computeClassificationMetrics } from './randomForest';
import { PreparedTrainingCorpus, SplitDataset } from './trainingAgent';
import {
  FeatureScaler,
  FederatedGlobalModelResult,
  FederatedRoundMetric,
  SerializedMLP,
} from './types';

interface MLPWeights {
  w1: Float64Array; // inputDim * hiddenDim
  b1: Float64Array; // hiddenDim
  w2: Float64Array; // hiddenDim * outputDim
  b2: Float64Array; // outputDim
}

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function initWeights(inputDim: number, hiddenDim: number, outputDim: number, seed: number): MLPWeights {
  const rng = createRng(seed);
  const w1 = new Float64Array(inputDim * hiddenDim);
  const b1 = new Float64Array(hiddenDim);
  const w2 = new Float64Array(hiddenDim * outputDim);
  const b2 = new Float64Array(outputDim);

  // He initialization for ReLU hidden layer
  const scale1 = Math.sqrt(2 / inputDim);
  for (let i = 0; i < w1.length; i++) {
    w1[i] = (rng() * 2 - 1) * scale1;
  }
  // Xavier initialization for softmax output layer
  const scale2 = Math.sqrt(1 / hiddenDim);
  for (let i = 0; i < w2.length; i++) {
    w2[i] = (rng() * 2 - 1) * scale2;
  }
  return { w1, b1, w2, b2 };
}

function cloneWeights(src: MLPWeights): MLPWeights {
  return {
    w1: new Float64Array(src.w1),
    b1: new Float64Array(src.b1),
    w2: new Float64Array(src.w2),
    b2: new Float64Array(src.b2),
  };
}

// Compute global mean & std via federated scalar aggregation (no raw patient rows sent)
export function computeFederatedFeatureScaler(
  hospitalSplits: SplitDataset[],
  featureNames: string[]
): FeatureScaler {
  const d = featureNames.length;
  const totalSums = new Float64Array(d);
  const totalSqSums = new Float64Array(d);
  let totalN = 0;

  for (const split of hospitalSplits) {
    const localSums = new Float64Array(d);
    const localSqSums = new Float64Array(d);
    const n = split.XTrain.length;
    for (let i = 0; i < n; i++) {
      const row = split.XTrain[i];
      for (let j = 0; j < d; j++) {
        const v = row[j];
        localSums[j] += v;
        localSqSums[j] += v * v;
      }
    }
    // Only aggregated sums + count leave the hospital
    for (let j = 0; j < d; j++) {
      totalSums[j] += localSums[j];
      totalSqSums[j] += localSqSums[j];
    }
    totalN += n;
  }

  const means: number[] = [];
  const stds: number[] = [];
  for (let j = 0; j < d; j++) {
    const mean = totalN > 0 ? totalSums[j] / totalN : 0;
    const variance = totalN > 0 ? Math.max(0, totalSqSums[j] / totalN - mean * mean) : 1;
    const std = Math.sqrt(variance) || 1;
    means.push(mean);
    stds.push(std);
  }

  return { featureNames, means, stds };
}

export function standardizeMatrix(X: number[][], scaler: FeatureScaler): number[][] {
  const { means, stds } = scaler;
  return X.map((row) => row.map((v, j) => (v - means[j]) / stds[j]));
}

export function standardizeRow(row: number[], scaler: FeatureScaler): number[] {
  const { means, stds } = scaler;
  return row.map((v, j) => (v - means[j]) / stds[j]);
}

function forwardMLP(
  x: number[],
  w: MLPWeights,
  inputDim: number,
  hiddenDim: number,
  outputDim: number
): { hidden: Float64Array; probs: Float64Array } {
  const hidden = new Float64Array(hiddenDim);
  for (let h = 0; h < hiddenDim; h++) {
    let sum = w.b1[h];
    for (let i = 0; i < inputDim; i++) {
      sum += x[i] * w.w1[i * hiddenDim + h];
    }
    hidden[h] = sum > 0 ? sum : 0;
  }

  const logits = new Float64Array(outputDim);
  let maxLogit = -Infinity;
  for (let o = 0; o < outputDim; o++) {
    let sum = w.b2[o];
    for (let h = 0; h < hiddenDim; h++) {
      sum += hidden[h] * w.w2[h * outputDim + o];
    }
    logits[o] = sum;
    if (sum > maxLogit) maxLogit = sum;
  }

  const probs = new Float64Array(outputDim);
  let expSum = 0;
  for (let o = 0; o < outputDim; o++) {
    const e = Math.exp(logits[o] - maxLogit);
    probs[o] = e;
    expSum += e;
  }
  for (let o = 0; o < outputDim; o++) {
    probs[o] /= expSum;
  }

  return { hidden, probs };
}

function trainLocalMLPEpochs(
  X: number[][],
  y: number[],
  initialWeights: MLPWeights,
  inputDim: number,
  hiddenDim: number,
  outputDim: number,
  epochs: number,
  lr: number,
  l2Reg: number,
  seed: number
): MLPWeights {
  const w = cloneWeights(initialWeights);
  const n = X.length;
  const rng = createRng(seed);

  // Compute balanced local class weights (bounded to avoid extreme instability)
  const classCounts = new Array(outputDim).fill(0);
  for (let i = 0; i < n; i++) classCounts[y[i]]++;
  const classWeights = classCounts.map((c) =>
    c > 0 ? Math.min(2.2, Math.max(0.6, n / (outputDim * c))) : 1
  );

  const batchSize = 32;
  const indices = Array.from({ length: n }, (_, i) => i);

  const gw1 = new Float64Array(w.w1.length);
  const gb1 = new Float64Array(w.b1.length);
  const gw2 = new Float64Array(w.w2.length);
  const gb2 = new Float64Array(w.b2.length);

  for (let ep = 0; ep < epochs; ep++) {
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    for (let start = 0; start < n; start += batchSize) {
      const end = Math.min(n, start + batchSize);
      const bLen = end - start;
      gw1.fill(0);
      gb1.fill(0);
      gw2.fill(0);
      gb2.fill(0);

      for (let idxPos = start; idxPos < end; idxPos++) {
        const sampleIdx = indices[idxPos];
        const x = X[sampleIdx];
        const target = y[sampleIdx];
        const sampleWeight = classWeights[target];

        const { hidden, probs } = forwardMLP(x, w, inputDim, hiddenDim, outputDim);

        const dLogits = new Float64Array(outputDim);
        const smoothEps = 0.06;
        const offTarget = smoothEps / outputDim;
        const onTarget = 1 - smoothEps + offTarget;
        for (let o = 0; o < outputDim; o++) {
          const targetProb = o === target ? onTarget : offTarget;
          dLogits[o] = (probs[o] - targetProb) * sampleWeight;
          gb2[o] += dLogits[o];
        }

        const dHidden = new Float64Array(hiddenDim);
        for (let h = 0; h < hiddenDim; h++) {
          const hVal = hidden[h];
          let gradSum = 0;
          for (let o = 0; o < outputDim; o++) {
            gw2[h * outputDim + o] += hVal * dLogits[o];
            gradSum += dLogits[o] * w.w2[h * outputDim + o];
          }
          dHidden[h] = hVal > 0 ? gradSum : 0;
        }

        for (let h = 0; h < hiddenDim; h++) {
          const dh = dHidden[h];
          if (dh === 0) continue;
          gb1[h] += dh;
          for (let i = 0; i < inputDim; i++) {
            gw1[i * hiddenDim + h] += x[i] * dh;
          }
        }
      }

      const scale = lr / bLen;
      for (let i = 0; i < w.w1.length; i++) {
        w.w1[i] -= scale * gw1[i] + lr * l2Reg * w.w1[i];
      }
      for (let i = 0; i < w.b1.length; i++) {
        w.b1[i] -= scale * gb1[i];
      }
      for (let i = 0; i < w.w2.length; i++) {
        w.w2[i] -= scale * gw2[i] + lr * l2Reg * w.w2[i];
      }
      for (let i = 0; i < w.b2.length; i++) {
        w.b2[i] -= scale * gb2[i];
      }
    }
  }

  return w;
}

function fedAvgAggregate(clientModels: { weights: MLPWeights; numSamples: number }[]): MLPWeights {
  const totalSamples = clientModels.reduce((acc, m) => acc + m.numSamples, 0);
  const first = clientModels[0].weights;
  const agg: MLPWeights = {
    w1: new Float64Array(first.w1.length),
    b1: new Float64Array(first.b1.length),
    w2: new Float64Array(first.w2.length),
    b2: new Float64Array(first.b2.length),
  };

  for (const client of clientModels) {
    const ratio = client.numSamples / totalSamples;
    for (let i = 0; i < agg.w1.length; i++) agg.w1[i] += client.weights.w1[i] * ratio;
    for (let i = 0; i < agg.b1.length; i++) agg.b1[i] += client.weights.b1[i] * ratio;
    for (let i = 0; i < agg.w2.length; i++) agg.w2[i] += client.weights.w2[i] * ratio;
    for (let i = 0; i < agg.b2.length; i++) agg.b2[i] += client.weights.b2[i] * ratio;
  }

  return agg;
}

function evaluateMLP(
  X: number[][],
  y: number[],
  w: MLPWeights,
  inputDim: number,
  hiddenDim: number,
  outputDim: number,
  classes: string[]
) {
  const preds: number[] = new Array(X.length);
  let totalLoss = 0;

  for (let i = 0; i < X.length; i++) {
    const { probs } = forwardMLP(X[i], w, inputDim, hiddenDim, outputDim);
    const trueClass = y[i];
    totalLoss += -Math.log(Math.max(1e-9, probs[trueClass]));

    let bestIdx = 0;
    for (let c = 1; c < outputDim; c++) {
      if (probs[c] > probs[bestIdx]) bestIdx = c;
    }
    preds[i] = bestIdx;
  }

  const metrics = computeClassificationMetrics(y, preds, classes);
  return {
    ...metrics,
    loss: X.length > 0 ? totalLoss / X.length : 0,
  };
}

export async function runFederatedLearning(
  corpus: PreparedTrainingCorpus,
  onRoundComplete?: (metric: FederatedRoundMetric) => void
): Promise<FederatedGlobalModelResult> {
  const rounds = 14;
  const localEpochsPerRound = 3;
  const inputDim = corpus.featureNames.length;
  const hiddenDim = 40;
  const outputDim = corpus.classes.length;

  // Step 1: Secure Federated Feature Standardization
  const scaler = computeFederatedFeatureScaler(corpus.hospitalSplits, corpus.featureNames);

  const standardizedSplits = corpus.hospitalSplits.map((split) => ({
    ...split,
    XTrainStd: standardizeMatrix(split.XTrain, scaler),
    XTestStd: standardizeMatrix(split.XTest, scaler),
  }));
  const commonXTestStd = standardizeMatrix(corpus.commonXTest, scaler);

  // Step 2: Initialize Global MLP Model
  let globalWeights = initWeights(inputDim, hiddenDim, outputDim, 9091);
  const roundHistory: FederatedRoundMetric[] = [];
  let totalTrainingSamples = 0;
  for (const s of standardizedSplits) totalTrainingSamples += s.XTrain.length;

  for (let round = 1; round <= rounds; round++) {
    // Cosine-annealed learning rate for smooth global convergence
    const lr = 0.045 * (0.45 + 0.55 * Math.cos(((round - 1) / rounds) * (Math.PI / 2)));

    const clientUpdates: { weights: MLPWeights; numSamples: number }[] = [];
    let localAccSum = 0;

    for (let hIdx = 0; hIdx < standardizedSplits.length; hIdx++) {
      const split = standardizedSplits[hIdx];
      const localW = trainLocalMLPEpochs(
        split.XTrainStd,
        split.yTrain,
        globalWeights,
        inputDim,
        hiddenDim,
        outputDim,
        localEpochsPerRound,
        lr,
        0.0004,
        round * 1000 + hIdx * 71
      );

      const localEval = evaluateMLP(
        split.XTestStd,
        split.yTest,
        localW,
        inputDim,
        hiddenDim,
        outputDim,
        corpus.classes
      );
      localAccSum += localEval.accuracy;

      // Only model weights + sample count are sent to the Aggregation Server
      clientUpdates.push({
        weights: localW,
        numSamples: split.XTrain.length,
      });
    }

    // Step 3: Aggregation Server runs FedAvg
    globalWeights = fedAvgAggregate(clientUpdates);

    // Step 4: Evaluate Aggregated Global Model on Common Held-Out Test Set
    const globalEval = evaluateMLP(
      commonXTestStd,
      corpus.commonYTest,
      globalWeights,
      inputDim,
      hiddenDim,
      outputDim,
      corpus.classes
    );

    const roundMetric: FederatedRoundMetric = {
      round,
      globalAccuracy: globalEval.accuracy,
      globalLoss: globalEval.loss,
      participatingHospitals: standardizedSplits.length,
      localAvgAccuracy: localAccSum / standardizedSplits.length,
    };

    roundHistory.push(roundMetric);
    if (onRoundComplete) {
      onRoundComplete(roundMetric);
    }

    // Yield to browser event loop so live round progress renders smoothly
    await new Promise((resolve) => setTimeout(resolve, 25));
  }

  const finalEval = evaluateMLP(
    commonXTestStd,
    corpus.commonYTest,
    globalWeights,
    inputDim,
    hiddenDim,
    outputDim,
    corpus.classes
  );

  const serializedModel: SerializedMLP = {
    inputDim,
    hiddenDim,
    outputDim,
    classes: corpus.classes,
    w1: Array.from(globalWeights.w1),
    b1: Array.from(globalWeights.b1),
    w2: Array.from(globalWeights.w2),
    b2: Array.from(globalWeights.b2),
    scaler,
    symptomVocabulary: corpus.symptomVocab,
  };

  return {
    algorithm: 'Federated Averaging (FedAvg) — Multi-Layer Perceptron',
    rounds,
    localEpochsPerRound,
    participatingHospitals: standardizedSplits.length,
    totalTrainingSamples,
    commonTestSamples: corpus.commonXTest.length,
    globalAccuracy: finalEval.accuracy,
    macroF1: finalEval.macroF1,
    classMetrics: finalEval.classMetrics,
    roundHistory,
    model: serializedModel,
    trainedAt: new Date().toISOString(),
  };
}

export function predictWithGlobalModel(
  model: SerializedMLP,
  rawFeatureVector: number[]
): { probs: number[]; standardizedFeatures: number[] } {
  const standardizedFeatures = standardizeRow(rawFeatureVector, model.scaler);
  const weights: MLPWeights = {
    w1: Float64Array.from(model.w1),
    b1: Float64Array.from(model.b1),
    w2: Float64Array.from(model.w2),
    b2: Float64Array.from(model.b2),
  };

  const { probs } = forwardMLP(
    standardizedFeatures,
    weights,
    model.inputDim,
    model.hiddenDim,
    model.outputDim
  );
  return { probs: Array.from(probs), standardizedFeatures };
}
