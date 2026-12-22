import React from 'react';
import { BarChart3, Upload } from 'lucide-react';
import {
  DistributionBarList,
  GenderDoughnutChart,
  HospitalDiseaseComparisonChart,
} from '../components/Charts';
import { DatasetAnalyticsSummary, NavSection } from '../ml/types';

interface AnalyticsPageProps {
  analytics: DatasetAnalyticsSummary | null;
  onNavigate: (section: NavSection) => void;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ analytics, onNavigate }) => {
  if (!analytics || analytics.totalPatients === 0) {
    return (
      <div className="bg-white border border-blue-100 rounded-xl p-8 text-center max-w-2xl mx-auto shadow-2xs">
        <BarChart3 className="h-10 w-10 text-blue-600 mx-auto mb-3" />
        <h2 className="font-display text-lg font-bold text-slate-900">
          No Clinical Datasets Uploaded Yet
        </h2>
        <p className="text-sm text-slate-600 mt-1.5 mb-5">
          Analytics are computed dynamically from your uploaded Excel datasets. Upload one or more
          datasets (2+ for Federated Learning) to view live statistics.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 rounded-lg transition-all"
        >
          <Upload className="h-4 w-4" />
          Upload Datasets
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* A. Overall Patient Statistics (Colorful 5-Card Strip) */}
      <section>
        <div className="mb-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            A. Overall Uploaded Dataset Statistics
          </h2>
          <p className="text-xs text-slate-500">
            Calculated dynamically by the Analytics Agent directly from uploaded Excel records
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-xl p-4 shadow-xs">
            <p className="text-xs text-blue-100">Total Patients</p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">
              {analytics.totalPatients.toLocaleString()}
            </p>
          </div>
          <div className="bg-gradient-to-br from-white to-cyan-50 border border-cyan-200 rounded-xl p-4">
            <p className="text-xs font-medium text-cyan-800">Uploaded Datasets</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {analytics.totalHospitals}
            </p>
          </div>
          <div className="bg-gradient-to-br from-white to-violet-50 border border-violet-200 rounded-xl p-4">
            <p className="text-xs font-medium text-violet-800">Disease Categories</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
              {analytics.totalDiseaseCategories}
            </p>
          </div>
          <div className="bg-gradient-to-br from-white to-blue-50 border border-blue-200 rounded-xl p-4">
            <p className="text-xs font-medium text-blue-800">Male Patients</p>
            <p className="mt-1 font-display text-2xl font-bold text-blue-700 tabular-nums">
              {analytics.maleCount.toLocaleString()}
            </p>
          </div>
          <div className="bg-gradient-to-br from-white to-pink-50 border border-pink-200 rounded-xl p-4">
            <p className="text-xs font-medium text-pink-800">Female Patients</p>
            <p className="mt-1 font-display text-2xl font-bold text-pink-600 tabular-nums">
              {analytics.femaleCount.toLocaleString()}
            </p>
          </div>
        </div>
      </section>

      {/* B. Gender-wise & C. Disease-wise Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-1">
            B. Gender-Wise Patient Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-5">
            Exact male and female counts and percentages across all uploaded datasets
          </p>
          <GenderDoughnutChart
            maleCount={analytics.maleCount}
            femaleCount={analytics.femaleCount}
            malePercentage={analytics.malePercentage}
            femalePercentage={analytics.femalePercentage}
          />
        </section>

        <section className="bg-white border border-emerald-100 rounded-xl p-6 shadow-2xs">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-1">
            C. Disease-Wise Patient Count & Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-5">
            Exact patient volume and share per condition across all uploaded files
          </p>
          <DistributionBarList items={analytics.diseaseDistribution} multiColor />
        </section>
      </div>

      {/* D. Hospital / Node Analytics */}
      <section className="bg-white border border-indigo-100 rounded-xl p-6 space-y-6 shadow-2xs">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            D. Node-Wise Patient & Disease Analytics
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Comparing patient volume, gender breakdown, average clinical vitals, and disease skew
            across uploaded datasets
          </p>
        </div>

        <HospitalDiseaseComparisonChart
          hospitals={analytics.hospitalBreakdown}
          diseaseCategories={analytics.diseaseCategories}
        />

        <div className="overflow-x-auto pt-2 border-t border-slate-100">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-600 bg-indigo-50/50">
                <th className="py-2.5 px-3 font-medium">Dataset Name</th>
                <th className="py-2.5 px-3 font-medium text-right">Patients</th>
                <th className="py-2.5 px-3 font-medium text-right">Male</th>
                <th className="py-2.5 px-3 font-medium text-right">Female</th>
                <th className="py-2.5 px-3 font-medium text-right">Avg Age</th>
                <th className="py-2.5 px-3 font-medium text-right">Avg BP</th>
                <th className="py-2.5 px-3 font-medium text-right">Avg Sugar</th>
                <th className="py-2.5 px-3 font-medium text-right">Avg BMI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {analytics.hospitalBreakdown.map((h) => (
                <tr key={h.hospitalId} className="hover:bg-blue-50/30">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">{h.hospitalName}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-indigo-700">
                    {h.totalPatients.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-blue-700">
                    {h.maleCount.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-pink-600">
                    {h.femaleCount.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                    {h.avgAge}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                    {h.avgBloodPressure}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                    {h.avgSugarLevel}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                    {h.avgBMI}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* E. Health Parameter Analytics */}
      <section className="space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            E. Clinical & Lifestyle Parameter Analytics
          </h3>
          <p className="text-xs text-slate-500">
            Aggregate clinical distributions computed dynamically across{' '}
            {analytics.totalPatients.toLocaleString()} uploaded patient records
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <div className="bg-gradient-to-br from-white to-blue-50/40 border border-blue-200 rounded-xl p-5">
            <h4 className="font-display text-sm font-bold text-blue-900 mb-3">Age Groups</h4>
            <DistributionBarList items={analytics.ageGroups} accentColor="bg-blue-600" />
          </div>

          <div className="bg-gradient-to-br from-white to-rose-50/40 border border-rose-200 rounded-xl p-5">
            <h4 className="font-display text-sm font-bold text-rose-900 mb-3">
              Blood Pressure (Systolic mmHg)
            </h4>
            <DistributionBarList items={analytics.bloodPressureRanges} accentColor="bg-rose-500" />
          </div>

          <div className="bg-gradient-to-br from-white to-amber-50/40 border border-amber-200 rounded-xl p-5">
            <h4 className="font-display text-sm font-bold text-amber-900 mb-3">
              Sugar Level (mg/dL)
            </h4>
            <DistributionBarList items={analytics.sugarRanges} accentColor="bg-amber-500" />
          </div>

          <div className="bg-gradient-to-br from-white to-violet-50/40 border border-violet-200 rounded-xl p-5">
            <h4 className="font-display text-sm font-bold text-violet-900 mb-3">
              Cholesterol (mg/dL)
            </h4>
            <DistributionBarList items={analytics.cholesterolRanges} accentColor="bg-violet-600" />
          </div>

          <div className="bg-gradient-to-br from-white to-cyan-50/40 border border-cyan-200 rounded-xl p-5">
            <h4 className="font-display text-sm font-bold text-cyan-900 mb-3">
              Body Mass Index (BMI)
            </h4>
            <DistributionBarList items={analytics.bmiCategories} accentColor="bg-cyan-600" />
          </div>

          <div className="bg-gradient-to-br from-white to-emerald-50/40 border border-emerald-200 rounded-xl p-5 space-y-4">
            <h4 className="font-display text-sm font-bold text-emerald-900">
              Lifestyle & Family History
            </h4>
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-slate-600 mb-1">Smoking Habits</p>
                <DistributionBarList items={analytics.smokingBreakdown} accentColor="bg-rose-500" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 mb-1">Alcohol Consumption</p>
                <DistributionBarList
                  items={analytics.alcoholBreakdown}
                  accentColor="bg-amber-500"
                />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 mb-1">Family History</p>
                <DistributionBarList
                  items={analytics.familyHistoryBreakdown}
                  accentColor="bg-indigo-600"
                />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 mb-1">Physical Activity</p>
                <DistributionBarList
                  items={analytics.physicalActivityBreakdown}
                  accentColor="bg-emerald-600"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
