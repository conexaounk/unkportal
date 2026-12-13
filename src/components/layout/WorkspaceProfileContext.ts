import { createContext } from "react";

export type WorkspaceProfileSummary = {
  name: string;
  initials: string;
  avatarUrl: string | null;
};

export const WorkspaceProfileContext = createContext<WorkspaceProfileSummary>({
  name: "Usuário",
  initials: "US",
  avatarUrl: null,
});
