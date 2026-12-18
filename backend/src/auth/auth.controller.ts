import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ProfileRow } from '../database/database.service';
import { AuthService, publicProfile } from './auth.service';
import { JwtGuard } from './jwt.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body() body: { fullName?: string; email?: string; password?: string; phone?: string }) {
    return this.auth.register(body);
  }

  @Post('login')
  login(@Body() body: { email?: string; password?: string }) {
    return this.auth.login(body);
  }

  @Get('me')
  @UseGuards(JwtGuard)
  me(@Req() req: { user: ProfileRow }) {
    return publicProfile(req.user);
  }
}
