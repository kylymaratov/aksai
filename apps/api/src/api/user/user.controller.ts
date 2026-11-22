import { Body, Controller, Post, Req } from "@nestjs/common";
import { UserService } from "./user.service";
import { RegisterGuestDto } from "./dto/register-guest.dto";
import type { Request } from "express";
import { RegisterUserDto } from "./dto/register-user.dto";

@Controller("user")
export class UserController {
  constructor(private readonly userService: UserService) {}
}
