export interface SemesterGpaRow {
  id: string;
  user_id: string;
  semester: string;
  semester_number: number | null;
  gpa: number;
  credit_hours: number;
  created_at?: string;
  updated_at?: string;
}

export interface CgpaSummary {
  cgpa: number;
  totalCredits: number;
  weightedPoints: number;
}

export interface TargetGpaPlan {
  requiredGpa: number;
  achievable: boolean;
  remainingCredits: number;
  status: "on_track" | "achievable" | "unreachable";
}

/**
 * Computes cumulative GPA weighted by each semester's credit hours.
 */
export function computeWeightedCgpa(
  semesters: readonly Pick<SemesterGpaRow, "gpa" | "credit_hours">[]
): CgpaSummary {
  let totalCredits = 0;
  let weightedPoints = 0;

  for (const sem of semesters) {
    const credits = Number(sem.credit_hours);
    const gpa = Number(sem.gpa);
    if (credits > 0 && Number.isFinite(gpa)) {
      totalCredits += credits;
      weightedPoints += gpa * credits;
    }
  }

  const cgpa = totalCredits === 0 ? 0 : Math.round((weightedPoints / totalCredits) * 100) / 100;

  return {
    cgpa,
    totalCredits: Math.round(totalCredits * 10) / 10,
    weightedPoints: Math.round(weightedPoints * 100) / 100,
  };
}

/**
 * Computes the average GPA required across remaining semesters to reach `targetCgpa`.
 */
export function computeRequiredRemainingGpa(params: {
  weightedPoints: number;
  completedCredits: number;
  targetCgpa: number;
  remainingSemesters: number;
  creditsPerSemester: number;
}): TargetGpaPlan {
  const remainingCredits = Math.max(0, params.remainingSemesters * params.creditsPerSemester);
  if (remainingCredits <= 0) {
    const currentCgpa =
      params.completedCredits === 0 ? 0 : params.weightedPoints / params.completedCredits;
    return {
      requiredGpa: Math.round(currentCgpa * 100) / 100,
      achievable: currentCgpa >= params.targetCgpa,
      remainingCredits: 0,
      status: currentCgpa >= params.targetCgpa ? "on_track" : "unreachable",
    };
  }

  const totalTargetPoints = params.targetCgpa * (params.completedCredits + remainingCredits);
  const rawRequired = (totalTargetPoints - params.weightedPoints) / remainingCredits;
  const clampedRequired = Math.max(0, Math.round(rawRequired * 100) / 100);

  const status: TargetGpaPlan["status"] =
    clampedRequired > 4.0 ? "unreachable" : clampedRequired <= 3.3 ? "on_track" : "achievable";

  return {
    requiredGpa: clampedRequired,
    achievable: clampedRequired <= 4.0,
    remainingCredits,
    status,
  };
}
