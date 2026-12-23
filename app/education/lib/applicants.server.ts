import fs from 'fs';
import path from 'path';
import { randomBytes, randomInt } from 'node:crypto';

export type Applicant = {
  id: string;
  createdAt: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  currentEducation: string;
  majorSubject: string;
  gradeScore: string;
  passingYear: string;
  targetCountry: string;
  targetDegree: string;
  targetIntake: string;
  budgetRange: string;
  needScholarship: string;
  englishTest: string;
  hasRefusal: string;
  studyGap: string;
  notes: string;
  status: 'New' | 'Contacted' | 'In Review' | 'Enrolled' | 'Archived';
  enquiringAs?: string;
  destination?: string;
  originPath?: string;
  serviceContext?: string;
};

const directory = process.env.APPLICANT_DATA_DIR || path.resolve('data');
const DATA_FILE = path.join(directory, 'applicants.json');
function requireStorage() {
  if (!path.isAbsolute(directory) || (process.env.PC_RELEASE && !process.env.APPLICANT_DATA_DIR))
    throw Error('External applicant storage required');
  if (!process.env.PC_RELEASE) fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (!fs.lstatSync(directory).isDirectory()) throw Error('Invalid applicant directory');
}

export function getApplicants(): Applicant[] {
  requireStorage();
  if (!process.env.PC_RELEASE && !fs.existsSync(DATA_FILE)) return [];
  if (!fs.lstatSync(DATA_FILE).isFile()) throw Error('Applicant file missing');
  const rows = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (!Array.isArray(rows) || rows.some((row) => !row || typeof row.id !== 'string'))
    throw Error('Applicant storage needs attention');
  return rows;
}

// Both the draining server and its replacement can finish requests. Serialize the
// read and write together. A crash leaves a visible lock for operator recovery.
function update<T>(change: (rows: Applicant[]) => T): T {
  requireStorage();
  const lock = DATA_FILE + '.lock';
  const handle = fs.openSync(lock, 'wx', 0o600);
  const next = DATA_FILE + '.' + randomBytes(12).toString('hex') + '.new';
  try {
    const rows = getApplicants();
    const result = change(rows);
    if (result === false) return result;
    fs.writeFileSync(next, JSON.stringify(rows, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
      flag: 'wx',
      flush: true,
    });
    fs.renameSync(next, DATA_FILE);
    const dir = fs.openSync(directory, 'r');
    try {
      fs.fsyncSync(dir);
    } finally {
      fs.closeSync(dir);
    }
    return result;
  } finally {
    fs.closeSync(handle);
    fs.rmSync(next, { force: true });
    fs.unlinkSync(lock);
  }
}

export function saveApplicant(
  applicantData: Omit<Applicant, 'id' | 'createdAt' | 'status'> & { id?: string },
): Applicant {
  return update((rows) => {
    let id = applicantData.id;
    if (id && rows.some((row) => row.id === id)) throw Error('Duplicate applicant reference');
    if (!id) {
      const ids = new Set(rows.map((row) => row.id));
      for (let attempts = 0; attempts < 20; attempts++) {
        id = 'PC-' + randomInt(100000, 1000000);
        if (!ids.has(id)) break;
      }
      if (!id || ids.has(id)) throw Error('No free reference');
    }
    const applicant: Applicant = { ...applicantData, id, createdAt: new Date().toISOString(), status: 'New' };
    rows.unshift(applicant);
    return applicant;
  });
}

export function updateApplicantStatus(id: string, status: Applicant['status']): boolean {
  return update((rows) => {
    const entries = rows.filter((row) => row.id === id);
    if (entries.length !== 1) return false;
    entries[0].status = status;
    return true;
  });
}

export function deleteApplicant(id: string): boolean {
  return update((rows) => {
    const index = rows.findIndex((row) => row.id === id);
    if (index < 0 || rows.slice(index + 1).some((row) => row.id === id)) return false;
    rows.splice(index, 1);
    return true;
  });
}
