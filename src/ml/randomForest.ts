import { ClassMetrics } from './types';

interface TreeNode {
  isLeaf: boolean;
  classProbs: number[];
  featureIndex?: number;
  threshold?: number;
  gain?: number;
  left?: TreeNode;
  right?: TreeNode;
}

export interface RandomForestConfig {
  nTrees: number;
  maxDepth: number;
  minSamplesSplit: number;
  seed: number;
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

function giniFromCounts(counts: number[], total: number): number {
  if (total === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < counts.length; i++) {
    const p = counts[i] / total;
    sumSq += p * p;
  }
  return 1 - sumSq;
}

export class RandomForestClassifier {
  private trees: TreeNode[] = [];
  private numClasses = 0;
  private numFeatures = 0;
  private featureImportanceAccum: number[] = [];
  private config: RandomForestConfig;

  constructor(config?: Partial<RandomForestConfig>) {
    this.config = {
      nTrees: config?.nTrees ?? 22,
      maxDepth: config?.maxDepth ?? 7,
      minSamplesSplit: config?.minSamplesSplit ?? 8,
      seed: config?.seed ?? 42,
    };
  }

  fit(X: number[][], y: number[], numClasses: number): void {
    this.numClasses = numClasses;
    this.numFeatures = X[0]?.length ?? 0;
    this.featureImportanceAccum = new Array(this.numFeatures).fill(0);
    this.trees = [];

    const rng = createRng(this.config.seed);
    const n = X.length;
    const maxFeatures = Math.max(2, Math.ceil(Math.sqrt(this.numFeatures)));

    for (let t = 0; t < this.config.nTrees; t++) {
      const sampleIndices: number[] = new Array(n);
      for (let i = 0; i < n; i++) {
        sampleIndices[i] = Math.floor(rng() * n);
      }
      const tree = this.buildTree(X, y, sampleIndices, 0, maxFeatures, rng);
      this.trees.push(tree);
    }
  }

  private buildTree(
    X: number[][],
    y: number[],
    indices: number[],
    depth: number,
    maxFeatures: number,
    rng: () => number
  ): TreeNode {
    const counts = new Array(this.numClasses).fill(0);
    for (const idx of indices) {
      counts[y[idx]]++;
    }
    const total = indices.length;
    const classProbs = counts.map((c) => (total > 0 ? c / total : 0));

    const parentGini = giniFromCounts(counts, total);
    if (
      depth >= this.config.maxDepth ||
      total < this.config.minSamplesSplit ||
      parentGini < 1e-6
    ) {
      return { isLeaf: true, classProbs };
    }

    // Sample candidate feature subset without replacement
    const featurePool = Array.from({ length: this.numFeatures }, (_, i) => i);
    for (let i = featurePool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [featurePool[i], featurePool[j]] = [featurePool[j], featurePool[i]];
    }
    const chosenFeatures = featurePool.slice(0, maxFeatures);

    let bestGain = 0;
    let bestFeature = -1;
    let bestThreshold = 0;

    for (const fIdx of chosenFeatures) {
      // Sample up to 14 quantile candidate thresholds for speed
      const vals = indices.map((idx) => X[idx][fIdx]).sort((a, b) => a - b);
      const minVal = vals[0];
      const maxVal = vals[vals.length - 1];
      if (maxVal - minVal < 1e-9) continue;

      const candidates: number[] = [];
      const steps = Math.min(12, vals.length - 1);
      for (let s = 1; s <= steps; s++) {
        const pos = Math.floor((s / (steps + 1)) * vals.length);
        const thr = vals[pos];
        if (candidates.length === 0 || Math.abs(thr - candidates[candidates.length - 1]) > 1e-9) {
          candidates.push(thr);
        }
      }

      for (const thr of candidates) {
        const leftCounts = new Array(this.numClasses).fill(0);
        const rightCounts = new Array(this.numClasses).fill(0);
        let leftTotal = 0;
        let rightTotal = 0;

        for (const idx of indices) {
          if (X[idx][fIdx] <= thr) {
            leftCounts[y[idx]]++;
            leftTotal++;
          } else {
            rightCounts[y[idx]]++;
            rightTotal++;
          }
        }

        if (leftTotal === 0 || rightTotal === 0) continue;

        const leftGini = giniFromCounts(leftCounts, leftTotal);
        const rightGini = giniFromCounts(rightCounts, rightTotal);
        const weightedGini = (leftTotal * leftGini + rightTotal * rightGini) / total;
        const gain = parentGini - weightedGini;

        if (gain > bestGain) {
          bestGain = gain;
          bestFeature = fIdx;
          bestThreshold = thr;
        }
      }
    }

    if (bestFeature === -1 || bestGain <= 1e-6) {
      return { isLeaf: true, classProbs };
    }

    this.featureImportanceAccum[bestFeature] += bestGain * total;

    const leftIdx: number[] = [];
    const rightIdx: number[] = [];
    for (const idx of indices) {
      if (X[idx][bestFeature] <= bestThreshold) {
        leftIdx.push(idx);
      } else {
        rightIdx.push(idx);
      }
    }

    return {
      isLeaf: false,
      classProbs,
      featureIndex: bestFeature,
      threshold: bestThreshold,
      gain: bestGain,
      left: this.buildTree(X, y, leftIdx, depth + 1, maxFeatures, rng),
      right: this.buildTree(X, y, rightIdx, depth + 1, maxFeatures, rng),
    };
  }

  predictProbaRow(row: number[]): number[] {
    const accum = new Array(this.numClasses).fill(0);
    for (const tree of this.trees) {
      let node = tree;
      while (!node.isLeaf && node.featureIndex !== undefined && node.threshold !== undefined) {
        node = row[node.featureIndex] <= node.threshold ? node.left! : node.right!;
      }
      for (let c = 0; c < this.numClasses; c++) {
        accum[c] += node.classProbs[c];
      }
    }
    const nTrees = Math.max(1, this.trees.length);
    return accum.map((v) => v / nTrees);
  }

  predict(X: number[][]): number[] {
    return X.map((row) => {
      const probs = this.predictProbaRow(row);
      let bestIdx = 0;
      for (let i = 1; i < probs.length; i++) {
        if (probs[i] > probs[bestIdx]) bestIdx = i;
      }
      return bestIdx;
    });
  }

  getFeatureImportances(featureNames: string[]): { feature: string; importance: number }[] {
    const total = this.featureImportanceAccum.reduce((a, b) => a + b, 0) || 1;
    return featureNames
      .map((name, i) => ({
        feature: name,
        importance: this.featureImportanceAccum[i] / total,
      }))
      .sort((a, b) => b.importance - a.importance);
  }
}

export function computeClassificationMetrics(
  yTrue: number[],
  yPred: number[],
  classes: string[]
): { accuracy: number; macroF1: number; classMetrics: ClassMetrics[] } {
  const n = yTrue.length;
  let correct = 0;
  for (let i = 0; i < n; i++) {
    if (yTrue[i] === yPred[i]) correct++;
  }
  const accuracy = n > 0 ? correct / n : 0;

  const classMetrics: ClassMetrics[] = classes.map((label, c) => {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    let support = 0;
    for (let i = 0; i < n; i++) {
      if (yTrue[i] === c) support++;
      if (yPred[i] === c && yTrue[i] === c) tp++;
      else if (yPred[i] === c && yTrue[i] !== c) fp++;
      else if (yPred[i] !== c && yTrue[i] === c) fn++;
    }
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    return { label, precision, recall, f1, support };
  });

  const activeClasses = classMetrics.filter((m) => m.support > 0);
  const macroF1 =
    activeClasses.length > 0
      ? activeClasses.reduce((s, m) => s + m.f1, 0) / activeClasses.length
      : 0;

  return { accuracy, macroF1, classMetrics };
}
