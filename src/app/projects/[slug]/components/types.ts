export type BoardMember = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  role?: "owner" | "member";
};

export type BoardProjectInvite = {
  id: string;
  email: string;
  createdAt: string | Date;
};

export type BoardSavedView = {
  id: string;
  name: string;
  searchQuery: string | null;
  labelFilter: string | null;
  assigneeFilter: string | null;
  dueDateFilter: string | null;
};

export type BoardTaskActivity = {
  id: string;
  actorName: string;
  type: string;
  message: string;
  createdAt: string | Date;
};

export type BoardProjectActivity = {
  id: string;
  actorName: string;
  type: string;
  message: string;
  createdAt: string | Date;
  task: {
    id: string;
    title: string;
    column: {
      name: string;
    };
  };
};

export type ActivityFilterValue = "all" | "movement" | "comments" | "checklist" | "assignment" | "details";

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
  activityEntries: BoardTaskActivity[];
  order: number;
  createdAt: string | Date;
  updatedAt: string | Date;
};

export type BoardArchivedTask = {
  id: string;
  title: string;
  description: string | null;
  label: string | null;
  dueDate: string | Date | null;
  archivedAt: string | Date;
  assignee: BoardMember | null;
  checklistItemsCount: number;
  checklistCompletedCount: number;
  commentsCount: number;
  column: {
    id: string;
    name: string;
  };
};

export type BoardDensity = "compact" | "comfortable" | "expanded";

export type BoardColumn = {
  id: string;
  name: string;
  order: number;
  tasks: BoardTask[];
};
