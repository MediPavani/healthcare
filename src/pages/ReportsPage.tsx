import React from 'react';
import { Download, FileText, Stethoscope } from 'lucide-react';
import { downloadPatientPdfReport } from '../ml/pdfReport';
import { NavSection, PredictionReport } from '../ml/types';

interface ReportsPageProps {
  reports: PredictionReport[];
  onNavigate: (section: NavSection) => void;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ reports, onNavigate }) => {
  if (reports.length === 0) {
    return (
      <div className="bg-white border border-blue-100 rounded-xl p-8 text-center max-w-2xl mx-auto shadow-2xs">
        <FileText className="h-10 w-10 text-blue-600 mx-auto mb-3" />
        <h2 className="font-display text-lg font-bold text-slate-900">
          No Patient Reports Generated Yet
        </h2>
        <p className="text-sm text-slate-600 mt-1.5 mb-5">
          Run a disease prediction on the Predict Disease page to generate individual, downloadable
          PDF clinical reports. Each report is strictly isolated to that single patient entry.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('predict')}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 rounded-lg transition-all"
        >
          <Stethoscope className="h-4 w-4" />
          Go to Predict Disease
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Generated Patient Prediction Reports (Current Session)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Each PDF export includes only that individual patient&apos;s inputs, risk evaluation,
              specialist mapping, and recommendations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('predict')}
            className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-lg transition-all whitespace-nowrap shrink-0"
          >
            New Patient Assessment
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-600 bg-blue-50/50">
                <th className="py-2.5 px-3 font-medium">Report ID</th>
                <th className="py-2.5 px-3 font-medium">Generated</th>
                <th className="py-2.5 px-3 font-medium">Patient Profile</th>
                <th className="py-2.5 px-3 font-medium">Classification</th>
                <th className="py-2.5 px-3 font-medium text-right">Risk</th>
                <th className="py-2.5 px-3 font-medium">Specialist</th>
                <th className="py-2.5 px-3 font-medium text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {reports.map((rep) => {
                const riskTextClass =
                  rep.riskCategory === 'High Risk'
                    ? 'text-red-600'
                    : rep.riskCategory === 'Moderate Risk'
                      ? 'text-amber-600'
                      : 'text-emerald-600';

                return (
                  <tr key={rep.id} className="hover:bg-blue-50/30">
                    <td className="py-3 px-3 font-mono text-xs font-semibold text-indigo-700">
                      {rep.id}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500 font-mono tabular-nums">
                      {new Date(rep.generatedAt).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">
                      {rep.patientInput.age} yrs · {rep.patientInput.gender} · BP{' '}
                      {rep.patientInput.bloodPressure} · Sugar {rep.patientInput.sugarLevel}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {rep.isNormal ? 'Normal' : rep.predictedDisease}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums text-xs font-bold ${riskTextClass}`}
                    >
                      {rep.riskPercentage}% · {rep.riskCategory}
                    </td>
                    <td className="py-3 px-3 text-xs font-medium text-teal-700">
                      {rep.recommendedSpecialist}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => downloadPatientPdfReport(rep)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 rounded-md transition-all whitespace-nowrap"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download PDF
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
