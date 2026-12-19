import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';
import { ProfileRow } from '../database/database.service';
import { SnappionService } from './snappion.service';

@Controller()
@UseGuards(JwtGuard)
export class SnappionController {
  constructor(private readonly snappion: SnappionService) {}

  @Get('home')
  home(@Req() req: { user: ProfileRow }) {
    return this.snappion.home(req.user);
  }

  @Post('plans/:id/ready')
  ready(@Req() req: { user: ProfileRow }, @Param('id') id: string, @Body() body: { ready?: boolean }) {
    return this.snappion.setPlanReady(req.user, Number(id), Boolean(body?.ready));
  }

  @Post('trips')
  createTrip(
    @Req() req: { user: ProfileRow },
    @Body() body: { origin?: string; destination?: string; departureAt?: string },
  ) {
    return this.snappion.createTrip(req.user, body || {});
  }

  @Post('trips/:id/cancel')
  cancelTrip(@Req() req: { user: ProfileRow }, @Param('id') id: string) {
    return this.snappion.cancelTrip(req.user, Number(id));
  }

  @Post('wallet/topup')
  topUp(@Req() req: { user: ProfileRow }, @Body() body: { amount?: number }) {
    return this.snappion.topUp(req.user, Number(body?.amount));
  }

  @Post('groups/:id/join')
  join(@Req() req: { user: ProfileRow }, @Param('id') id: string) {
    return this.snappion.requestJoin(req.user, Number(id));
  }

  @Post('groups/:id/pay')
  pay(@Req() req: { user: ProfileRow }, @Param('id') id: string) {
    return this.snappion.payShare(req.user, Number(id));
  }

  @Post('profile')
  profile(@Req() req: { user: ProfileRow }, @Body() body: { fullName?: string; phone?: string }) {
    return this.snappion.updateProfile(req.user, body || {});
  }

  @Post('reports')
  report(
    @Req() req: { user: ProfileRow },
    @Body() body: { reportedName?: string; reason?: string; details?: string },
  ) {
    return this.snappion.fileReport(req.user, body || {});
  }
}
