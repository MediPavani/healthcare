import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Download,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { EXPECTED_RECORDS_PER_HOSPITAL, REQUIRED_COLUMNS } from '../ml/constants';
import { parseAndValidateHospitalExcel } from '../ml/dataPreprocessingAgent';
import { NavSection, UploadedHospitalDataset } from '../ml/types';

interface UploadDatasetsPageProps {
  datasets: UploadedHospitalDataset[];
  onDatasetAdded: (dataset: UploadedHospitalDataset) => void;
  onDatasetReplaced: (datasetId: string, newDataset: UploadedHospitalDataset) => void;
  onDatasetRemoved: (datasetId: string) => void;
  onNavigate: (section: NavSection) => void;
  modelsTrained: boolean;
}

const NODE_CARD_ACCENTS = [
  'border-cyan-200 bg-gradient-to-br from-white to-cyan-50/50',
  'border-violet-200 bg-gradient-to-br from-white to-violet-50/50',
  'border-emerald-200 bg-gradient-to-br from-white to-emerald-50/50',
  'border-amber-200 bg-gradient-to-br from-white to-amber-50/50',
  'border-rose-200 bg-gradient-to-br from-white to-rose-50/50',
  'border-indigo-200 bg-gradient-to-br from-white to-indigo-50/50',
];

function formatDatasetDisplayName(fileName: string, index: number): string {
  const clean = fileName
    .replace(/\.(xlsx|xls)$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return clean || `Dataset ${index + 1}`;
}

export const UploadDatasetsPage: React.FC<UploadDatasetsPageProps> = ({
  datasets,
  onDatasetAdded,
  onDatasetReplaced,
  onDatasetRemoved,
  onNavigate,
  modelsTrained,
}) => {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [missingColumns, setMissingColumns] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalUploadedRecords = datasets.reduce((sum, ds) => sum + ds.records.length, 0);
  const readyToTrain = datasets.length >= 2;

  const processExcelFile = async (
    file: File,
    replaceTargetId?: string
  ): Promise<boolean> => {
    const ext = file.name.toLowerCase();
    if (!ext.endsWith('.xlsx') && !ext.endsWith('.xls')) {
      setUploadError(
        `Invalid file "${file.name}". Only Excel workbooks (.xlsx or .xls) are accepted.`
      );
      setMissingColumns([]);
      return false;
    }

    const buffer = await file.arrayBuffer();
    const validation = parseAndValidateHospitalExcel(buffer);

    if (!validation.valid || !validation.records || !validation.preprocessing) {
      setUploadError(
        `${file.name}: ${validation.error || 'Dataset validation failed.'}`
      );
      setMissingColumns(validation.missingColumns ?? []);
      return false;
    }

    const datasetObj: UploadedHospitalDataset = {
      hospitalId:
        replaceTargetId ??
        `ds-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      hospitalName: formatDatasetDisplayName(file.name, datasets.length),
      fileName: file.name,
      uploadedAt: new Date().toISOString(),
      records: validation.records,
      preprocessing: validation.preprocessing,
    };

    if (replaceTargetId) {
      onDatasetReplaced(replaceTargetId, datasetObj);
    } else {
      onDatasetAdded(datasetObj);
    }
    return true;
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);
    setMissingColumns([]);
    setStatusNotice(null);
    setIsProcessing(true);

    let added = 0;
    try {
      for (const file of Array.from(files)) {
        const ok = await processExcelFile(file);
        if (ok) added++;
      }
      if (added > 0) {
        setStatusNotice(
          `Successfully validated and loaded ${added} Excel dataset(s). Click TRAIN MODELS when ready.`
        );
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Upload Hero & Dropzone */}
      <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-3xl">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Upload Clinical Datasets (.xlsx / .xls)
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Upload any <strong className="text-blue-700">2 or more</strong> Excel datasets to
              participate in Federated Learning. The Data Preprocessing Agent validates all 13
              required columns, removes duplicate rows, and imputes missing values automatically.
              Training starts only when you click{' '}
              <strong className="text-slate-900">TRAIN MODELS</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 rounded-lg shadow-xs transition-all whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              {datasets.length === 0 ? 'Upload Dataset' : 'Add More Datasets'}
            </button>

            <button
              type="button"
              disabled={!readyToTrain}
              onClick={() => onNavigate('train')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap ${
                readyToTrain
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Cpu className="h-4 w-4" />
              {modelsTrained ? 'RE-TRAIN MODELS' : 'TRAIN MODELS'}
            </button>
          </div>
        </div>

        {/* Vibrant Interactive Dropzone */}
        <label className="mt-5 flex flex-col items-center justify-center border-2 border-dashed border-blue-300 bg-gradient-to-br from-blue-50/70 via-cyan-50/40 to-indigo-50/50 hover:border-blue-500 hover:from-blue-50 hover:to-cyan-50 rounded-xl p-8 cursor-pointer transition-all">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white flex items-center justify-center mb-3 shadow-xs">
            {datasets.length === 0 ? (
              <Upload className="h-6 w-6" />
            ) : (
              <Plus className="h-6 w-6" />
            )}
          </div>
          <p className="text-sm font-bold text-slate-900">
            {isProcessing
              ? 'Validating Excel dataset(s)...'
              : 'Click to Upload Excel Dataset(s) (.xlsx or .xls)'}
          </p>
          <p className="text-xs text-slate-600 mt-1 text-center max-w-lg">
            Select 1 or multiple Excel files at once (supports 2 to many participating nodes).
            Each dataset is validated independently for the 13 required clinical columns.
          </p>
          <input
            type="file"
            accept=".xlsx,.xls"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
        </label>

        {/* Summary Metrics Strip */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Uploaded Datasets:{' '}
              <strong className="font-mono tabular-nums text-blue-700">
                {datasets.length}
              </strong>{' '}
              (Minimum 2 required)
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Total Validated Records:{' '}
              <strong className="font-mono tabular-nums text-indigo-700">
                {totalUploadedRecords.toLocaleString()}
              </strong>
            </span>
          </div>
          {readyToTrain && (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              Ready for federated training across {datasets.length} datasets
            </span>
          )}
        </div>

        {uploadError && (
          <div className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 space-y-1">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <span className="font-medium">{uploadError}</span>
            </div>
            {missingColumns.length > 0 && (
              <p className="pl-6 font-mono text-[11px] text-red-700">
                Missing Columns: {missingColumns.join(', ')}
              </p>
            )}
          </div>
        )}

        {statusNotice && !uploadError && (
          <div className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {statusNotice}
          </div>
        )}
      </section>

      {/* Dynamic Uploaded Datasets List */}
      {datasets.length > 0 && (
        <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Uploaded Datasets ({datasets.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Each uploaded file acts as an independent federated data node
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {datasets.map((ds, idx) => {
              const is2k = ds.records.length === EXPECTED_RECORDS_PER_HOSPITAL;
              const accentClass = NODE_CARD_ACCENTS[idx % NODE_CARD_ACCENTS.length];
              return (
                <div
                  key={ds.hospitalId}
                  className={`border rounded-xl p-4 flex flex-col justify-between ${accentClass}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-mono text-indigo-700 font-semibold">
                          Dataset Node {String(idx + 1).padStart(2, '0')}
                        </p>
                        <h4 className="font-display text-sm font-bold text-slate-900 truncate mt-0.5">
                          {ds.hospitalName}
                        </h4>
                        <p className="text-xs font-mono text-slate-500 truncate">{ds.fileName}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                        <CheckCircle2 className="h-4 w-4" />
                        Validated
                      </span>
                    </div>

                    <div className="mt-3 pt-3 border-t border-slate-200/70 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-slate-500">Records</p>
                        <p
                          className={`font-mono tabular-nums font-bold ${
                            is2k ? 'text-emerald-700' : 'text-slate-900'
                          }`}
                        >
                          {ds.records.length.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Duplicates</p>
                        <p className="font-mono tabular-nums font-medium text-slate-800">
                          {ds.preprocessing.duplicatesRemoved} removed
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Imputed</p>
                        <p className="font-mono tabular-nums font-medium text-slate-800">
                          {ds.preprocessing.missingValuesImputed} values
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white border border-blue-200 hover:bg-blue-50 rounded-md cursor-pointer transition-colors">
                      <RefreshCw className="h-3.5 w-3.5" />
                      Replace
                      <input
                        type="file"
                        accept=".xlsx,.xls"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setUploadError(null);
                            setMissingColumns([]);
                            setIsProcessing(true);
                            await processExcelFile(f, ds.hospitalId);
                            setIsProcessing(false);
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => onDatasetRemoved(ds.hospitalId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Required Hospital Excel Format & Empty Template */}
      <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Required Hospital Excel Format (13 Clinical Columns)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Any hospital or clinic can upload their own `.xlsx` or `.xls` dataset containing these
              exact column headers (minimum 50 rows per dataset, 2 or more datasets required).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const ws = XLSX.utils.aoa_to_sheet([[...REQUIRED_COLUMNS]]);
              const wb = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(wb, ws, 'ClinicalData');
              XLSX.writeFile(wb, 'Hospital_Dataset_Template.xlsx');
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download Blank Header Template (.xlsx)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {[
            { col: 'Age', rule: 'Integer (1 – 100)' },
            { col: 'Gender', rule: 'Male or Female' },
            { col: 'BloodPressure', rule: 'Numeric systolic (e.g. 120 or 120/80)' },
            { col: 'SugarLevel', rule: 'Numeric (mg/dL, e.g. 95)' },
            { col: 'Cholesterol', rule: 'Numeric (mg/dL, e.g. 180)' },
            { col: 'HeartRate', rule: 'Numeric (bpm, e.g. 74)' },
            { col: 'BMI', rule: 'Numeric (e.g. 24.2)' },
            { col: 'Smoking', rule: 'Yes or No' },
            { col: 'AlcoholConsumption', rule: 'Yes or No' },
            { col: 'FamilyHistory', rule: 'Yes or No' },
            { col: 'PhysicalActivity', rule: 'Low, Moderate, or High' },
            { col: 'Symptoms', rule: 'Comma-separated text or None' },
            { col: 'Disease', rule: 'Diagnosis label (e.g. Normal, Diabetes...)' },
          ].map((item) => (
            <div
              key={item.col}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/80"
            >
              <span className="font-mono font-semibold text-blue-800">{item.col}</span>
              <span className="text-slate-600 text-[11px] text-right">{item.rule}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <section className="bg-gradient-to-r from-blue-700 to-indigo-700 text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <FileSpreadsheet className="h-5 w-5 text-cyan-300 shrink-0" />
          <div className="text-xs sm:text-sm text-blue-50">
            {readyToTrain
              ? `${datasets.length} datasets validated (${totalUploadedRecords.toLocaleString()} total records). Proceed to train local and federated global models.`
              : `Upload at least ${2 - datasets.length} more Excel dataset(s) to enable model training (2 to many supported).`}
          </div>
        </div>
        <button
          type="button"
          disabled={!readyToTrain}
          onClick={() => onNavigate('train')}
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            readyToTrain
              ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-900'
              : 'bg-white/15 text-blue-200 cursor-not-allowed'
          }`}
        >
          <Cpu className="h-4 w-4" />
          TRAIN MODELS
        </button>
      </section>
    </div>
  );
};
