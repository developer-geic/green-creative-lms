/** A permission as shown to people. */
export type PermissionInfo = { code: string; name: string; group: string };

export type LmsUser = {
  id: number;
  email: string;
  name?: string | null;
  avatar?: string | null;
  phone?: string | null;
  lms_role_id?: number | null;
  role_detail?: { id: number; code: string; name: string } | null;
  status: "pending" | "approved" | "disabled";
  permissions?: string[];
};

/** A class as offered in a picker. */
export type ClassOption = Pick<
  LmsClass,
  "id" | "code" | "course" | "schedule" | "time" | "room" | "status" | "is_locked"
>;

/** Totals over every class the filters match, not just the page shown. */
export type ClassSummary = {
  total: number;
  active: number;
  ended: number;
  students: number;
  average_fill: number;
};

export type TeacherOption = { id: number; name?: string | null; email: string };

export type LmsCatalogItem = {
  id: number;
  code: string;
  name: string;
  sort_order?: number;
  is_active?: boolean;
  is_system?: boolean;
  color?: string | null;
  program_id?: number | null;
  program?: { id: number; name: string; code: string } | null;
};

export type LmsClass = {
  id: number;
  code: string;
  program_id?: number | null;
  course_id?: number | null;
  program?: string | null;
  program_code?: string | null;
  program_color?: string | null;
  course?: string | null;
  schedule?: string | null;
  time?: string | null;
  room?: string | null;
  days: number[];
  start_date?: string | null;
  end_date?: string | null;
  note?: string | null;
  status: "active" | "inactive" | "ended";
  is_locked: boolean;
  student_count: number;
  active_student_count: number;
  max_class_size?: number;
  min_class_size?: number;
  below_min_size?: boolean;
  teachers: Array<{
    lms_user_id: number;
    role: string;
    name?: string | null;
    email?: string | null;
  }>;
  students?: LmsStudent[];
};

export type LmsStudent = {
  id: number;
  enrollment_id?: number;
  class_id?: number | null;
  student_id?: number;
  full_name: string;
  english_name?: string | null;
  parent_phone?: string | null;
  notes?: string | null;
  avatar?: string | null;
  date_of_birth?: string | null;
  school?: string | null;
  gender?: "male" | "female" | "other" | string | null;
  ethnicity?: string | null;
  religion?: string | null;
  place_of_birth?: string | null;
  hometown?: string | null;
  permanent_address?: string | null;
  current_address?: string | null;
  phone?: string | null;
  email?: string | null;
  father_name?: string | null;
  father_birth_year?: number | null;
  father_occupation?: string | null;
  father_phone?: string | null;
  father_residence?: string | null;
  mother_name?: string | null;
  mother_birth_year?: number | null;
  mother_occupation?: string | null;
  mother_phone?: string | null;
  mother_residence?: string | null;
  guardian_name?: string | null;
  guardian_birth_year?: number | null;
  guardian_occupation?: string | null;
  guardian_phone?: string | null;
  guardian_residence?: string | null;
  status?: string | null;
  status_id?: number | null;
  status_name?: string | null;
  enrollments?: Array<{
    id: number;
    class_id: number;
    class_code?: string | null;
    status?: string | null;
    status_id?: number | null;
    status_name?: string | null;
  }>;
};

export type StatsSummary = {
  total_classes: number;
  active_classes: number;
  ended_classes: number;
  inactive_classes: number;
  total_students: number;
  attendance_sessions: number | null;
  has_time_filter: boolean;
};

export type StatsByTeacher = {
  teacher_id: number | null;
  teacher_name: string;
  classes: number;
  active: number;
  ended: number;
  inactive: number;
  students: number;
  students_active: number;
};

export type StatsClassRow = {
  id: number;
  code: string;
  status: string;
  course?: string | null;
  program?: string | null;
  teacher_ids: number[];
  students: number;
  students_active: number;
  attendance_sessions: number | null;
};

export type StatsPayload = {
  summary: StatsSummary;
  by_teacher: StatsByTeacher[];
  classes?: StatsClassRow[];
};

export type TeacherProfile = {
  id?: number;
  lms_user_id?: number;
  full_name?: string | null;
  phone?: string | null;
  dob?: string | null;
  address?: string | null;
  bio?: string | null;
  avatar?: string | null;
  certificate?: string | null;
  experience?: string | null;
  direct_edit_used?: boolean;
};

export type ProfileFieldDiff = {
  old?: string | null;
  new?: string | null;
};

export type TeacherProfileChangeRequest = {
  id: number;
  status: "pending" | "approved" | "rejected" | string;
  payload?: Record<string, ProfileFieldDiff | string | null> | null;
  created_at?: string | null;
  reviewed_at?: string | null;
  review_note?: string | null;
};

export type UserDetailClassAssignment = {
  id?: number | null;
  code?: string | null;
  status?: string | null;
  role?: string | null;
  course?: string | null;
  program?: string | null;
};

export type UserDetailPayload = {
  user: LmsUser;
  teacher_profile?: TeacherProfile | null;
  classes?: UserDetailClassAssignment[];
  change_requests?: TeacherProfileChangeRequest[];
};

export type AssessmentPeriod = "mid" | "final";

export type LmsAssessmentRecord = {
  id: number;
  class_id: number;
  student_id: number;
  year: number;
  month: number;
  period: AssessmentPeriod;
  listening?: number | string | null;
  speaking?: number | string | null;
  reading?: number | string | null;
  writing?: number | string | null;
  general_comment?: string | null;
  teacher_suggestion?: string | null;
  test_link?: string | null;
  tutoring?: string | null;
  suggestion_1?: string | null;
  suggestion_2?: string | null;
};

export type AssessmentAttendanceSummary = {
  present: number;
  marked: number;
  rate: number | null;
  label: string | null;
};

export type AssessmentHomeworkSummary = {
  done: number;
  total: number;
  rate: number | null;
  label: string | null;
};

export type AssessmentIndexData = {
  class: {
    id: number;
    code: string;
    course?: string | null;
    is_locked: boolean;
    teachers?: Array<{
      lms_user_id: number;
      role: string;
      name?: string | null;
      email?: string | null;
    }>;
  };
  student: LmsStudent;
  mid: LmsAssessmentRecord | null;
  final: LmsAssessmentRecord | null;
  history: LmsAssessmentRecord[];
  attendance_summary: AssessmentAttendanceSummary;
  homework_summary: AssessmentHomeworkSummary;
};

export type StudentOverviewStats = {
  marked: number;
  present: number;
  unexcused: number;
  present_rate: number | null;
  homework_done: number;
  homework_total: number;
  homework_rate: number | null;
};

export type StudentAttendanceHistoryItem = {
  id: number;
  date: string | null;
  status: string | null;
  status_label: string | null;
  class_id?: number | null;
  class_code?: string | null;
  note?: string | null;
};

export type StudentProgressHistoryItem = {
  id: number;
  date: string | null;
  class_id?: number | null;
  class_code?: string | null;
  homework?: string | null;
  homework_label?: string | null;
  absorption?: string | null;
  absorption_label?: string | null;
  note?: string | null;
};

export type StudentAssessmentItem = {
  id: number;
  class_id: number;
  class_code?: string | null;
  year: number;
  month: number;
  period: AssessmentPeriod;
  period_label: string;
  listening?: number | string | null;
  speaking?: number | string | null;
  reading?: number | string | null;
  writing?: number | string | null;
  total?: number | null;
  general_comment?: string | null;
  teacher_suggestion?: string | null;
  test_link?: string | null;
};

export type StudentOverview = {
  student: LmsStudent;
  notes?: string | null;
  stats: StudentOverviewStats;
  attendance_history: StudentAttendanceHistoryItem[];
  progress_history: StudentProgressHistoryItem[];
  assessments: StudentAssessmentItem[];
  filters?: {
    class_id?: number | null;
    year?: number | null;
    month?: number | null;
  };
};

export type LmsRbacPermission = PermissionInfo & {
  description: string;
  kind: "view" | "manage" | "extra";
  /** Granted along with this one. */
  requires: string | null;
};

export type LmsRbacRole = {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  is_system: boolean;
  is_admin: boolean;
  users_count: number;
  permission_codes: string[];
};

export type LmsMenuItem = {
  id: number;
  label: string;
  href: string;
  icon?: string | null;
  permission_code?: string | null;
  placement: "sidebar" | "bottom" | string;
  sort_order: number;
  is_active?: boolean;
  also_active_for?: string[];
  parent_id?: number | null;
};
