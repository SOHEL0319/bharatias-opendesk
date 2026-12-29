import type {
  AcademicStage,
  DailyTargetHours,
  ExamMedium,
  StudentCadreProfile,
} from '../types/curriculum';

export const ACADEMIC_STAGES: AcademicStage[] = ['class-10-12', 'ug-early', 'ug-final'];
export const EXAM_MEDIUMS: ExamMedium[] = ['English', 'Hindi', 'Regional'];
export const DAILY_TARGET_OPTIONS: DailyTargetHours[] = [2, 3, 4.5, 6];
export const TARGET_YEARS = ['2027', '2028', '2029', '2030', '2031', '2032'];

export const OPTIONAL_SUBJECTS = [
  'Exploring (Class 10–12 Foundation)',
  'PSIR',
  'Sociology',
  'Geography',
  'History',
  'Anthropology',
  'Public Administration',
  'Economics',
  'Mathematics',
  'Literature',
  'Other',
];

export const SCHOOL_STREAM_OPTIONS = ['Class 10', 'Class 11–12'] as const;

export const UG_STREAM_OPTIONS = [
  'B.Tech / B.E.',
  'B.A. / B.Sc. / B.Com',
  'BBA / Law / Medical',
  'Postgraduate / Other',
] as const;

export const STREAM_OR_CLASS_OPTIONS: string[] = [
  ...SCHOOL_STREAM_OPTIONS,
  ...UG_STREAM_OPTIONS,
];

const SCHOOL_STREAM_SET = new Set<string>(SCHOOL_STREAM_OPTIONS);

export function getFilteredStreamOptions(stage: AcademicStage): readonly string[] {
  return stage === 'class-10-12' ? SCHOOL_STREAM_OPTIONS : UG_STREAM_OPTIONS;
}

export function syncStreamForStage(stage: AcademicStage, currentStream?: string): string {
  const clean = (currentStream ?? '').trim();
  if (stage === 'class-10-12') {
    return clean === 'Class 10' ? 'Class 10' : 'Class 11–12';
  }
  if (!clean || SCHOOL_STREAM_SET.has(clean)) {
    return stage === 'ug-early' ? 'B.Tech / B.E.' : 'B.A. / B.Sc. / B.Com';
  }
  return clean;
}

export function syncStageForStream(
  stream: string,
  currentStage: AcademicStage,
): AcademicStage {
  const clean = stream.trim();
  if (SCHOOL_STREAM_SET.has(clean)) {
    return 'class-10-12';
  }
  if (clean && currentStage === 'class-10-12') {
    return 'ug-early';
  }
  return currentStage;
}

export const INDIAN_STATES_UTS = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman & Nicobar Islands',
  'Chandigarh',
  'Dadra & Nagar Haveli and Daman & Diu',
  'Delhi (NCT)',
  'Jammu & Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

export const CAREER_GOAL_PRESETS = [
  'IAS — Indian Administrative Service',
  'IFS — Indian Foreign Service',
  'IPS — Indian Police Service',
  'IRS — Indian Revenue Service',
];

export const ACADEMIC_STAGE_LABELS: Record<AcademicStage, string> = {
  'class-10-12': 'Class 10–12 Foundation',
  'ug-early': 'UG Core',
  'ug-final': 'UG Final',
};

export const ACADEMIC_STAGE_SHORT_CHIPS: Record<AcademicStage, string> = {
  'class-10-12': '10–12',
  'ug-early': 'UG CORE',
  'ug-final': 'UG FINAL',
};

export const DEFAULT_CADRE_PROFILE: StudentCadreProfile = {
  displayName: '',
  academicStage: 'ug-early',
  institutionName: '',
  streamOrClass: '',
  homeState: '',
  district: '',
  targetAttemptYear: '2027',
  optionalSubject: 'Exploring (Class 10–12 Foundation)',
  examMedium: 'English',
  dailyTargetHours: 3,
  careerGoalNote: '',
  profileUpdatedAt: '',
};

export function buildPartnerPresetCadreProfile(
  existing?: Partial<StudentCadreProfile> | null,
): StudentCadreProfile {
  const updatedAt =
    typeof existing?.profileUpdatedAt === 'string' && existing.profileUpdatedAt.trim()
      ? existing.profileUpdatedAt.trim()
      : new Date().toISOString();
  return {
    displayName: 'Mrs Naziya',
    academicStage: 'class-10-12',
    institutionName: 'Wife of NS SOHEL',
    streamOrClass: 'Class 11–12',
    homeState: 'Delhi (NCT)',
    district: 'Wife of NS SOHEL',
    targetAttemptYear: '2027',
    optionalSubject: 'Exploring (Class 10–12 Foundation)',
    examMedium: 'English',
    dailyTargetHours: 3,
    careerGoalNote: 'IAS Officer · Wife of NS SOHEL',
    profileUpdatedAt: updatedAt,
  };
}

// Strips tags, URLs and control characters, collapses whitespace, and caps length.
function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Returns only the sanctioned cadre fields with validated values. Unknown keys (uid, email,
 * aspirantRollId, etc.) are never copied, so they cannot reach Firestore through this path.
 */
export function sanitizeCadreProfile(
  input: Partial<StudentCadreProfile> | null | undefined,
): StudentCadreProfile {
  const source = input ?? {};
  const stage = ACADEMIC_STAGES.includes(source.academicStage as AcademicStage)
    ? (source.academicStage as AcademicStage)
    : DEFAULT_CADRE_PROFILE.academicStage;
  const medium = EXAM_MEDIUMS.includes(source.examMedium as ExamMedium)
    ? (source.examMedium as ExamMedium)
    : DEFAULT_CADRE_PROFILE.examMedium;
  const hours = DAILY_TARGET_OPTIONS.includes(source.dailyTargetHours as DailyTargetHours)
    ? (source.dailyTargetHours as DailyTargetHours)
    : DEFAULT_CADRE_PROFILE.dailyTargetHours;
  const year = TARGET_YEARS.includes(String(source.targetAttemptYear))
    ? String(source.targetAttemptYear)
    : DEFAULT_CADRE_PROFILE.targetAttemptYear;

  const cleanedName = cleanText(source.displayName, 80);
  const cleanedUpdatedAt = cleanText(source.profileUpdatedAt, 40);

  return {
    displayName: cleanedName,
    academicStage: stage,
    institutionName: cleanText(source.institutionName, 120),
    streamOrClass: cleanText(source.streamOrClass, 60),
    homeState: cleanText(source.homeState, 60),
    district: cleanText(source.district, 60),
    targetAttemptYear: year,
    optionalSubject:
      cleanText(source.optionalSubject, 80) || DEFAULT_CADRE_PROFILE.optionalSubject,
    examMedium: medium,
    dailyTargetHours: hours,
    careerGoalNote: cleanText(source.careerGoalNote, 140),
    profileUpdatedAt: cleanedUpdatedAt,
  };
}

export type RequiredCadreFieldKey =
  | 'displayName'
  | 'academicStage'
  | 'institutionName'
  | 'streamOrClass'
  | 'homeState'
  | 'district'
  | 'targetAttemptYear'
  | 'optionalSubject'
  | 'examMedium';

export const REQUIRED_CADRE_FIELDS: Array<{
  key: RequiredCadreFieldKey;
  label: string;
  inputId: string;
}> = [
  { key: 'displayName', label: 'Full Name', inputId: 'profile-display-name' },
  { key: 'academicStage', label: 'Academic Cohort', inputId: 'profile-academic-cohort' },
  { key: 'institutionName', label: 'Institution / College', inputId: 'profile-institution' },
  { key: 'streamOrClass', label: 'Specific Stream / Degree', inputId: 'profile-stream' },
  { key: 'homeState', label: 'Home State / UT', inputId: 'profile-state' },
  { key: 'district', label: 'District / City', inputId: 'profile-district' },
  { key: 'targetAttemptYear', label: 'Target UPSC Attempt Year', inputId: 'profile-target-year' },
  { key: 'optionalSubject', label: 'Optional Subject Preference', inputId: 'profile-optional' },
  { key: 'examMedium', label: 'Exam Medium', inputId: 'profile-exam-medium' },
];

export function getMissingRequiredCadreFields(
  profile: StudentCadreProfile,
  fallbackDisplayName = '',
): Array<{ key: RequiredCadreFieldKey; label: string; inputId: string }> {
  const effectiveName = (profile.displayName || fallbackDisplayName).trim();
  const isFilled: Record<RequiredCadreFieldKey, boolean> = {
    displayName: effectiveName.length >= 2 && effectiveName.length <= 80,
    academicStage: Boolean(profile.academicStage),
    institutionName: Boolean(profile.institutionName.trim()),
    streamOrClass: Boolean((profile.streamOrClass ?? '').trim()),
    homeState: Boolean(profile.homeState.trim()),
    district: Boolean((profile.district ?? '').trim()),
    targetAttemptYear: Boolean(String(profile.targetAttemptYear ?? '').trim()),
    optionalSubject: Boolean(profile.optionalSubject.trim()),
    examMedium: Boolean(profile.examMedium),
  };
  return REQUIRED_CADRE_FIELDS.filter((field) => !isFilled[field.key]);
}

export function computeProfileCompletionPercent(
  profile: StudentCadreProfile,
  fallbackDisplayName = '',
): number {
  const missing = getMissingRequiredCadreFields(profile, fallbackDisplayName);
  const total = REQUIRED_CADRE_FIELDS.length;
  const filled = total - missing.length;
  return Math.round((filled / total) * 100);
}

/**
 * Resolves a human-friendly aspirant label, replacing empty values or the generic
 * "Login Account" placeholder with the email local-part or "UPSC Aspirant".
 */
export function resolveAspirantDisplayName(
  displayName?: string | null,
  email?: string | null,
): string {
  const trimmedName = typeof displayName === 'string' ? displayName.trim() : '';
  if (trimmedName && trimmedName.toLowerCase() !== 'login account') {
    return trimmedName;
  }

  const trimmedEmail = typeof email === 'string' ? email.trim() : '';
  const atIdx = trimmedEmail.indexOf('@');
  if (atIdx > 0) {
    const localPart = trimmedEmail.slice(0, atIdx).trim();
    if (localPart && localPart.toLowerCase() !== 'login account') {
      return localPart;
    }
  }

  return 'UPSC Aspirant';
}

/** Returns up to two uppercase initials for avatar fallbacks. */
export function getAspirantInitials(
  displayName?: string | null,
  email?: string | null,
): string {
  const resolved = resolveAspirantDisplayName(displayName, email);
  const parts = resolved
    .split(/[\s._-]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return initials || 'UA';
}
