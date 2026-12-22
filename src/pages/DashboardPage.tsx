import React from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle2,
  Cpu,
  Database,
  FileSpreadsheet,
  FileText,
  Lock,
  Network,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import {
  AccuracyBarItem,
  AccuracyComparisonChart,
  DistributionBarList,
  FederatedConvergenceChart,
  GenderDoughnutChart,
} from '../components/Charts';
import { MULTI_AGENT_ROLES } from '../ml/constants';
import {
  AgentActivityLog,
  DatasetAnalyticsSummary,
  FederatedGlobalModelResult,
  LocalModelResult,
  NavSection,
  PredictionReport,
  UploadedHospitalDataset,
} from '../ml/types';

interface DashboardPageProps {
  datasets: UploadedHospitalDataset[];
  localModels: LocalModelResult[];
  globalModel: FederatedGlobalModelResult | null;
  analytics: DatasetAnalyticsSummary | null;
  reports: PredictionReport[];
  agentLogs: AgentActivityLog[];
  onNavigate: (section: NavSection) => void;
}

const AGENT_STYLES: Record<
  string,
  { icon: React.ComponentType<{ className?: string }>; bg: string; activeBg: string; border: string }
> = {
  'Data Preprocessing Agent': {
    icon: Database,
    bg: 'bg-cyan-50 text-cyan-700',
    activeBg: 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white',
    border: 'border-cyan-200/80 bg-gradient-to-br from-white to-cyan-50/40',
  },
  'Training Agent': {
    icon: Cpu,
    bg: 'bg-violet-50 text-violet-700',
    activeBg: 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white',
    border: 'border-violet-200/80 bg-gradient-to-br from-white to-violet-50/40',
  },
  'Aggregation Agent': {
    icon: Network,
    bg: 'bg-emerald-50 text-emerald-700',
    activeBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white',
    border: 'border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/40',
  },
  'Analytics Agent': {
    icon: BarChart3,
    bg: 'bg-amber-50 text-amber-700',
    activeBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white',
    border: 'border-amber-200/80 bg-gradient-to-br from-white to-amber-50/40',
  },
  'Prediction Agent': {
    icon: Brain,
    bg: 'bg-blue-50 text-blue-700',
    activeBg: 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white',
    border: 'border-blue-200/80 bg-gradient-to-br from-white to-blue-50/40',
  },
  'Risk Assessment Agent': {
    icon: Activity,
    bg: 'bg-rose-50 text-rose-700',
    activeBg: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white',
    border: 'border-rose-200/80 bg-gradient-to-br from-white to-rose-50/40',
  },
  'Doctor Recommendation Agent': {
    icon: UserCheck,
    bg: 'bg-teal-50 text-teal-700',
    activeBg: 'bg-gradient-to-br from-teal-500 to-emerald-600 text-white',
    border: 'border-teal-200/80 bg-gradient-to-br from-white to-teal-50/40',
  },
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  datasets,
  localModels,
  globalModel,
  analytics,
  reports,
  agentLogs,
  onNavigate,
}) => {
  const totalRecords = datasets.reduce((sum, d) => sum + d.records.length, 0);
  const avgLocalAcc =
    localModels.length > 0
      ? localModels.reduce((a, b) => a + b.commonTestAccuracy, 0) / localModels.length
      : 0;
  const bestLocalAcc =
    localModels.length > 0
      ? Math.max(...localModels.map((m) => m.commonTestAccuracy))
      : 0;
  const fedGain = globalModel ? globalModel.globalAccuracy - bestLocalAcc : 0;

  const accuracyChartItems: AccuracyBarItem[] = globalModel
    ? [
        ...localModels.map((m, idx) => ({
          label: m.hospitalName,
          shortLabel: m.hospitalName.length > 14 ? `Node ${idx + 1}` : m.hospitalName,
          accuracy: m.commonTestAccuracy,
          isGlobal: false,
        })),
        {
          label: 'Aggregated Global Model (FedAvg)',
          shortLabel: 'Global Model',
          accuracy: globalModel.globalAccuracy,
          isGlobal: true,
        },
      ]
    : [];

  const getAgentRuntimeStatus = (agentName: string): { state: string; detail: string } => {
    switch (agentName) {
      case 'Data Preprocessing Agent':
        return datasets.length > 0
          ? {
              state: `${datasets.length} Active`,
              detail: `Validated ${totalRecords.toLocaleString()} records across ${datasets.length} dataset(s).`,
            }
          : {
              state: 'Standby',
              detail: 'Validates 13 required columns, removes duplicates, and imputes missing values.',
            };
      case 'Training Agent':
        return localModels.length > 0
          ? {
              state: `${localModels.length} Trained`,
              detail: `Random Forests evaluated on held-out split (avg ${(avgLocalAcc * 100).toFixed(1)}%).`,
            }
          : {
              state: 'Standby',
              detail: 'Trains individual Random Forest models locally after you click TRAIN MODELS.',
            };
      case 'Aggregation Agent':
        return globalModel
          ? {
              state: `${(globalModel.globalAccuracy * 100).toFixed(1)}% Global`,
              detail: `Blended ${datasets.length} node models across ${globalModel.rounds} private rounds.`,
            }
          : {
              state: 'Standby',
              detail: 'Combines local model learning via Federated Averaging without raw data transfer.',
            };
      case 'Analytics Agent':
        return analytics
          ? {
              state: `${analytics.totalPatients.toLocaleString()} Rows`,
              detail: `Computed distributions across ${analytics.totalHospitals} datasets and ${analytics.totalDiseaseCategories} conditions.`,
            }
          : {
              state: 'Standby',
              detail: 'Calculates live gender, disease, and clinical vital statistics from uploaded files.',
            };
      case 'Prediction Agent':
        return reports.length > 0
          ? {
              state: `${reports.length} Predicted`,
              detail: `Latest prediction: ${reports[0].predictedDisease} via Global Model.`,
            }
          : globalModel
            ? { state: 'Ready', detail: 'Global Model loaded and ready for patient screening.' }
            : { state: 'Awaiting Model', detail: 'Predicts disease categories using the trained Global Model.' };
      case 'Risk Assessment Agent':
        return reports.length > 0
          ? {
              state: reports[0].riskCategory,
              detail: `Latest calibrated model probability: ${reports[0].riskPercentage}%.`,
            }
          : {
              state: 'Standby',
              detail: 'Evaluates calibrated risk percentage, tier, and key clinical drivers.',
            };
      case 'Doctor Recommendation Agent':
        return reports.length > 0
          ? {
              state: 'Active',
              detail: `Latest specialist matched: ${reports[0].recommendedSpecialist}.`,
            }
          : {
              state: 'Standby',
              detail: 'Matches predictions to medical specialists, emergency alerts, and lifestyle guidance.',
            };
      default:
        return { state: 'Standby', detail: '' };
    }
  };

  const journeySteps = [
    {
      num: '01',
      title: 'Upload Datasets',
      desc: datasets.length >= 2 ? `${datasets.length} datasets ready` : 'Add 2+ Excel files',
      done: datasets.length >= 2,
      target: 'upload' as NavSection,
    },
    {
      num: '02',
      title: 'Train & Aggregate',
      desc: globalModel ? `${(globalModel.globalAccuracy * 100).toFixed(1)}% global accuracy` : 'Local + FedAvg',
      done: Boolean(globalModel),
      target: 'train' as NavSection,
    },
    {
      num: '03',
      title: 'Clinical Analytics',
      desc: analytics ? `${analytics.totalPatients.toLocaleString()} records analyzed` : 'Live cohort stats',
      done: Boolean(analytics),
      target: 'analytics' as NavSection,
    },
    {
      num: '04',
      title: 'Predict & PDF Report',
      desc: reports.length > 0 ? `${reports.length} report(s) exported` : 'Risk & specialist',
      done: reports.length > 0,
      target: 'predict' as NavSection,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Vibrant Clinical Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-700 to-cyan-600 text-white p-6 lg:p-8 shadow-sm">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          <div className="xl:col-span-8 space-y-3">
            <p className="text-xs font-semibold text-cyan-200 tracking-wide">
              Federated Healthcare Analytics · Seven-Agent Collaborative AI
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              Early Disease Prediction & Risk Assessment Without Sharing Raw Patient Records
            </h2>
            <p className="text-sm sm:text-base text-blue-50 leading-relaxed max-w-3xl">
              Upload two or more clinical Excel datasets, train local Random Forest models privately,
              blend them into one stronger Global Model using Federated Averaging, explore live
              clinical analytics, and generate downloadable patient PDF reports.
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-blue-900 bg-white hover:bg-cyan-50 rounded-xl shadow-xs transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="h-4 w-4 text-blue-700" />
                {datasets.length === 0 ? 'Upload Datasets' : 'Manage Datasets'}
              </button>

              {datasets.length >= 2 && (
                <button
                  type="button"
                  onClick={() => onNavigate('train')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-900/60 hover:bg-indigo-900/80 border border-white/25 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Cpu className="h-4 w-4 text-cyan-300" />
                  {globalModel ? 'Re-Train Models' : 'Train Models'}
                </button>
              )}

              {globalModel && (
                <button
                  type="button"
                  onClick={() => onNavigate('predict')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-emerald-400 hover:bg-emerald-300 rounded-xl shadow-xs transition-colors whitespace-nowrap"
                >
                  <Stethoscope className="h-4 w-4" />
                  Predict Disease
                </button>
              )}
            </div>
          </div>

          <div className="xl:col-span-4 bg-slate-950/25 backdrop-blur-sm border border-white/20 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-cyan-200">
                Privacy & Federation Summary
              </span>
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-white/15 rounded-lg p-3">
                <p className="text-[11px] text-cyan-100">Connected Nodes</p>
                <p className="font-display text-2xl font-bold tabular-nums mt-0.5">
                  {datasets.length}
                </p>
              </div>
              <div className="bg-white/15 rounded-lg p-3">
                <p className="text-[11px] text-cyan-100">Patient Rows Shared</p>
                <p className="font-display text-2xl font-bold tabular-nums text-emerald-300 mt-0.5">
                  0
                </p>
              </div>
            </div>
            <div className="text-xs text-blue-100 flex items-center justify-between pt-2 border-t border-white/15">
              <span>Global Model Status</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {globalModel
                  ? `${(globalModel.globalAccuracy * 100).toFixed(2)}% Accuracy`
                  : datasets.length >= 2
                    ? 'Ready to Train'
                    : 'Upload ≥ 2 Datasets'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-white/20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {journeySteps.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => onNavigate(s.target)}
              className="text-left bg-white/15 hover:bg-white/20 border border-white/20 rounded-xl p-3.5 transition-colors flex items-start justify-between gap-2"
            >
              <div>
                <p className="text-[11px] font-mono text-cyan-200">Step {s.num}</p>
                <p className="text-sm font-semibold text-white mt-0.5">{s.title}</p>
                <p className="text-xs text-blue-100 mt-0.5">{s.desc}</p>
              </div>
              {s.done ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
              ) : (
                <ArrowRight className="h-4 w-4 text-cyan-200 shrink-0 mt-0.5" />
              )}
            </button>
          ))}
        </div>
      </section>

      {/* 4 Color-Themed KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-white to-cyan-50/70 border border-cyan-200 rounded-xl p-5 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-cyan-800">Uploaded Datasets</span>
            <div className="p-2 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 text-white">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {datasets.length}
            </p>
            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
              {totalRecords.toLocaleString()} total records · Min 2 required
            </p>
          </div>
          <div className="mt-3 w-full h-2 bg-cyan-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full transition-all"
              style={{ width: `${Math.min(100, (datasets.length / 2) * 100)}%` }}
            />
          </div>
        </div>

        <div className="bg-gradient-to-br from-white to-violet-50/70 border border-violet-200 rounded-xl p-5 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-violet-800">Local Random Forests</span>
            <div className="p-2 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 text-white">
              <Cpu className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {localModels.length}
            </p>
            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
              {localModels.length > 0
                ? `Avg Test Accuracy: ${(avgLocalAcc * 100).toFixed(2)}%`
                : 'Independent per-node classifiers'}
            </p>
          </div>
          <div className="mt-3 w-full h-2 bg-violet-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-indigo-600 rounded-full transition-all"
              style={{ width: `${localModels.length > 0 ? Math.round(avgLocalAcc * 100) : 0}%` }}
            />
          </div>
        </div>

        <div className="bg-gradient-to-br from-white to-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">Global Federated Model</span>
            <div className="p-2 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
              <Network className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums">
              {globalModel ? `${(globalModel.globalAccuracy * 100).toFixed(2)}%` : '—'}
            </p>
            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
              {globalModel
                ? `${fedGain >= 0 ? '+' : ''}${(fedGain * 100).toFixed(2)}% vs best local · ${globalModel.rounds} rounds`
                : '14-round collaborative aggregation'}
            </p>
          </div>
          <div className="mt-3 w-full h-2 bg-emerald-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full transition-all"
              style={{
                width: `${globalModel ? Math.round(globalModel.globalAccuracy * 100) : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="bg-gradient-to-br from-white to-amber-50/70 border border-amber-200 rounded-xl p-5 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800">Patient PDF Reports</span>
            <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500 to-rose-500 text-white">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {reports.length}
            </p>
            <p className="text-xs text-slate-600 mt-0.5 truncate">
              {reports.length > 0
                ? `Latest: ${reports[0].predictedDisease} (${reports[0].riskCategory})`
                : 'Ready after global model training'}
            </p>
          </div>
          <div className="mt-3 w-full h-2 bg-amber-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-rose-500 rounded-full transition-all"
              style={{ width: `${reports.length > 0 ? 100 : 0}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main Analytics & Visual Charts Row */}
      {globalModel && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Local Models vs Global Model Accuracy
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Evaluated on {globalModel.commonTestSamples.toLocaleString()} held-out test records
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('accuracy')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap"
              >
                Details <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <AccuracyComparisonChart items={accuracyChartItems} />
          </section>

          <section className="bg-white border border-emerald-100 rounded-xl p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Federated Learning Convergence (14 Rounds)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  How global model accuracy improves across collaborative training rounds
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('federated')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 whitespace-nowrap"
              >
                Explore <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <FederatedConvergenceChart rounds={globalModel.roundHistory} />
          </section>
        </div>
      )}

      {/* Cohort Analytics + Active Nodes & Live Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
          {analytics ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Live Cohort Disease & Gender Overview
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Calculated dynamically from {analytics.totalPatients.toLocaleString()} uploaded
                    patient records
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  Full Analytics <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <GenderDoughnutChart
                  maleCount={analytics.maleCount}
                  femaleCount={analytics.femaleCount}
                  malePercentage={analytics.malePercentage}
                  femalePercentage={analytics.femalePercentage}
                />
                <DistributionBarList items={analytics.diseaseDistribution} multiColor />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  How the Multi-Agent Federated System Works
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload 2 or more Excel datasets to activate live analytics and model training
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    step: '01. Upload 2 to Many Datasets',
                    desc: 'Upload any 2+ clinical Excel files. Data Preprocessing Agent checks all 13 columns, removes duplicates, and cleans missing values.',
                    action: 'Upload Datasets',
                    target: 'upload' as NavSection,
                    cardStyle: 'border-cyan-200 bg-gradient-to-br from-cyan-50/60 to-white',
                    btnStyle: 'text-cyan-700 hover:text-cyan-800',
                  },
                  {
                    step: '02. Train Local & Global Models',
                    desc: 'Training Agent builds local Random Forests while Aggregation Agent combines learned knowledge over 14 private Federated Learning rounds.',
                    action: 'Train Models',
                    target: 'train' as NavSection,
                    cardStyle: 'border-violet-200 bg-gradient-to-br from-violet-50/60 to-white',
                    btnStyle: 'text-violet-700 hover:text-violet-800',
                  },
                  {
                    step: '03. Dynamic Clinical Analytics',
                    desc: 'Analytics Agent instantly charts gender split, disease breakdown, node comparisons, and blood pressure, sugar, cholesterol & BMI.',
                    action: 'View Analytics',
                    target: 'analytics' as NavSection,
                    cardStyle: 'border-amber-200 bg-gradient-to-br from-amber-50/60 to-white',
                    btnStyle: 'text-amber-700 hover:text-amber-800',
                  },
                  {
                    step: '04. Prediction, Risk & PDF Report',
                    desc: 'Prediction, Risk Assessment, and Doctor Recommendation agents classify patients, flag emergencies, and export clean PDF reports.',
                    action: 'Predict Disease',
                    target: 'predict' as NavSection,
                    cardStyle: 'border-emerald-200 bg-gradient-to-br from-emerald-50/60 to-white',
                    btnStyle: 'text-emerald-700 hover:text-emerald-800',
                  },
                ].map((card) => (
                  <div
                    key={card.step}
                    className={`border rounded-xl p-4 flex flex-col justify-between ${card.cardStyle}`}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{card.step}</p>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{card.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(card.target)}
                      className={`mt-3 inline-flex items-center gap-1 text-xs font-semibold ${card.btnStyle}`}
                    >
                      {card.action} <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Active Nodes & Agent Activity Stream */}
        <section className="xl:col-span-5 bg-white border border-blue-100 rounded-xl p-6 flex flex-col justify-between space-y-5 shadow-2xs">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Uploaded Dataset Nodes ({datasets.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Private local nodes connected to the Global Model
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800"
              >
                + Upload
              </button>
            </div>

            {datasets.length === 0 ? (
              <div className="border border-dashed border-blue-300 bg-blue-50/40 rounded-xl p-5 text-center space-y-2.5">
                <p className="text-xs text-slate-700">
                  No datasets uploaded yet. Upload 2 or more Excel files to begin.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 rounded-lg transition-all"
                >
                  Upload Datasets
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-52 overflow-y-auto">
                {datasets.map((ds) => {
                  const local = localModels.find((m) => m.hospitalId === ds.hospitalId);
                  return (
                    <div
                      key={ds.hospitalId}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Lock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {ds.hospitalName}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 truncate">
                            {ds.fileName}
                          </p>
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <p className="text-xs font-semibold text-slate-900">
                          {ds.records.length.toLocaleString()} rows
                        </p>
                        <p className="text-[11px] text-blue-700 font-semibold">
                          {local ? `${(local.commonTestAccuracy * 100).toFixed(1)}% acc` : 'Ready'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-800 mb-2">
              Live Multi-Agent Execution Log
            </p>
            {agentLogs.length === 0 ? (
              <p className="text-xs text-slate-500">
                Agent actions will stream here as you upload datasets, train models, and run
                predictions.
              </p>
            ) : (
              <div className="space-y-2 max-h-36 overflow-y-auto">
                {agentLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="text-xs bg-gradient-to-r from-blue-50/70 to-cyan-50/50 border border-blue-100 rounded-lg px-3 py-2"
                  >
                    <span className="font-semibold text-blue-800">{log.agentName}:</span>{' '}
                    <span className="text-slate-700">{log.action}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 7 Multi-Agent AI Architecture Grid (Color-Coded) */}
      <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
        <div className="mb-5">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Multi-Agent AI Subsystem Status (7 Autonomous Agents)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Each agent executes a specialized clinical analytics or machine learning role
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {MULTI_AGENT_ROLES.map((agent, idx) => {
            const style = AGENT_STYLES[agent.name] ?? AGENT_STYLES['Prediction Agent'];
            const Icon = style.icon;
            const runtime = getAgentRuntimeStatus(agent.name);
            const isActive =
              runtime.state !== 'Standby' && runtime.state !== 'Awaiting Model';

            return (
              <div
                key={agent.name}
                className={`border rounded-xl p-4 flex flex-col justify-between ${style.border}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          isActive ? style.activeBg : style.bg
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        0{idx + 1}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-mono font-semibold ${
                        isActive ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {isActive && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {runtime.state}
                    </span>
                  </div>
                  <h4 className="font-display text-sm font-bold text-slate-900">
                    {agent.name}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{runtime.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
