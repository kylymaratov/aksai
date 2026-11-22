import { IsNotEmpty, Matches } from "class-validator";

export class RegisterGuestDto {
  @IsNotEmpty()
  visitorId: string;
}
