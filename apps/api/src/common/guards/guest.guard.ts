import { CanActivate, Injectable } from "@nestjs/common";

@Injectable()
export class GuestGuard implements CanActivate {
  canActivate() {
    return false;
  }
}
