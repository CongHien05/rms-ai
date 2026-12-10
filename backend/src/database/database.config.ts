import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import type { DataSourceOptions } from 'typeorm';
import { AuthSession } from '../auth/auth-session.entity.js';
import { UserAccount } from '../auth/user-account.entity.js';
import { AddAuthAndProjectOwner1791240000000 } from './migrations/1791240000000-add-auth-and-project-owner.js';
import { AddPMDecisions1791250000000 } from './migrations/1791250000000-add-pm-decisions.js';
import { AddApplyAllocation1791260000000 } from './migrations/1791260000000-add-apply-allocation.js';
import { AddTaskAssignment1791270000000 } from './migrations/1791270000000-add-task-assignment.js';
import { AddRiskAssessments1791280000000 } from './migrations/1791280000000-add-risk-assessments.js';
import { AddWeeklyEmployeeAvailability1791290000000 } from './migrations/1791290000000-add-weekly-employee-availability.js';
import { AddSyntheticTaskClosedLoop1791300000000 } from './migrations/1791300000000-add-synthetic-task-closed-loop.js';
import { closedLoopDemo } from '../projects/ai-task-origin.js';
import { RiskAssessment } from '../projects/risk-assessment.entity.js';
import { ApplicationResult } from '../projects/allocations/application-result.entity.js';
import { ProjectAllocation } from '../projects/allocations/project-allocation.entity.js';
import { DecisionAvailabilityEvidence } from '../projects/decisions/decision-availability-evidence.entity.js';
import { PMDecision } from '../projects/decisions/pm-decision.entity.js';
import { EmployeeSkill } from '../employee-skills/employee-skill.entity.js';
import { Employee } from '../employees/employee.entity.js';
import { EmployeeAvailability } from '../employees/employee-availability.entity.js';
import { Project } from '../projects/project.entity.js';
import { Skill } from '../skills/skill.entity.js';
import { Sprint } from '../sprints/sprint.entity.js';
import { Task } from '../tasks/task.entity.js';
import { TaskWorkflowEvent } from '../tasks/task-workflow-event.entity.js';
import { AddEmployeeAvailability1791230000000 } from './migrations/1791230000000-add-employee-availability.js';
import { AddTaskPlanningFields1791220000000 } from './migrations/1791220000000-add-task-planning-fields.js';
import { AddStatusToTasks1791130000000 } from './migrations/1791130000000-add-status-to-tasks.js';
import { CreateEmployeeSkillFoundation1791123398274 } from './migrations/1791123398274-create-employee-skill-foundation.js';
import { CreateProjectSprintTaskFoundation1791120736172 } from './migrations/1791120736172-create-project-sprint-task-foundation.js';

function readRequiredEnvironment(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function readDatabasePort(): number {
  const rawPort = readRequiredEnvironment('DB_PORT');
  const port = Number(rawPort);

  if (!Number.isSafeInteger(port) || port < 1 || port > 65_535) {
    throw new Error('DB_PORT must be an integer between 1 and 65535.');
  }

  return port;
}

function createBaseOptions() {
  const password = process.env.DB_PASSWORD;
  if (password === undefined) {
    throw new Error('Missing required environment variable: DB_PASSWORD');
  }
  const target = {
    type: 'mysql' as const,
    host: readRequiredEnvironment('DB_HOST'),
    port: readDatabasePort(),
    username: readRequiredEnvironment('DB_USERNAME'),
    password,
    database: readRequiredEnvironment('DB_DATABASE'),
  };
  const gate3 = closedLoopDemo(target);
  return {
    ...target,
    timezone: 'Z',
    logging: false,
    entities: [Project, Sprint, Task, Employee, Skill, EmployeeSkill, UserAccount, AuthSession, PMDecision,
      DecisionAvailabilityEvidence, ProjectAllocation, ApplicationResult, RiskAssessment, EmployeeAvailability,
      ...(gate3 ? [TaskWorkflowEvent] : [])],
    migrations: [
      CreateProjectSprintTaskFoundation1791120736172,
      CreateEmployeeSkillFoundation1791123398274,
      AddStatusToTasks1791130000000,
      AddTaskPlanningFields1791220000000,
      AddEmployeeAvailability1791230000000,
      AddAuthAndProjectOwner1791240000000,
      AddPMDecisions1791250000000,
      AddApplyAllocation1791260000000,
      AddTaskAssignment1791270000000,
      AddRiskAssessments1791280000000,
      AddWeeklyEmployeeAvailability1791290000000,
      ...(gate3 && process.env.RECOMMENDATION_GATE3_DATADIR ? [AddSyntheticTaskClosedLoop1791300000000] : []),
    ],
    migrationsTransactionMode: 'each' as const,
    migrationsRun: false,
    synchronize: false,
  };
}

export function createTypeOrmModuleOptions(): TypeOrmModuleOptions {
  return createBaseOptions();
}

export function createDataSourceOptions(): DataSourceOptions {
  return createBaseOptions();
}
