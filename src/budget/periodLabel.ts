export function periodLabel(months: number, compact = false) {
  if (months === 0) return "Today";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [
    years && years + (compact ? " yr" : years === 1 ? " year" : " years"),
    rest && rest + (compact ? " mo" : rest === 1 ? " month" : " months"),
  ]
    .filter(Boolean)
    .join(compact ? " " : " and ");
}
