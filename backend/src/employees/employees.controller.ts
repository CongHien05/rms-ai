import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { Request } from 'express';
import { CurrentAccount, Roles, type Principal } from '../auth/auth-policy.js';
import { AvailabilityUpdateService } from './availability-update.service.js';
import { CreateEmployeeDto } from './dto/create-employee.dto.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import {
  type EmployeeAvailabilityResponse,
  EmployeesService,
  type EmployeeResponse,
} from './employees.service.js';

@Controller('employees')
export class EmployeesController {
  constructor(
    private readonly employeesService: EmployeesService,
    private readonly availabilityUpdates: AvailabilityUpdateService,
  ) {}

  @Roles('HR')
  @Post()
  create(@Body() body: CreateEmployeeDto): Promise<EmployeeResponse> {
    return this.employeesService.create(body.displayName);
  }

  @Roles('HR')
  @Get()
  findAll(): Promise<EmployeeResponse[]> {
    return this.employeesService.findAll();
  }

  @Roles('HR')
  @Get('availability')
  findAvailability(): Promise<EmployeeAvailabilityResponse> {
    return this.employeesService.findAvailability();
  }

  @Roles('HR')
  @Patch(':employeeId/availability')
  updateAvailability(
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
    @Body() body: UpdateAvailabilityDto,
    @CurrentAccount() principal: Principal,
    @Req() request: Request,
  ) {
    if (!request.is('application/json')) throw new UnsupportedMediaTypeException();
    return this.availabilityUpdates.update(employeeId, body, principal);
  }

  @Roles('HR')
  @Get(':employeeId')
  findOne(
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
  ): Promise<EmployeeResponse> {
    return this.employeesService.findOne(employeeId);
  }
}
