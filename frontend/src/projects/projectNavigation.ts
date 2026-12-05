export const projectTabs = [
  { id: 'overview', label: 'Tổng quan dự án', icon: 'grid' },
  { id: 'sprints', label: 'Sprint & Task', icon: 'tasks' },
  { id: 'risk', label: 'Rủi ro AI', icon: 'pulse' },
  { id: 'resources', label: 'Nguồn lực', icon: 'users' },
  { id: 'workflow', label: 'What-if và quyết định', icon: 'branch' },
  { id: 'history', label: 'Lịch sử', icon: 'history' },
] as const

export type ProjectTab = (typeof projectTabs)[number]['id']

export function keyboardProjectTab(current: ProjectTab, key: string): ProjectTab | undefined {
  const index = projectTabs.findIndex(tab => tab.id === current)
  if (key === 'Home') return projectTabs[0].id
  if (key === 'End') return projectTabs[projectTabs.length - 1].id
  if (key === 'ArrowLeft' || key === 'ArrowUp') return projectTabs[(index + projectTabs.length - 1) % projectTabs.length].id
  if (key === 'ArrowRight' || key === 'ArrowDown') return projectTabs[(index + 1) % projectTabs.length].id
}

export { matchesVietnameseText as matchesProjectName } from '../layout/matchesVietnameseText.ts'
