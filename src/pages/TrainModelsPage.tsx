import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Loader2,
  Network,
  Play,
} from 'lucide-react';
import {
  FederatedGlobalModelResult,
  FederatedRoundMetric,
  LocalModelResult,
  NavSection,
  UploadedHospitalDataset,
} from '../ml/types';

interface TrainModelsPageProps {
  datasets: UploadedHospitalDataset[];
  isTraining: boolean;
  trainingStage: string;
  trainingProgress: number;
  localModels: LocalModelResult[];
  liveRounds: FederatedRoundMetric[];
  globalModel: FederatedGlobalModelResult | null;
  onStartTraining: () => void;
  onNavigate: (section: NavSection) => void;
}

export const TrainModelsPage: React.FC<TrainModelsPageProps> = ({
  datasets,
  isTraining,
  trainingStage,
  trainingProgress,
  localModels,
  liveRounds,
  globalModel,
  onStartTraining,
  onNavigate,
}) => {
  const readyToTrain = datasets.length >= 2;

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <section className="bg-gradient-to-r from-indigo-700 via-blue-700 to-cyan-600 text-white rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-3xl">
            <h2 className="font-display text-xl font-bold">
              Local Dataset Model Training & Federated Aggregation
            </h2>
            <p className="text-sm text-blue-50 mt-1 leading-relaxed">
              The Training Agent trains an independent Random Forest classifier locally on each
              uploaded dataset (80% training / 20% testing split), followed by the Aggregation
              Agent executing 14 rounds of Federated Averaging across all {datasets.length} nodes
              without transferring raw patient records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!readyToTrain && (
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="px-4 py-2.5 text-sm font-semibold text-blue-900 bg-white hover:bg-blue-50 rounded-xl transition-colors whitespace-nowrap"
              >
                Upload Datasets
              </button>
            )}
            <button
              type="button"
              disabled={!readyToTrain || isTraining}
              onClick={onStartTraining}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
                readyToTrain && !isTraining
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-900 shadow-xs'
                  : 'bg-white/20 text-blue-100 cursor-not-allowed'
              }`}
            >
              {isTraining ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Training in Progress...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {globalModel ? 'RE-TRAIN ALL MODELS' : 'TRAIN MODELS'}
                </>
              )}
            </button>
          </div>
        </div>

        {!readyToTrain && (
          <div className="mt-4 p-3.5 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center gap-2.5 text-xs text-amber-50">
            <AlertCircle className="h-4 w-4 text-amber-200 shrink-0" />
            <span>
              Currently {datasets.length} dataset(s) uploaded. Please upload at least 2 Excel
              datasets before starting federated model training.
            </span>
          </div>
        )}

        {(isTraining || globalModel) && (
          <div className="mt-5 pt-4 border-t border-white/20 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-cyan-100">
                {trainingStage || 'All local and federated models trained successfully'}
              </span>
              <span className="font-mono tabular-nums font-bold text-white">
                {trainingProgress}%
              </span>
            </div>
            <div className="w-full h-3 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-300 via-emerald-300 to-emerald-400 transition-all duration-300 rounded-full"
                style={{ width: `${trainingProgress}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Phase 1: Local Models Table */}
      <section className="bg-white border border-violet-100 rounded-xl p-6 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Phase 1 · Individual Node Local Models (Random Forest)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Trained independently on each uploaded dataset&apos;s private 80% training split
            </p>
          </div>
          <div className="p-2 rounded-lg bg-violet-50 text-violet-700">
            <Cpu className="h-5 w-5" />
          </div>
        </div>

        {datasets.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No datasets uploaded yet. Upload 2 or more Excel datasets first.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 bg-violet-50/50">
                  <th className="py-2.5 px-3 font-medium">Dataset Node</th>
                  <th className="py-2.5 px-3 font-medium">Dataset Records</th>
                  <th className="py-2.5 px-3 font-medium">Train / Local Test</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium text-right">Common Test Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {datasets.map((ds) => {
                  const model = localModels.find((m) => m.hospitalId === ds.hospitalId);
                  return (
                    <tr key={ds.hospitalId} className="hover:bg-violet-50/30">
                      <td className="py-3 px-3">
                        <p className="font-semibold text-slate-900">{ds.hospitalName}</p>
                        <p className="text-xs font-mono text-slate-500">{ds.fileName}</p>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-600">
                        {ds.records.length.toLocaleString()} rows
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-600">
                        {model
                          ? `${model.trainSamples.toLocaleString()} / ${model.localTestSamples.toLocaleString()}`
                          : '—'}
                      </td>
                      <td className="py-3 px-3 text-xs">
                        {model ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Trained ({model.trainingDurationMs}ms)
                          </span>
                        ) : isTraining ? (
                          <span className="text-blue-700 font-semibold">Queued / Running</span>
                        ) : (
                          <span className="text-slate-400">Pending</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-indigo-700">
                        {model
                          ? `${model.commonTestAccuracy.toFixed(4)} (${(
                              model.commonTestAccuracy * 100
                            ).toFixed(1)}%)`
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Phase 2: Live Federated Aggregation Rounds */}
      <section className="bg-white border border-emerald-100 rounded-xl p-6 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Phase 2 · Federated Averaging Aggregation Rounds
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Central server blends model updates across all {datasets.length} uploaded nodes over
              14 communication rounds
            </p>
          </div>
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
            <Network className="h-5 w-5" />
          </div>
        </div>

        {liveRounds.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            Click <strong>TRAIN MODELS</strong> above to begin local training and multi-round
            Federated Averaging.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
            {liveRounds.map((r) => (
              <div
                key={r.round}
                className="border border-emerald-200 rounded-xl p-2.5 bg-gradient-to-br from-emerald-50/70 to-cyan-50/50 text-xs"
              >
                <p className="font-mono text-[11px] text-slate-600">Round {r.round}</p>
                <p className="font-mono tabular-nums font-bold text-emerald-700 mt-0.5">
                  {(r.globalAccuracy * 100).toFixed(2)}%
                </p>
                <p className="font-mono tabular-nums text-[10px] text-slate-500">
                  Loss: {r.globalLoss.toFixed(3)}
                </p>
              </div>
            ))}
          </div>
        )}

        {globalModel && (
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm text-slate-700">
              Aggregated Global Model Accuracy:{' '}
              <strong className="font-mono tabular-nums text-emerald-700">
                {globalModel.globalAccuracy.toFixed(4)} (
                {(globalModel.globalAccuracy * 100).toFixed(2)}%)
              </strong>{' '}
              on {globalModel.commonTestSamples.toLocaleString()} held-out test records
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('accuracy')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
              >
                View Model Accuracy
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('predict')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 rounded-lg transition-all"
              >
                Predict Disease
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
