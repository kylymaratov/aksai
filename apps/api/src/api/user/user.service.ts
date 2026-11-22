import { PrismaService, RedisService } from "@aksai/database";
import { Injectable, Logger } from "@nestjs/common";
import { RegisterGuestDto } from "../auth/dto/register-guest.dto";
import { Request } from "express";
import { RegisterUserDto } from "../auth/dto/register-user.dto";
import bcrypt from "bcrypt";

@Injectable()
export class UserService {}
