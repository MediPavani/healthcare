import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Lock,
  Network,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { FederatedConvergenceChart } from '../components/Charts';
import {
  FederatedGlobalModelResult,
  LocalModelResult,
  NavSection,
  UploadedHospitalDataset,
} from '../ml/types';

interface FederatedLearningPageProps {
  datasets: UploadedHospitalDataset[];
  localModels: LocalModelResult[];
  globalModel: FederatedGlobalModelResult | null;
  onNavigate: (section: NavSection) => void;
}

export const FederatedLearningPage: React.FC<FederatedLearningPageProps> = ({
  datasets,
  localModels,
  globalModel,
  onNavigate,
}) => {
  const firstRoundAcc = globalModel?.roundHistory[0]?.globalAccuracy ?? 0;
  const finalRoundAcc =
    globalModel?.roundHistory[globalModel.roundHistory.length - 1]?.globalAccuracy ?? 0;

  return (
    <div className="space-y-6">
      {/* Vibrant Banner */}
      <section className="bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-700 text-white rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-3xl">
            <h2 className="font-display text-xl font-bold">
              How Federated Learning Collaborates Without Sharing Patient Data
            </h2>
            <p className="text-sm text-blue-100 mt-1 leading-relaxed">
              Instead of uploading sensitive patient spreadsheets to one central database, each
              dataset trains its own model locally. Only the learned model knowledge (never raw
              patient rows) is combined on the central server to create one accurate Global Model.
            </p>
          </div>
          {!globalModel ? (
            <button
              type="button"
              onClick={() => onNavigate(datasets.length >= 2 ? 'train' : 'upload')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-blue-900 bg-white hover:bg-blue-50 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              {datasets.length >= 2 ? 'Train Federated Model' : 'Upload Datasets'}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('predict')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Use Global Model for Prediction
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Clean 3-Step Color-Coded Visual Architecture */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Step 1: Emerald Private Nodes */}
        <div className="bg-gradient-to-br from-white to-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex flex-col justify-between shadow-2xs">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
                <Lock className="h-4 w-4" />
              </div>
              <p className="text-sm font-bold text-slate-900">
                Step 1. Train Locally on Private Data
              </p>
            </div>
            <p className="text-xs text-slate-600 mb-3 leading-relaxed">
              Each uploaded dataset keeps all patient records inside its own private node and learns
              local disease patterns independently.
            </p>

            <div className="space-y-2">
              {datasets.length === 0 ? (
                <div className="border border-dashed border-emerald-300 rounded-lg p-3.5 text-xs text-slate-500 bg-white/70">
                  Upload 2 or more Excel datasets to connect local nodes.
                </div>
              ) : (
                datasets.map((ds) => {
                  const local = localModels.find((m) => m.hospitalId === ds.hospitalId);
                  return (
                    <div
                      key={ds.hospitalId}
                      className="border border-emerald-200/80 rounded-lg px-3 py-2 flex items-center justify-between gap-2 bg-white"
                    >
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {ds.hospitalName}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums font-medium text-emerald-700 shrink-0">
                        {local
                          ? `${local.trainSamples.toLocaleString()} train rows`
                          : `${ds.records.length.toLocaleString()} rows`}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Step 2: Cyan/Blue Model Updates Only */}
        <div className="bg-gradient-to-br from-white to-cyan-50/70 border border-cyan-200 rounded-xl p-5 flex flex-col justify-between shadow-2xs">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 text-white">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <p className="text-sm font-bold text-slate-900">
                Step 2. Share Model Updates Only
              </p>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Rather than sending Excel spreadsheets, each node sends only its learned model
              parameters to the central server. Larger datasets carry proportionally more voting
              weight during averaging.
            </p>

            <div className="space-y-2.5 text-xs bg-white border border-cyan-100 rounded-lg p-3.5">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Patient Records Transferred</span>
                <span className="font-mono tabular-nums font-bold text-emerald-700">
                  0 rows (100% Private)
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-600">Aggregation Method</span>
                <span className="font-semibold text-blue-700">Federated Averaging</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-slate-600">Training Rounds</span>
                <span className="font-mono tabular-nums font-semibold text-indigo-700">
                  {globalModel ? `${globalModel.rounds} collaborative rounds` : '14 rounds'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-cyan-200/60 flex items-center gap-2 text-xs text-cyan-800 font-semibold">
            <Cpu className="h-4 w-4 shrink-0 text-cyan-600" />
            <span>Executed autonomously by the Aggregation Agent</span>
          </div>
        </div>

        {/* Step 3: Rich Indigo/Blue Aggregated Global Model */}
        <div className="bg-gradient-to-br from-indigo-700 via-blue-700 to-cyan-700 text-white rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-2 rounded-lg bg-white/15">
                <Server className="h-4 w-4 text-cyan-200" />
              </div>
              <div>
                <p className="text-sm font-bold">Step 3. Aggregated Global Model</p>
                <p className="text-xs text-cyan-200">Combined Intelligence</p>
              </div>
            </div>
            <p className="text-xs text-blue-100 leading-relaxed mb-4">
              By blending knowledge across all participating nodes over multiple rounds, the Global
              Model recognizes all disease patterns accurately and powers the Predict Disease
              engine.
            </p>
          </div>

          <div className="bg-slate-950/25 border border-white/20 rounded-lg p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-blue-100">Participating Nodes</span>
              <span className="font-mono tabular-nums font-semibold">{datasets.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-100">Total Training Samples</span>
              <span className="font-mono tabular-nums font-semibold">
                {globalModel ? globalModel.totalTrainingSamples.toLocaleString() : '—'}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/15">
              <span className="text-cyan-200 font-medium">Global Test Accuracy</span>
              <span className="font-mono tabular-nums text-base font-bold text-emerald-300">
                {globalModel
                  ? `${(globalModel.globalAccuracy * 100).toFixed(2)}%`
                  : 'Pending'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Round-by-Round Convergence Chart & Progress */}
      {globalModel ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <section className="xl:col-span-2 bg-white border border-emerald-100 rounded-xl p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  How Global Model Accuracy Improved Across 14 Rounds
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Started at {(firstRoundAcc * 100).toFixed(1)}% in Round 1 and converged to{' '}
                  {(finalRoundAcc * 100).toFixed(2)}% by Round {globalModel.rounds}
                </p>
              </div>
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                <Network className="h-5 w-5" />
              </div>
            </div>
            <FederatedConvergenceChart rounds={globalModel.roundHistory} />
          </section>

          <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Round-by-Round Progress
              </h3>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                    <th className="py-2 px-2 font-medium">Round</th>
                    <th className="py-2 px-2 font-medium text-right">Global Accuracy</th>
                    <th className="py-2 px-2 font-medium text-right">Error (Loss)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {globalModel.roundHistory.map((r) => (
                    <tr key={r.round} className="hover:bg-emerald-50/40">
                      <td className="py-1.5 px-2 text-slate-700">Round {r.round}</td>
                      <td className="py-1.5 px-2 text-right font-bold text-emerald-700">
                        {(r.globalAccuracy * 100).toFixed(2)}%
                      </td>
                      <td className="py-1.5 px-2 text-right text-slate-600">
                        {r.globalLoss.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <section className="bg-white border border-blue-100 rounded-xl p-6 text-center text-sm text-slate-600">
          Train your uploaded datasets on the Train Models page to view the round-by-round learning
          chart.
        </section>
      )}
    </div>
  );
};
