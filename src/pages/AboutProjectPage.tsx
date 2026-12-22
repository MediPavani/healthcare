import React from 'react';
import { MULTI_AGENT_ROLES, REQUIRED_COLUMNS } from '../ml/constants';

const CARD_PALETTES = [
  'border-cyan-200 bg-gradient-to-br from-white to-cyan-50/50',
  'border-violet-200 bg-gradient-to-br from-white to-violet-50/50',
  'border-emerald-200 bg-gradient-to-br from-white to-emerald-50/50',
  'border-blue-200 bg-gradient-to-br from-white to-blue-50/50',
  'border-rose-200 bg-gradient-to-br from-white to-rose-50/50',
  'border-teal-200 bg-gradient-to-br from-white to-teal-50/50',
  'border-amber-200 bg-gradient-to-br from-white to-amber-50/50',
];

export const AboutProjectPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-5xl">
      <section className="bg-gradient-to-r from-blue-700 via-indigo-700 to-cyan-600 text-white rounded-2xl p-6 space-y-3 shadow-sm">
        <p className="text-xs font-semibold text-cyan-200">
          B.Tech Computer Science Major Project
        </p>
        <h2 className="font-display text-2xl font-bold">
          Federated Healthcare Analytics Using Multi-Agent AI for Early Disease Prediction and Risk
          Assessment
        </h2>
        <p className="text-sm text-blue-50 leading-relaxed">
          This system demonstrates privacy-preserving collaborative machine learning across two or
          more independent clinical datasets. Rather than pooling sensitive patient spreadsheets on
          a central server, each dataset node trains locally and shares only model parameter updates
          via Federated Averaging (FedAvg).
        </p>
      </section>

      <section className="bg-white border border-blue-100 rounded-xl p-6 shadow-2xs">
        <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
          Multi-Agent AI System Components
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MULTI_AGENT_ROLES.map((agent, i) => (
            <div
              key={agent.name}
              className={`border rounded-xl p-4 ${CARD_PALETTES[i % CARD_PALETTES.length]}`}
            >
              <p className="text-sm font-bold text-slate-900">
                0{i + 1}. {agent.name}
              </p>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{agent.responsibility}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-gradient-to-br from-white to-cyan-50/40 border border-cyan-200 rounded-xl p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            Supported Dataset Schema & Flexibility
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Upload any <strong>2 to many</strong> Excel (.xlsx / .xls) clinical datasets from
            participating hospitals or clinics. All preprocessing, local training, and federated
            averaging run directly on your uploaded files.
          </p>
          <div className="pt-2 border-t border-cyan-100">
            <p className="text-xs font-semibold text-cyan-900 mb-1.5">
              13 Required Columns (Exact Names)
            </p>
            <p className="font-mono text-[11px] text-slate-700 bg-white border border-cyan-200 rounded-lg p-3 leading-relaxed">
              {REQUIRED_COLUMNS.join(', ')}
            </p>
          </div>
        </section>

        <section className="bg-gradient-to-br from-white to-violet-50/40 border border-violet-200 rounded-xl p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            Machine Learning & Federated Methodology
          </h3>
          <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
            <li>
              <strong className="text-violet-900">Local Node Models:</strong> Random Forest
              Classifiers (22 decision trees, Gini impurity, max depth 7) trained independently on
              each node&apos;s 80% local split.
            </li>
            <li>
              <strong className="text-indigo-900">Federated Global Model:</strong> Softmax
              Multi-Layer Perceptron trained collaboratively over 14 Federated Averaging (FedAvg)
              rounds without sharing raw patient records.
            </li>
            <li>
              <strong className="text-emerald-900">Fair Evaluation Protocol:</strong> All local
              models and the aggregated global model are evaluated on the identical held-out 20%
              multi-node test benchmark.
            </li>
            <li>
              <strong className="text-slate-900">Data Privacy Guarantee:</strong> Uploaded hospital
              workbooks stay inside your local browser session and raw patient rows are never pooled
              into a central database.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
};
