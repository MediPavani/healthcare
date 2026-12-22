import React, { useState } from 'react';
import { Award, Cpu, Network, Target } from 'lucide-react';
import { AccuracyBarItem, AccuracyComparisonChart } from '../components/Charts';
import {
  FederatedGlobalModelResult,
  LocalModelResult,
  NavSection,
} from '../ml/types';

interface ModelAccuracyPageProps {
  localModels: LocalModelResult[];
  globalModel: FederatedGlobalModelResult | null;
  onNavigate: (section: NavSection) => void;
}

export const ModelAccuracyPage: React.FC<ModelAccuracyPageProps> = ({
  localModels,
  globalModel,
  onNavigate,
}) => {
  const [selectedModelId, setSelectedModelId] = useState<string>('global');

  if (localModels.length === 0 || !globalModel) {
    return (
      <div className="bg-white border border-blue-100 rounded-xl p-8 text-center max-w-2xl mx-auto shadow-2xs">
        <Target className="h-10 w-10 text-blue-600 mx-auto mb-3" />
        <h2 className="font-display text-lg font-bold text-slate-900">
          Model Accuracy Results Not Available Yet
        </h2>
        <p className="text-sm text-slate-600 mt-1.5 mb-5">
          Upload two or more datasets and run model training to inspect individual node accuracies
          and the aggregated global model comparison.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('train')}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-lg transition-all"
        >
          Go to Train Models
        </button>
      </div>
    );
  }

  const bestLocalAcc = Math.max(...localModels.map((m) => m.commonTestAccuracy));
  const avgLocalAcc =
    localModels.reduce((sum, m) => sum + m.commonTestAccuracy, 0) / localModels.length;
  const globalGainOverBest = globalModel.globalAccuracy - bestLocalAcc;
  const globalGainOverAvg = globalModel.globalAccuracy - avgLocalAcc;

  const chartItems: AccuracyBarItem[] = [
    ...localModels.map((m) => ({
      label: m.hospitalName,
      shortLabel: m.hospitalName.replace(' Hospital', '').replace(' Multispeciality', ''),
      accuracy: m.commonTestAccuracy,
      isGlobal: false,
    })),
    {
      label: 'Aggregated Global Model (FedAvg)',
      shortLabel: 'Global Model',
      accuracy: globalModel.globalAccuracy,
      isGlobal: true,
    },
  ];

  const activeLocal = localModels.find((m) => m.hospitalId === selectedModelId);
  const activeClassMetrics =
    selectedModelId === 'global' ? globalModel.classMetrics : activeLocal?.classMetrics ?? [];

  return (
    <div className="space-y-6">
      {/* Colorful Highlights Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-emerald-100">
            <span>Aggregated Global Model Accuracy</span>
            <Network className="h-4 w-4 text-emerald-200" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {globalModel.globalAccuracy.toFixed(4)} ({(globalModel.globalAccuracy * 100).toFixed(2)}%)
          </p>
          <p className="mt-1 text-xs text-emerald-100 tabular-nums">
            Macro F1: {(globalModel.macroF1 * 100).toFixed(2)}% on{' '}
            {globalModel.commonTestSamples.toLocaleString()} held-out records
          </p>
        </div>

        <div className="bg-gradient-to-br from-white to-violet-50/70 border border-violet-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-violet-700 font-medium">
            <span>Average Local Dataset Accuracy</span>
            <Cpu className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {avgLocalAcc.toFixed(4)} ({(avgLocalAcc * 100).toFixed(2)}%)
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Evaluated on identical held-out test split
          </p>
        </div>

        <div className="bg-gradient-to-br from-white to-cyan-50/70 border border-cyan-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-cyan-800 font-medium">
            <span>Federated Gain vs Best Local Model</span>
            <Award className="h-4 w-4 text-cyan-600" />
          </div>
          <p
            className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${
              globalGainOverBest >= 0 ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {globalGainOverBest >= 0 ? '+' : ''}
            {(globalGainOverBest * 100).toFixed(2)}%
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {globalGainOverAvg >= 0 ? '+' : ''}
            {(globalGainOverAvg * 100).toFixed(2)}% vs local average
          </p>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
        <div className="mb-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Local Dataset Models vs Aggregated Global Model Accuracy
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            All accuracies are computed from actual model evaluation on held-out test partitions.
            Common Test Accuracy compares all models on the exact same{' '}
            {globalModel.commonTestSamples.toLocaleString()}-patient held-out benchmark.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-600 bg-blue-50/60">
                <th className="py-2.5 px-3 font-medium">Dataset Node / Model</th>
                <th className="py-2.5 px-3 font-medium">Algorithm</th>
                <th className="py-2.5 px-3 font-medium text-right">Local Split Acc</th>
                <th className="py-2.5 px-3 font-medium text-right">Common Test (Decimal)</th>
                <th className="py-2.5 px-3 font-medium text-right">Common Test (%)</th>
                <th className="py-2.5 px-3 font-medium text-right">Macro F1</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {localModels.map((m) => (
                <tr key={m.hospitalId} className="hover:bg-blue-50/30">
                  <td className="py-3 px-3 font-semibold text-slate-900">{m.hospitalName}</td>
                  <td className="py-3 px-3 text-xs text-slate-600">{m.algorithm}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-600">
                    {m.localTestAccuracy.toFixed(4)} ({(m.localTestAccuracy * 100).toFixed(1)}%)
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-indigo-700">
                    {m.commonTestAccuracy.toFixed(4)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-indigo-700">
                    {(m.commonTestAccuracy * 100).toFixed(2)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-600">
                    {(m.macroF1 * 100).toFixed(2)}%
                  </td>
                </tr>
              ))}
              <tr className="bg-gradient-to-r from-emerald-50 to-teal-50 border-t-2 border-emerald-300">
                <td className="py-3.5 px-3 font-display font-bold text-emerald-900">
                  Aggregated Global Model ({localModels.length} Datasets)
                </td>
                <td className="py-3.5 px-3 text-xs font-medium text-emerald-800">
                  {globalModel.algorithm}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-xs text-emerald-700">
                  Federated
                </td>
                <td className="py-3.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-800">
                  {globalModel.globalAccuracy.toFixed(4)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-800">
                  {(globalModel.globalAccuracy * 100).toFixed(2)}%
                </td>
                <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-800">
                  {(globalModel.macroF1 * 100).toFixed(2)}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Comparison Graph */}
      <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
        <h3 className="font-display text-base font-semibold text-slate-900 mb-1">
          Accuracy Comparison Graph (Local Models vs Aggregated Global Model)
        </h3>
        <AccuracyComparisonChart
          items={chartItems}
          subtitle={`Evaluated on the same independent held-out evaluation test set across ${localModels.length} datasets`}
        />
      </section>

      {/* Per-Class & Feature Importance Inspector */}
      <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Detailed Per-Disease Classification Metrics
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select the Global Model or any dataset model to inspect Precision, Recall, and F1
            </p>
          </div>
          <select
            value={selectedModelId}
            onChange={(e) => setSelectedModelId(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-blue-50 border border-blue-200 rounded-lg text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="global">Aggregated Global Model (FedAvg)</option>
            {localModels.map((m) => (
              <option key={m.hospitalId} value={m.hospitalId}>
                {m.hospitalName} (Local Random Forest)
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                <th className="py-2 px-3 font-medium">Disease Category</th>
                <th className="py-2 px-3 font-medium text-right">Precision</th>
                <th className="py-2 px-3 font-medium text-right">Recall</th>
                <th className="py-2 px-3 font-medium text-right">F1 Score</th>
                <th className="py-2 px-3 font-medium text-right">Test Support</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {activeClassMetrics.map((cm) => (
                <tr key={cm.label} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{cm.label}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-blue-700">
                    {(cm.precision * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-indigo-700">
                    {(cm.recall * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs font-bold text-emerald-700">
                    {(cm.f1 * 100).toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                    {cm.support.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
