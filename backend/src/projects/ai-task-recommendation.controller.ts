import { Body, Controller, Header, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { IsInt, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { CurrentAccount, Roles, type Principal } from '../auth/auth-policy.js';
import { AiTaskRecommendationService } from './ai-task-recommendation.service.js';
import { aiReceiptLimit, aiSelectionPattern } from './ai-task-origin.js';

export class AiTaskRecommendationDto {
  @IsUUID()
  taskId: string;

  @IsInt()
  @Min(0)
  @Max(4294967295)
  expectedRevision: number;

  @IsUUID()
  skillId: string;

  @IsUUID()
  requestId: string;
}

class AiTaskWhatIfDto {
  @IsUUID()
  runId: string;

  @IsString()
  @MaxLength(aiReceiptLimit)
  @Matches(aiSelectionPattern)
  selectionReceipt: string;
}

@Controller('projects/:projectId/ai-task-recommendations')
export class AiTaskRecommendationController {
  constructor(private readonly recommendation: AiTaskRecommendationService) {}

  @Roles('PM')
  @Post()
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  rank(@CurrentAccount() account: Principal, @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() body: AiTaskRecommendationDto) {
    return this.recommendation.rank(projectId.toLowerCase(), account.accountId, {
      taskId: body.taskId.toLowerCase(),
      skillId: body.skillId.toLowerCase(),
      expectedRevision: body.expectedRevision,
      requestId: body.requestId.toLowerCase(),
    });
  }

  @Roles('PM')
  @Post('what-if')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  whatIf(@CurrentAccount() account: Principal, @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() body: AiTaskWhatIfDto) {
    return this.recommendation.whatIf(projectId.toLowerCase(), account.accountId, body.runId, body.selectionReceipt);
  }
}
