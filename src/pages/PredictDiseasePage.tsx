import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Info,
  RotateCcw,
  Search,
  Stethoscope,
  UserCheck,
  X,
} from 'lucide-react';
import { CircularRiskGauge } from '../components/Charts';
import { SYMPTOM_OPTIONS } from '../ml/constants';
import { downloadPatientPdfReport } from '../ml/pdfReport';
import { generateFullPatientPrediction } from '../ml/predictionPipeline';
import {
  ActivityLevel,
  FederatedGlobalModelResult,
  GenderType,
  NavSection,
  PatientInput,
  PredictionReport,
  YesNoType,
} from '../ml/types';

interface PredictDiseasePageProps {
  globalModel: FederatedGlobalModelResult | null;
  onReportGenerated: (report: PredictionReport) => void;
  onNavigate: (section: NavSection) => void;
}

interface PresetProfile {
  label: string;
  chipStyle: string;
  age: string;
  gender: GenderType;
  bloodPressure: string;
  sugarLevel: string;
  cholesterol: string;
  heartRate: string;
  bmi: string;
  smoking: YesNoType;
  alcoholConsumption: YesNoType;
  familyHistory: YesNoType;
  physicalActivity: ActivityLevel;
  selectedSymptoms: string[];
  daysSuffering: string;
}

const PRESET_PROFILES: PresetProfile[] = [
  {
    label: 'Healthy Baseline',
    chipStyle: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
    age: '35',
    gender: 'Male',
    bloodPressure: '118',
    sugarLevel: '94',
    cholesterol: '175',
    heartRate: '74',
    bmi: '23.0',
    smoking: 'No',
    alcoholConsumption: 'No',
    familyHistory: 'No',
    physicalActivity: 'Moderate',
    selectedSymptoms: [],
    daysSuffering: '2',
  },
  {
    label: 'Diabetes Profile',
    chipStyle: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
    age: '52',
    gender: 'Male',
    bloodPressure: '134',
    sugarLevel: '205',
    cholesterol: '212',
    heartRate: '82',
    bmi: '30.2',
    smoking: 'No',
    alcoholConsumption: 'No',
    familyHistory: 'Yes',
    physicalActivity: 'Low',
    selectedSymptoms: ['Excessive Thirst', 'Frequent Urination', 'Fatigue'],
    daysSuffering: '14',
  },
  {
    label: 'Heart Risk Profile',
    chipStyle: 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100',
    age: '61',
    gender: 'Male',
    bloodPressure: '154',
    sugarLevel: '122',
    cholesterol: '266',
    heartRate: '104',
    bmi: '29.2',
    smoking: 'Yes',
    alcoholConsumption: 'Yes',
    familyHistory: 'Yes',
    physicalActivity: 'Low',
    selectedSymptoms: ['Chest Pain', 'Shortness of Breath', 'Dizziness'],
    daysSuffering: '5',
  },
  {
    label: 'Hypertension Profile',
    chipStyle: 'border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100',
    age: '54',
    gender: 'Female',
    bloodPressure: '164',
    sugarLevel: '106',
    cholesterol: '218',
    heartRate: '86',
    bmi: '28.1',
    smoking: 'No',
    alcoholConsumption: 'No',
    familyHistory: 'Yes',
    physicalActivity: 'Low',
    selectedSymptoms: ['Headache', 'Dizziness'],
    daysSuffering: '10',
  },
];

export const PredictDiseasePage: React.FC<PredictDiseasePageProps> = ({
  globalModel,
  onReportGenerated,
  onNavigate,
}) => {
  const [age, setAge] = useState<string>('35');
  const [gender, setGender] = useState<GenderType>('Male');
  const [bloodPressure, setBloodPressure] = useState<string>('118');
  const [sugarLevel, setSugarLevel] = useState<string>('94');
  const [cholesterol, setCholesterol] = useState<string>('175');
  const [heartRate, setHeartRate] = useState<string>('74');
  const [bmi, setBmi] = useState<string>('23.0');
  const [smoking, setSmoking] = useState<YesNoType>('No');
  const [alcoholConsumption, setAlcoholConsumption] = useState<YesNoType>('No');
  const [familyHistory, setFamilyHistory] = useState<YesNoType>('No');
  const [physicalActivity, setPhysicalActivity] = useState<ActivityLevel>('Moderate');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [additionalSymptoms, setAdditionalSymptoms] = useState<string>('');
  const [daysSuffering, setDaysSuffering] = useState<string>('2');
  const [symptomSearch, setSymptomSearch] = useState<string>('');

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [latestReport, setLatestReport] = useState<PredictionReport | null>(null);

  const filteredSymptoms = useMemo(() => {
    const q = symptomSearch.trim().toLowerCase();
    if (!q) return [...SYMPTOM_OPTIONS];
    return SYMPTOM_OPTIONS.filter((s) => s.toLowerCase().includes(q));
  }, [symptomSearch]);

  if (!globalModel) {
    return (
      <div className="bg-white border border-blue-100 rounded-xl p-8 text-center max-w-2xl mx-auto shadow-2xs">
        <Stethoscope className="h-10 w-10 text-blue-600 mx-auto mb-3" />
        <h2 className="font-display text-lg font-bold text-slate-900">
          Global Federated Model Not Trained Yet
        </h2>
        <p className="text-sm text-slate-600 mt-1.5 mb-5">
          Disease prediction requires the trained Aggregated Global Model. Upload at least two
          datasets and complete Federated Learning training first.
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

  const applyPreset = (preset: PresetProfile) => {
    setAge(preset.age);
    setGender(preset.gender);
    setBloodPressure(preset.bloodPressure);
    setSugarLevel(preset.sugarLevel);
    setCholesterol(preset.cholesterol);
    setHeartRate(preset.heartRate);
    setBmi(preset.bmi);
    setSmoking(preset.smoking);
    setAlcoholConsumption(preset.alcoholConsumption);
    setFamilyHistory(preset.familyHistory);
    setPhysicalActivity(preset.physicalActivity);
    setSelectedSymptoms(preset.selectedSymptoms);
    setAdditionalSymptoms('');
    setDaysSuffering(preset.daysSuffering);
    setFormErrors({});
  };

  const toggleSymptom = (sym: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((item) => item !== sym) : [...prev, sym]
    );
  };

  const validateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    const ageNum = Number(age);
    if (!age.trim() || !Number.isInteger(ageNum) || ageNum < 1 || ageNum > 100) {
      errs.age = 'Age must be a whole number between 1 and 100 years.';
    }

    const bpNum = Number(bloodPressure);
    if (!bloodPressure.trim() || !Number.isFinite(bpNum) || bpNum < 60 || bpNum > 260) {
      errs.bloodPressure = 'Enter a valid systolic Blood Pressure between 60 and 260 mmHg.';
    }

    const sugarNum = Number(sugarLevel);
    if (!sugarLevel.trim() || !Number.isFinite(sugarNum) || sugarNum < 40 || sugarNum > 550) {
      errs.sugarLevel = 'Enter a valid Sugar Level between 40 and 550 mg/dL.';
    }

    const cholNum = Number(cholesterol);
    if (!cholesterol.trim() || !Number.isFinite(cholNum) || cholNum < 80 || cholNum > 500) {
      errs.cholesterol = 'Enter a valid Cholesterol level between 80 and 500 mg/dL.';
    }

    const hrNum = Number(heartRate);
    if (!heartRate.trim() || !Number.isFinite(hrNum) || hrNum < 35 || hrNum > 210) {
      errs.heartRate = 'Enter a valid Heart Rate between 35 and 210 bpm.';
    }

    const bmiNum = Number(bmi);
    if (!bmi.trim() || !Number.isFinite(bmiNum) || bmiNum < 10 || bmiNum > 65) {
      errs.bmi = 'Enter a valid BMI between 10.0 and 65.0 kg/m².';
    }

    const daysNum = Number(daysSuffering);
    if (
      !daysSuffering.trim() ||
      !Number.isInteger(daysNum) ||
      daysNum < 1 ||
      daysNum > 3650
    ) {
      errs.daysSuffering = 'Days suffering must be a positive integer between 1 and 3,650 days.';
    }

    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const input: PatientInput = {
      age: ageNum,
      gender,
      bloodPressure: Math.round(bpNum),
      sugarLevel: Math.round(sugarNum),
      cholesterol: Math.round(cholNum),
      heartRate: Math.round(hrNum),
      bmi: Number(bmiNum.toFixed(1)),
      smoking,
      alcoholConsumption,
      familyHistory,
      physicalActivity,
      selectedSymptoms,
      additionalSymptoms: additionalSymptoms.trim(),
      daysSuffering: daysNum,
    };

    const report = generateFullPatientPrediction(globalModel, input);
    setLatestReport(report);
    onReportGenerated(report);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Patient Input Form */}
        <form
          onSubmit={validateAndSubmit}
          noValidate
          className="xl:col-span-6 bg-white border border-blue-100 rounded-xl p-6 space-y-5 shadow-2xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Patient Health Information Input
              </h2>
              <p className="text-xs text-blue-700 font-medium mt-0.5">
                Analyzed by Global FedAvg Model ({(globalModel.globalAccuracy * 100).toFixed(2)}%
                test accuracy)
              </p>
            </div>
            <button
              type="button"
              onClick={() => applyPreset(PRESET_PROFILES[0])}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 self-start sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Baseline
            </button>
          </div>

          {/* Colorful Quick Clinical Test Presets */}
          <div className="bg-gradient-to-r from-slate-50 to-blue-50/50 border border-slate-200 rounded-xl p-3">
            <p className="text-[11px] font-semibold text-slate-600 mb-2">
              Quick Clinical Test Profiles (or enter custom values below):
            </p>
            <div className="flex flex-wrap gap-2">
              {PRESET_PROFILES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`px-3 py-1.5 text-xs font-semibold border rounded-lg transition-colors ${preset.chipStyle}`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Numeric & Demographic Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Age (1–100 years) *
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono tabular-nums"
              />
              {formErrors.age && (
                <p className="mt-1 text-xs text-red-600">{formErrors.age}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {(['Male', 'Female'] as GenderType[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setGender(opt)}
                    className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      gender === opt
                        ? opt === 'Male'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-pink-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Blood Pressure (Systolic mmHg) *
              </label>
              <input
                type="number"
                value={bloodPressure}
                onChange={(e) => setBloodPressure(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono tabular-nums"
              />
              {formErrors.bloodPressure && (
                <p className="mt-1 text-xs text-red-600">{formErrors.bloodPressure}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sugar Level (mg/dL) *
              </label>
              <input
                type="number"
                value={sugarLevel}
                onChange={(e) => setSugarLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono tabular-nums"
              />
              {formErrors.sugarLevel && (
                <p className="mt-1 text-xs text-red-600">{formErrors.sugarLevel}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cholesterol (mg/dL) *
              </label>
              <input
                type="number"
                value={cholesterol}
                onChange={(e) => setCholesterol(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono tabular-nums"
              />
              {formErrors.cholesterol && (
                <p className="mt-1 text-xs text-red-600">{formErrors.cholesterol}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Heart Rate (bpm) *
              </label>
              <input
                type="number"
                value={heartRate}
                onChange={(e) => setHeartRate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono tabular-nums"
              />
              {formErrors.heartRate && (
                <p className="mt-1 text-xs text-red-600">{formErrors.heartRate}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                BMI (kg/m²) *
              </label>
              <input
                type="number"
                step="0.1"
                value={bmi}
                onChange={(e) => setBmi(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono tabular-nums"
              />
              {formErrors.bmi && (
                <p className="mt-1 text-xs text-red-600">{formErrors.bmi}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Number of Days Suffering *
              </label>
              <input
                type="number"
                min={1}
                max={3650}
                value={daysSuffering}
                onChange={(e) => setDaysSuffering(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono tabular-nums"
              />
              {formErrors.daysSuffering && (
                <p className="mt-1 text-xs text-red-600">{formErrors.daysSuffering}</p>
              )}
            </div>
          </div>

          {/* Explicit Yes/No Lifestyle & Medical History Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Smoking (Yes / No) *
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {(['Yes', 'No'] as YesNoType[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSmoking(opt)}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                      smoking === opt
                        ? opt === 'Yes'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Drinking / Alcohol Consumption (Yes / No) *
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {(['Yes', 'No'] as YesNoType[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAlcoholConsumption(opt)}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                      alcoholConsumption === opt
                        ? opt === 'Yes'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Family History (Yes / No) *
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
                {(['Yes', 'No'] as YesNoType[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFamilyHistory(opt)}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                      familyHistory === opt
                        ? opt === 'Yes'
                          ? 'bg-violet-600 text-white shadow-xs'
                          : 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Physical Activity *
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(['Low', 'Moderate', 'High'] as ActivityLevel[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setPhysicalActivity(opt)}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                      physicalActivity === opt
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Searchable Multi-Select Symptoms */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Symptoms (Searchable Multi-Select)
              </label>
              <span className="text-xs font-mono tabular-nums font-semibold text-blue-700">
                {selectedSymptoms.length} selected
              </span>
            </div>

            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={symptomSearch}
                onChange={(e) => setSymptomSearch(e.target.value)}
                placeholder="Search symptoms (e.g., Headache, Chest Pain, Fatigue)..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {selectedSymptoms.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedSymptoms.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-md hover:bg-indigo-100"
                  >
                    {sym}
                    <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto p-2.5 border border-slate-200 rounded-lg bg-slate-50/70">
              {filteredSymptoms.map((sym) => {
                const active = selectedSymptoms.includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className={`flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-md text-left transition-colors ${
                      active
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow-2xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <Check
                      className={`h-3.5 w-3.5 shrink-0 ${active ? 'opacity-100' : 'opacity-20'}`}
                    />
                    <span className="truncate">{sym}</span>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Additional Symptoms (Optional, comma-separated)
              </label>
              <input
                type="text"
                value={additionalSymptoms}
                onChange={(e) => setAdditionalSymptoms(e.target.value)}
                placeholder="Enter any additional symptoms if applicable..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 px-5 text-sm font-bold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 hover:from-blue-700 hover:via-indigo-700 hover:to-cyan-700 rounded-xl shadow-xs transition-all"
          >
            PREDICT
          </button>
        </form>

        {/* Prediction Results Panel */}
        <div className="xl:col-span-6 space-y-5">
          {!latestReport ? (
            <div className="bg-gradient-to-br from-white to-blue-50/60 border border-blue-200 rounded-xl p-8 text-center shadow-2xs">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white flex items-center justify-center mx-auto mb-3 shadow-xs">
                <Stethoscope className="h-6 w-6" />
              </div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Enter Patient Details & Click PREDICT
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 max-w-md mx-auto leading-relaxed">
                Starts with healthy baseline values. Select symptoms or choose a clinical test
                profile above and click PREDICT to inspect risk, specialist guidance, and export
                your PDF report.
              </p>
            </div>
          ) : (
            <>
              {latestReport.emergencyWarning && (
                <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-xl p-4 flex items-start gap-3 shadow-sm">
                  <AlertTriangle className="h-5 w-5 text-amber-200 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold">Emergency Medical Attention Advisory</p>
                    <p className="text-xs text-red-50 mt-0.5 leading-relaxed">
                      {latestReport.emergencyWarning}
                    </p>
                  </div>
                </div>
              )}

              <section
                className={`bg-white rounded-xl p-6 border shadow-2xs ${
                  latestReport.isNormal
                    ? 'border-emerald-200 bg-gradient-to-br from-white to-emerald-50/40'
                    : latestReport.riskCategory === 'High Risk'
                      ? 'border-rose-200 bg-gradient-to-br from-white to-rose-50/40'
                      : 'border-amber-200 bg-gradient-to-br from-white to-amber-50/40'
                }`}
              >
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="shrink-0">
                    <CircularRiskGauge
                      percentage={latestReport.riskPercentage}
                      riskCategory={latestReport.riskCategory}
                    />
                  </div>

                  <div className="flex-1 space-y-2.5">
                    <p className="text-xs font-semibold text-blue-700">
                      Global Model Classification
                    </p>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {latestReport.isNormal
                        ? 'Normal / No specific disease indicated by the model'
                        : `Possible Disease Detected: ${latestReport.predictedDisease}`}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {latestReport.isNormal
                        ? latestReport.patientInput.selectedSymptoms.length > 0
                          ? `Reported symptom(s) (${latestReport.patientInput.selectedSymptoms.join(
                              ', '
                            )}) paired with your current vital readings do not match a chronic disease signature in the model. Consult a General Physician if symptoms persist—this statistical result does not guarantee complete health.`
                          : 'No specific disease category was identified by the trained global model from these inputs. However, this statistical output does not guarantee complete health—consult a clinician if symptoms persist.'
                        : `Estimated model probability for ${latestReport.predictedDisease}: ${latestReport.confidencePercentage}%.`}
                    </p>

                    {latestReport.uncertaintyNote && (
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                        {latestReport.uncertaintyNote}
                      </div>
                    )}

                    <div className="pt-1 flex items-start gap-2 text-[11px] text-slate-500">
                      <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                      <span>
                        Disclaimer: Model prediction probability reflects statistical pattern
                        confidence from training data and is not equivalent to a clinically
                        validated medical risk score.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-200/70">
                  <p className="text-xs font-semibold text-slate-700 mb-2.5">
                    Class Probability Breakdown (Global FedAvg Model)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {latestReport.allClassProbabilities.map((item) => (
                      <div
                        key={item.disease}
                        className={`p-2.5 rounded-lg border text-xs ${
                          item.disease === latestReport.predictedDisease
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-600 shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-medium truncate">{item.disease}</span>
                          <span className="font-mono tabular-nums font-bold">
                            {item.probability}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="bg-white border border-indigo-100 rounded-xl p-6 shadow-2xs">
                <h4 className="font-display text-sm font-bold text-slate-900 mb-3">
                  Main Contributing Factors (Model Attribution)
                </h4>
                {latestReport.contributingFactors.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Parameters fall close to baseline population averages without a single dominant
                    driver.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {latestReport.contributingFactors.map((f) => (
                      <div key={f.feature} className="py-2 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-semibold text-slate-900">{f.feature}</span>
                          <span className="text-slate-500 ml-2">({f.patientValue})</span>
                        </div>
                        <span
                          className={`font-mono tabular-nums font-bold ${
                            f.impactScore >= 0 ? 'text-indigo-700' : 'text-emerald-700'
                          }`}
                        >
                          {f.impactScore >= 0 ? '+' : ''}
                          {f.impactScore}% impact
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-gradient-to-br from-white to-teal-50/50 border border-teal-200 rounded-xl p-6 space-y-4 shadow-2xs">
                <div className="flex items-start gap-3 pb-4 border-b border-teal-100">
                  <div className="p-2.5 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shrink-0">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-teal-800">
                      Recommended Doctor Specialist
                    </p>
                    <h4 className="font-display text-base font-bold text-slate-900">
                      {latestReport.recommendedSpecialist}
                    </h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {latestReport.specialistReason}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="font-display text-sm font-bold text-slate-900 mb-2.5">
                    Personalized Health & Preventive Recommendations
                  </h4>
                  <ul className="space-y-2">
                    {latestReport.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-teal-100">
                  <button
                    type="button"
                    onClick={() => downloadPatientPdfReport(latestReport)}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-xl shadow-xs transition-all"
                  >
                    <Download className="h-4 w-4" />
                    DOWNLOAD PATIENT REPORT (PDF)
                  </button>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
