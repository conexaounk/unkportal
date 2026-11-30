/** Textos enviados de "Respostas" para o editor do dossiê (consumidos na etapa do dossiê). */
export type InboxItem = { questionId: string; label: string; text: string; at: string };
const key = (intakeId: string) => `unk-dossier-inbox:${intakeId}`;

export function readInbox(intakeId: string): InboxItem[] {
  try {
    return JSON.parse(localStorage.getItem(key(intakeId)) || "[]") as InboxItem[];
  } catch {
    return [];
  }
}
export function pushInbox(intakeId: string, item: Omit<InboxItem, "at">) {
  const list = readInbox(intakeId).filter((i) => i.questionId !== item.questionId);
  localStorage.setItem(
    key(intakeId),
    JSON.stringify([...list, { ...item, at: new Date().toISOString() }]),
  );
}
export function clearInbox(intakeId: string) {
  localStorage.removeItem(key(intakeId));
}
