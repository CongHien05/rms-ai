import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmployeesModule } from '../employees/employees.module.js';
import { SkillsModule } from '../skills/skills.module.js';
import { Task } from '../tasks/task.entity.js';
import { ProjectResourceRecommendationService } from './project-resource-recommendation.service.js';
import { Project } from './project.entity.js';
import { ProjectRiskService } from './project-risk.service.js';
import { ProjectRiskHistory } from './project-risk-history.service.js';
import { PortfolioController } from './portfolio.controller.js';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';
import { ProjectSimulationService } from './project-simulation.service.js';
import { RiskClient } from './risk-client.js';
import { ProjectDecisionsController } from './decisions/project-decisions.controller.js';
import { ProjectDecisionsService } from './decisions/project-decisions.service.js';
import { ProjectAllocationsController } from './allocations/project-allocations.controller.js';
import { ProjectAllocationsService } from './allocations/project-allocations.service.js';
import { OptimizationInputService } from './optimization/optimization-input.service.js';
import { OptimizationWorkerService } from './optimization/optimization-worker.service.js';
import { ProjectResourceOptimizationService } from './optimization/project-resource-optimization.service.js';
import { AiTaskRecommendationController } from './ai-task-recommendation.controller.js';
import { AiTaskRecommendationService } from './ai-task-recommendation.service.js';
import { RecommendationInferenceClient } from './recommendation-inference.client.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Project, Task]),
    EmployeesModule,
    SkillsModule,
  ],
  controllers: [ProjectsController, ProjectDecisionsController, ProjectAllocationsController, PortfolioController,
    AiTaskRecommendationController],
  providers: [
    ProjectsService,
    ProjectRiskService,
    ProjectRiskHistory,
    ProjectResourceRecommendationService,
    ProjectSimulationService,
    ProjectDecisionsService,
    ProjectAllocationsService,
    OptimizationInputService,
    OptimizationWorkerService,
    ProjectResourceOptimizationService,
    RiskClient,
    AiTaskRecommendationService,
    RecommendationInferenceClient,
  ],
  exports: [ProjectsService],
})
export class ProjectsModule {}
