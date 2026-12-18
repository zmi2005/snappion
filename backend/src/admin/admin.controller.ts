import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';
import { Roles, RolesGuard } from '../auth/roles.guard';
import { ProfileRow } from '../database/database.service';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(JwtGuard, RolesGuard)
@Roles('ADMIN', 'SUPER_ADMIN')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('overview')
  overview() {
    return this.admin.overview();
  }

  @Post('users/:id/status')
  status(@Req() req: { user: ProfileRow }, @Param('id') id: string, @Body() body: { status?: string }) {
    return this.admin.setStatus(req.user, Number(id), String(body?.status || ''));
  }

  @Post('users/:id/role')
  role(@Req() req: { user: ProfileRow }, @Param('id') id: string, @Body() body: { role?: string }) {
    return this.admin.setRole(req.user, Number(id), String(body?.role || ''));
  }

  @Post('requests/:id')
  request(@Req() req: { user: ProfileRow }, @Param('id') id: string, @Body() body: { decision?: string }) {
    return this.admin.resolveRequest(req.user, Number(id), String(body?.decision || ''));
  }

  @Post('reports/:id')
  report(@Req() req: { user: ProfileRow }, @Param('id') id: string, @Body() body: { status?: string }) {
    return this.admin.resolveReport(req.user, Number(id), String(body?.status || ''));
  }

  @Post('groups/:id/status')
  group(@Req() req: { user: ProfileRow }, @Param('id') id: string, @Body() body: { status?: string }) {
    return this.admin.setGroupStatus(req.user, Number(id), String(body?.status || ''));
  }
}
