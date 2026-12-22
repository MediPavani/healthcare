import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import { HOSPITALS, REQUIRED_COLUMNS } from '../src/ml/constants';
import { generateHospitalRecords } from '../src/ml/syntheticData';

const outDir = path.resolve(process.cwd(), 'public', 'datasets');
fs.mkdirSync(outDir, { recursive: true });

for (const hospital of HOSPITALS) {
  const records = generateHospitalRecords(hospital.id);
  const orderedRows = records.map((rec) => {
    const row: Record<string, string | number> = {};
    for (const col of REQUIRED_COLUMNS) {
      row[col] = rec[col];
    }
    return row;
  });

  const worksheet = XLSX.utils.json_to_sheet(orderedRows, {
    header: [...REQUIRED_COLUMNS],
  });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Patients');

  const outPath = path.join(outDir, hospital.fileName);
  XLSX.writeFile(workbook, outPath, { compression: true });
  console.log(`Generated ${hospital.name} -> ${outPath} (${records.length} records)`);
}
