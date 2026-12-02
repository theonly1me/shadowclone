export function memberLabel(role: string): string {
  if (role === "lead") return "Lead";
  if (role === "worker") return "Worker 1";
  return `Worker ${role.slice("worker-".length)}`;
}
