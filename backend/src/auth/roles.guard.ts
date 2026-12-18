import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ProfileRow } from '../database/database.service';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;
    const user = context.switchToHttp().getRequest().user as ProfileRow | undefined;
    if (!user || !roles.includes(user.role)) {
      throw new ForbiddenException('فقط مدیر به این بخش دسترسی دارد.');
    }
    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException('حساب شما مسدود است.');
    }
    return true;
  }
}
