export type BoardMember = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
};

export type BoardChecklistItem = {
  id: string;
  title: string;
  completed: boolean;
  order: number;
};

export type BoardTaskComment = {
  id: string;
  content: string;
  createdAt: string | Date;
  author: BoardMember;
};

export type BoardTask = {
  id: string;
  title: string;
  description: string | null;
  label: string | null;
  dueDate: string | Date | null;
  assigneeId: string | null;
  assignee: BoardMember | null;
  checklistItems: BoardChecklistItem[];
  comments: BoardTaskComment[];
  order: number;
  createdAt: string | Date;
  updatedAt: string | Date;
};

export type BoardDensity = "compact" | "comfortable" | "expanded";

export type BoardColumn = {
  id: string;
  name: string;
  order: number;
  tasks: BoardTask[];
};
