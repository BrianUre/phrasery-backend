import { IsString, IsNotEmpty, MaxLength } from "class-validator";

export class UpdateTextDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  content: string;
}
