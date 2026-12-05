import {
  Body,
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Query,
  Headers,
} from '@nestjs/common';
import type { Request } from 'express';
import { CurrentAccount, Roles, type Principal } from '../auth/auth-policy.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { ResourceRecommendationDto } from './dto/resource-recommendation.dto.js';
import {
  ResourceSimulationDto,
  type ResourceSimulationResponseDto,
} from './dto/resource-simulation.dto.js';
import { ProjectSimulationService } from './project-simulation.service.js';
import {
  ProjectResourceRecommendationService,
  type ProjectResourceRecommendations,
} from './project-resource-recommendation.service.js';
import { ProjectRiskService } from './project-risk.service.js';
import { ProjectRiskHistory } from './project-risk-history.service.js';
import { riskUuid } from './risk-pagination.js';
import { ProjectsService, type ProjectResponse } from './projects.service.js';
import { ProjectResourceOptimizationService } from './optimization/project-resource-optimization.service.js';
import { ResourceOptimizationDto } from './optimization/resource-optimization.dto.js';

@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectRiskService: ProjectRiskService,
    private readonly riskHistory: ProjectRiskHistory,
    private readonly projectResourceRecommendationService: ProjectResourceRecommendationService,
    private readonly projectSimulationService: ProjectSimulationService,
    private readonly projectResourceOptimizationService: ProjectResourceOptimizationService,
  ) {}

  @Roles('PM')
  @Post()
  create(@CurrentAccount() account: Principal, @Body() body: CreateProjectDto): Promise<ProjectResponse> {
    return this.projectsService.create(body.name, account.accountId);
  }

  @Roles('PM')
  @Get()
  findAll(@CurrentAccount() account: Principal): Promise<ProjectResponse[]> {
    return this.projectsService.findAll(account.accountId);
  }

  @Roles('PM')
  @Get(':projectId')
  findOne(
    @CurrentAccount() account: Principal,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ): Promise<ProjectResponse> {
    return this.projectsService.requireOwned(projectId, account.accountId);
  }

  @Roles('PM')
  @Post(':projectId/risk-assessments')
  @HttpCode(200)
  async assessRisk(
    @CurrentAccount() account: Principal,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: Request,
  ) {
    if (key !== undefined && (!riskUuid.test(key) || Object.keys(request.query).length ||
        (request.body != null && (Array.isArray(request.body) || typeof request.body !== 'object' ||
          Object.keys(request.body).length)))) {
      throw new BadRequestException('Mã yêu cầu hoặc dữ liệu đánh giá không hợp lệ.');
    }
    return this.projectRiskService.assess(projectId, account, key?.toLowerCase());
  }

  @Roles('PM')
  @Get(':projectId/risk-assessments')
  history(@CurrentAccount() account: Principal, @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query() query: Record<string, unknown>) {
    return this.riskHistory.list(projectId, account.accountId, query);
  }

  @Roles('PM')
  @Get(':projectId/risk-assessments/comparison')
  comparison(@CurrentAccount() account: Principal, @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query('baseId', ParseUUIDPipe) baseId: string, @Query('targetId', ParseUUIDPipe) targetId: string) {
    return this.riskHistory.compare(projectId, account.accountId, baseId.toLowerCase(), targetId.toLowerCase());
  }

  @Roles('PM')
  @Get(':projectId/risk-assessments/:assessmentId')
  assessment(@CurrentAccount() account: Principal, @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('assessmentId', ParseUUIDPipe) assessmentId: string) {
    return this.riskHistory.detail(projectId, account.accountId, assessmentId.toLowerCase());
  }

  @Roles('PM')
  @Post(':projectId/resource-recommendations')
  @HttpCode(200)
  async recommendResources(
    @CurrentAccount() account: Principal,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() body: ResourceRecommendationDto,
  ): Promise<ProjectResourceRecommendations> {
    await this.projectsService.requireOwned(projectId, account.accountId);
    return this.projectResourceRecommendationService.recommend(projectId, body);
  }

  @Roles('PM')
  @Post(':projectId/resource-optimizations')
  @HttpCode(200)
  optimizeResources(
    @CurrentAccount() account: Principal,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() body: ResourceOptimizationDto,
  ) {
    return this.projectResourceOptimizationService.optimize(projectId, account.accountId, body);
  }

  @Roles('PM')
  @Post(':projectId/simulations')
  @HttpCode(200)
  async simulateResources(
    @CurrentAccount() account: Principal,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() body: ResourceSimulationDto,
  ): Promise<ResourceSimulationResponseDto> {
    try {
      await this.projectsService.requireOwned(projectId, account.accountId);
    } catch (error) {
      if (!(error instanceof NotFoundException)) throw error;
      return this.projectSimulationService.rejectMissingProject(projectId, body);
    }
    return this.projectSimulationService.simulate(projectId, body, account.accountId);
  }
}
