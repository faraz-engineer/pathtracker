export interface CvBulletInput {
  title: string;
  description: string;
  skillsUsed: readonly string[];
  impact: string;
  plantUnit?: string;
}

const VERB_RULES: ReadonlyArray<{ pattern: RegExp; verb: string }> = [
  { pattern: /\b(automate|script|bot|macro|pipeline)\b/i, verb: "Automated" },
  {
    pattern: /\b(analy[sz]e|audit|diagnose|troubleshoot|triage|investigate)\b/i,
    verb: "Diagnosed",
  },
  { pattern: /\b(build|develop|create|implement|design|architect)\b/i, verb: "Engineered" },
  { pattern: /\b(map|document|catalog|standardize|log)\b/i, verb: "Standardized" },
  { pattern: /\b(monitor|track|inspect|check|verify)\b/i, verb: "Monitored" },
  { pattern: /\b(optimi[sz]e|reduce|improve|streamline|speed)\b/i, verb: "Streamlined" },
  { pattern: /\b(shadow|collaborate|coordinate|assist|support)\b/i, verb: "Collaborated on" },
];

const LEADING_VERBS =
  /^(automated|built|created|delivered|designed|developed|diagnosed|documented|engineered|executed|implemented|improved|mapped|monitored|optimized|reduced|reviewed|shadowed|standardized|streamlined|supported|troubleshot)\b\s*/i;

function lowerFirst(text: string): string {
  if (!text) return "";
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function stripTrailingPeriod(text: string): string {
  return text.trim().replace(/[.]+$/, "");
}

/**
 * Formats an FFC plant apprenticeship log into a crisp, achievement-oriented
 * CV bullet (`Action Verb + Task + Context + Impact`) with zero external AI calls.
 */
export function convertLogToCvBullet(input: CvBulletInput): string {
  const combined = `${input.title} ${input.description}`.trim();
  const matchedRule = VERB_RULES.find((rule) => rule.pattern.test(combined));
  const actionVerb = matchedRule?.verb ?? "Executed";

  const rawTask = stripTrailingPeriod(input.description || input.title);
  const cleanedTask = lowerFirst(rawTask.replace(LEADING_VERBS, "").trim() || rawTask);

  const unit = input.plantUnit?.trim();
  const unitSuffix =
    unit && !cleanedTask.toLowerCase().includes(unit.toLowerCase()) ? ` at ${unit}` : "";

  const impact = stripTrailingPeriod(input.impact);
  const impactClause = impact ? `, resulting in ${lowerFirst(impact)}` : "";

  const skills = input.skillsUsed.map((s) => s.trim()).filter(Boolean);
  const skillsClause = skills.length > 0 ? ` [${skills.slice(0, 4).join(", ")}]` : "";

  return `${actionVerb} ${cleanedTask}${unitSuffix}${impactClause}.${skillsClause}`;
}
