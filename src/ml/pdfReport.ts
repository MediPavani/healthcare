import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PredictionReport } from './types';

export function downloadPatientPdfReport(report: PredictionReport): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;

  // Header Banner
  doc.setFillColor(29, 78, 216); // Medical Blue #1D4ED8
  doc.rect(0, 0, pageWidth, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Federated Healthcare Analytics Using Multi-Agent AI', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Early Disease Prediction & Clinical Risk Assessment Report', margin, 18.5);

  const formattedDate = new Date(report.generatedAt).toLocaleString();
  doc.setFontSize(8.5);
  doc.text(`Report ID: ${report.id}   |   Generated: ${formattedDate}`, margin, 25);

  let cursorY = 38;

  // Section 1: Patient Information Table
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Patient Clinical & Lifestyle Profile', margin, cursorY);
  cursorY += 3;

  const p = report.patientInput;
  const allSymptoms = [
    ...p.selectedSymptoms,
    ...(p.additionalSymptoms
      ? p.additionalSymptoms
          .split(/[,;|]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : []),
  ];

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: {
      fillColor: [239, 246, 255],
      textColor: [30, 58, 138],
      fontStyle: 'bold',
      fontSize: 9,
      lineColor: [203, 213, 225],
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      cellPadding: 2.5,
    },
    head: [['Clinical Parameter', 'Patient Value', 'Lifestyle & History', 'Patient Value']],
    body: [
      ['Age', `${p.age} years`, 'Smoking Habits', p.smoking],
      ['Gender', p.gender, 'Alcohol Consumption', p.alcoholConsumption],
      ['Blood Pressure', `${p.bloodPressure} mmHg`, 'Family History', p.familyHistory],
      ['Sugar Level', `${p.sugarLevel} mg/dL`, 'Physical Activity', p.physicalActivity],
      ['Cholesterol', `${p.cholesterol} mg/dL`, 'Days Suffering', `${p.daysSuffering} day(s)`],
      ['Heart Rate', `${p.heartRate} bpm`, 'Body Mass Index (BMI)', `${p.bmi} kg/m²`],
      [
        { content: 'Selected Symptoms', styles: { fontStyle: 'bold' } },
        {
          content: allSymptoms.length > 0 ? allSymptoms.join(', ') : 'None reported',
          colSpan: 3,
        },
      ],
    ],
  });

  cursorY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Section 2: Prediction & Risk Assessment Summary
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Global Model Prediction & Risk Assessment', margin, cursorY);
  cursorY += 3;

  const outcomeText = report.isNormal
    ? 'Normal (No specific disease indicated by the model)'
    : `Possible Disease Detected: ${report.predictedDisease}`;

  const riskColor: [number, number, number] =
    report.riskCategory === 'High Risk'
      ? [220, 38, 38]
      : report.riskCategory === 'Moderate Risk'
        ? [217, 119, 6]
        : [22, 163, 74];

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    bodyStyles: {
      fontSize: 9.5,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      cellPadding: 3,
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 52, fillColor: [248, 250, 252] },
    },
    body: [
      ['Model Classification', outcomeText],
      ['Estimated Risk / Probability', `${report.riskPercentage}% (Model Confidence: ${report.confidencePercentage}%)`],
      [
        'Risk Category',
        {
          content: report.riskCategory,
          styles: { textColor: riskColor, fontStyle: 'bold' },
        },
      ],
      ['Recommended Specialist', report.recommendedSpecialist],
      ['Specialist Rationale', report.specialistReason],
    ],
  });

  cursorY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Section 3: Prediction Explanation (Top Contributing Factors)
  if (cursorY > pageHeight - 75) {
    doc.addPage();
    cursorY = 18;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Prediction Explanation (Key Contributing Factors)', margin, cursorY);
  cursorY += 3;

  const factorRows =
    report.contributingFactors.length > 0
      ? report.contributingFactors.map((f) => [
          f.feature,
          f.patientValue,
          `${f.impactScore >= 0 ? '+' : ''}${f.impactScore}% probability contribution`,
        ])
      : [['Overall Feature Profile', 'Balanced baseline parameters', 'No strong single-feature anomaly']];

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    theme: 'striped',
    headStyles: {
      fillColor: [239, 246, 255],
      textColor: [30, 58, 138],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
      cellPadding: 2.3,
    },
    head: [['Clinical / Symptom Feature', 'Reported Value', 'Model Attribution Impact']],
    body: factorRows,
  });

  cursorY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Section 4: Emergency Alert (if triggered) & Health Recommendations
  if (cursorY > pageHeight - 65) {
    doc.addPage();
    cursorY = 18;
  }

  if (report.emergencyWarning) {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(220, 38, 38);
    doc.roundedRect(margin, cursorY, pageWidth - margin * 2, 16, 2, 2, 'FD');
    doc.setTextColor(185, 28, 28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    const warnLines = doc.splitTextToSize(report.emergencyWarning, pageWidth - margin * 2 - 6);
    doc.text(warnLines, margin + 3, cursorY + 5.5);
    cursorY += 20;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('4. Preventive Health & Lifestyle Recommendations', margin, cursorY);
  cursorY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);

  for (const rec of report.recommendations) {
    if (cursorY > pageHeight - 32) {
      doc.addPage();
      cursorY = 18;
    }
    const lines = doc.splitTextToSize(`• ${rec}`, pageWidth - margin * 2);
    doc.text(lines, margin, cursorY);
    cursorY += lines.length * 4.5 + 1.5;
  }

  // Section 5: Medical Disclaimer
  if (cursorY > pageHeight - 32) {
    doc.addPage();
    cursorY = 18;
  } else {
    cursorY += 4;
  }

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, cursorY, pageWidth - margin * 2, 22, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 58, 138);
  doc.text('Medical Disclaimer', margin + 3, cursorY + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const disclaimer =
    'This report is generated by an educational Federated Learning & Multi-Agent AI research system. Estimated model probability reflects statistical confidence from synthetic/demonstration data and is NOT a clinically validated medical diagnosis or risk score. Always consult a qualified healthcare professional for medical advice, diagnosis, or treatment.';
  const disclaimerLines = doc.splitTextToSize(disclaimer, pageWidth - margin * 2 - 6);
  doc.text(disclaimerLines, margin + 3, cursorY + 10.5);

  const safeDisease = report.predictedDisease.replace(/[^a-zA-Z0-9]+/g, '_');
  doc.save(`Patient_Report_${safeDisease}_${report.id}.pdf`);
}
