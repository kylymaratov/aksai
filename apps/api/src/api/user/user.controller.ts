import { Body, Controller, Post, Req } from "@nestjs/common";
import { UserService } from "./user.service";
import { RegisterGuestDto } from "./dto/register-guest.dto";
import type { Request } from "express";
import { RegisterUserDto } from "./dto/register-user.dto";

@Controller("user")
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post("guest/register")
  registerGuest(@Req() req: Request, @Body() body: RegisterGuestDto) {
    return this.userService.registerGuest(req, body);
  }

  @Post("register")
  registerUser(@Req() req: Request, @Body() body: RegisterUserDto) {
    return this.userService.registerUser(req, body);
  }
}
