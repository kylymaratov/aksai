import { Body, Controller, Post } from "@nestjs/common";
import { RegisterGuestDto } from "./dto/register-guest.dto";
import { RegisterUserDto } from "./dto/register-user.dto";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("guest/register")
  registerGuest(@Body() body: RegisterGuestDto) {
    return this.authService.registerGuest(body);
  }

  @Post("register")
  registerUser(@Body() body: RegisterUserDto) {
    return this.authService.registerUser(body);
  }
}
