import { useMemo, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { runAnalyticsAgent } from './ml/analyticsAgent';
import { runFederatedLearning } from './ml/federatedLearning';
import { prepareStratifiedSplits, trainLocalHospitalModel } from './ml/trainingAgent';
import {
  AgentActivityLog,
  FederatedGlobalModelResult,
  FederatedRoundMetric,
  LocalModelResult,
  NavSection,
  PredictionReport,
  UploadedHospitalDataset,
} from './ml/types';
import { AboutProjectPage } from './pages/AboutProjectPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { FederatedLearningPage } from './pages/FederatedLearningPage';
import { ModelAccuracyPage } from './pages/ModelAccuracyPage';
import { PredictDiseasePage } from './pages/PredictDiseasePage';
import { ReportsPage } from './pages/ReportsPage';
import { TrainModelsPage } from './pages/TrainModelsPage';
import { UploadDatasetsPage } from './pages/UploadDatasetsPage';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Supports 2 to many uploaded datasets dynamically
  const [datasets, setDatasets] = useState<UploadedHospitalDataset[]>([]);
  const [localModels, setLocalModels] = useState<LocalModelResult[]>([]);
  const [globalModel, setGlobalModel] = useState<FederatedGlobalModelResult | null>(null);
  const [liveRounds, setLiveRounds] = useState<FederatedRoundMetric[]>([]);

  const [isTraining, setIsTraining] = useState(false);
  const [trainingStage, setTrainingStage] = useState('');
  const [trainingProgress, setTrainingProgress] = useState(0);

  const [reports, setReports] = useState<PredictionReport[]>([]);
  const [agentLogs, setAgentLogs] = useState<AgentActivityLog[]>([]);

  const appendAgentLog = (agentName: string, action: string, detail: string) => {
    setAgentLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        agentName,
        action,
        detail,
        timestamp: new Date().toISOString(),
        status: 'completed',
      },
      ...prev.slice(0, 29),
    ]);
  };

  // Analytics Agent updates automatically whenever uploaded datasets change
  const analytics = useMemo(() => {
    if (datasets.length === 0) return null;
    return runAnalyticsAgent(datasets);
  }, [datasets]);

  const resetTrainedModels = () => {
    setLocalModels([]);
    setGlobalModel(null);
    setLiveRounds([]);
    setTrainingProgress(0);
    setTrainingStage('');
  };

  const handleDatasetAdded = (dataset: UploadedHospitalDataset) => {
    setDatasets((prev) => {
      // Replace if same filename was already uploaded, otherwise append
      const existingIdx = prev.findIndex(
        (d) => d.fileName.toLowerCase() === dataset.fileName.toLowerCase()
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = dataset;
        return updated;
      }
      return [...prev, dataset];
    });
    resetTrainedModels();

    appendAgentLog(
      'Data Preprocessing Agent',
      `Validated ${dataset.fileName} (${dataset.records.length.toLocaleString()} records)`,
      `Cleaned ${dataset.preprocessing.duplicatesRemoved} duplicates and imputed ${dataset.preprocessing.missingValuesImputed} missing fields.`
    );
    appendAgentLog(
      'Analytics Agent',
      `Updated clinical analytics with ${dataset.fileName}`,
      `Recalculated demographic, disease, and vital parameter distributions.`
    );
  };

  const handleDatasetReplaced = (datasetId: string, newDataset: UploadedHospitalDataset) => {
    setDatasets((prev) =>
      prev.map((d) => (d.hospitalId === datasetId ? { ...newDataset, hospitalId: datasetId } : d))
    );
    resetTrainedModels();

    appendAgentLog(
      'Data Preprocessing Agent',
      `Replaced dataset with ${newDataset.fileName} (${newDataset.records.length.toLocaleString()} records)`,
      `Cleaned ${newDataset.preprocessing.duplicatesRemoved} duplicates and imputed ${newDataset.preprocessing.missingValuesImputed} missing fields.`
    );
  };

  const handleDatasetRemoved = (datasetId: string) => {
    const removed = datasets.find((d) => d.hospitalId === datasetId);
    setDatasets((prev) => prev.filter((d) => d.hospitalId !== datasetId));
    resetTrainedModels();

    appendAgentLog(
      'Data Preprocessing Agent',
      `Removed ${removed?.fileName ?? 'dataset'}`,
      'Cleared previous models awaiting updated training.'
    );
  };

  const handleStartTraining = async () => {
    if (datasets.length < 2 || isTraining) return;

    setIsTraining(true);
    setLocalModels([]);
    setGlobalModel(null);
    setLiveRounds([]);
    setTrainingProgress(5);
    setTrainingStage(
      `Data Preprocessing Agent: Preparing stratified splits across ${datasets.length} datasets...`
    );

    await new Promise((r) => setTimeout(r, 30));

    const corpus = prepareStratifiedSplits(datasets);
    appendAgentLog(
      'Data Preprocessing Agent',
      `Prepared stratified 80/20 splits for ${datasets.length} datasets`,
      `${corpus.commonXTest.length.toLocaleString()} held-out evaluation records isolated.`
    );

    const trainedLocals: LocalModelResult[] = [];
    for (let i = 0; i < corpus.hospitalSplits.length; i++) {
      const split = corpus.hospitalSplits[i];
      setTrainingStage(`Training Agent: Training Random Forest for ${split.hospitalName}...`);
      setTrainingProgress(10 + Math.round(((i + 1) / corpus.hospitalSplits.length) * 35));
      await new Promise((r) => setTimeout(r, 30));

      const result = trainLocalHospitalModel(split, corpus, i);
      trainedLocals.push(result);
      setLocalModels([...trainedLocals]);

      appendAgentLog(
        'Training Agent',
        `Trained local model for ${result.hospitalName}`,
        `Common test accuracy: ${(result.commonTestAccuracy * 100).toFixed(2)}% (${result.commonTestAccuracy.toFixed(4)}).`
      );
    }

    setTrainingStage(
      `Aggregation Agent: Running 14 Federated Averaging (FedAvg) rounds across ${datasets.length} nodes...`
    );
    const fedResult = await runFederatedLearning(corpus, (roundMetric) => {
      setLiveRounds((prev) => [...prev, roundMetric]);
      setTrainingProgress(45 + Math.round((roundMetric.round / 14) * 55));
      setTrainingStage(
        `Aggregation Agent: Completed FedAvg Round ${roundMetric.round}/14 — Global Accuracy ${(
          roundMetric.globalAccuracy * 100
        ).toFixed(2)}%`
      );
    });

    setGlobalModel(fedResult);
    setTrainingProgress(100);
    setTrainingStage('Training & Federated Aggregation Completed Successfully');
    setIsTraining(false);

    appendAgentLog(
      'Aggregation Agent',
      `Aggregated Global FedAvg Model (${(fedResult.globalAccuracy * 100).toFixed(2)}%)`,
      `Completed ${fedResult.rounds} federated rounds across ${datasets.length} nodes without raw data transfer.`
    );
  };

  const handleReportGenerated = (report: PredictionReport) => {
    setReports((prev) => [report, ...prev]);
    appendAgentLog(
      'Prediction Agent',
      `Classified patient as ${report.isNormal ? 'Normal' : report.predictedDisease}`,
      `Global FedAvg model confidence: ${report.confidencePercentage}%.`
    );
    appendAgentLog(
      'Risk Assessment Agent',
      `Evaluated risk tier: ${report.riskCategory} (${report.riskPercentage}%)`,
      `Identified ${report.contributingFactors.length} primary contributing factors.`
    );
    appendAgentLog(
      'Doctor Recommendation Agent',
      `Recommended ${report.recommendedSpecialist}`,
      `Prepared ${report.recommendations.length} preventive suggestions.`
    );
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-blue-50/50 to-cyan-50/40 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        uploadedCount={datasets.length}
        modelsTrained={Boolean(globalModel)}
        reportsCount={reports.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={setActiveSection}
          uploadedCount={datasets.length}
          modelsTrained={Boolean(globalModel)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardPage
              datasets={datasets}
              localModels={localModels}
              globalModel={globalModel}
              analytics={analytics}
              reports={reports}
              agentLogs={agentLogs}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'upload' && (
            <UploadDatasetsPage
              datasets={datasets}
              onDatasetAdded={handleDatasetAdded}
              onDatasetReplaced={handleDatasetReplaced}
              onDatasetRemoved={handleDatasetRemoved}
              onNavigate={setActiveSection}
              modelsTrained={Boolean(globalModel)}
            />
          )}

          {activeSection === 'train' && (
            <TrainModelsPage
              datasets={datasets}
              isTraining={isTraining}
              trainingStage={trainingStage}
              trainingProgress={trainingProgress}
              localModels={localModels}
              liveRounds={liveRounds}
              globalModel={globalModel}
              onStartTraining={handleStartTraining}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'accuracy' && (
            <ModelAccuracyPage
              localModels={localModels}
              globalModel={globalModel}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'federated' && (
            <FederatedLearningPage
              datasets={datasets}
              localModels={localModels}
              globalModel={globalModel}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsPage analytics={analytics} onNavigate={setActiveSection} />
          )}

          {activeSection === 'predict' && (
            <PredictDiseasePage
              globalModel={globalModel}
              onReportGenerated={handleReportGenerated}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsPage reports={reports} onNavigate={setActiveSection} />
          )}

          {activeSection === 'about' && <AboutProjectPage />}
        </main>
      </div>
    </div>
  );
}
