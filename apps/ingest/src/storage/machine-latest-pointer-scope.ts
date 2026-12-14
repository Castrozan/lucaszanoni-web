export function buildMachineLatestPointerScope(
  topic: string,
  machineLabel: string,
): string {
  return `${topic}/${machineLabel}`;
}

export function buildMachineLatestPointerScopePattern(topic: string): string {
  return `${topic}/*`;
}
