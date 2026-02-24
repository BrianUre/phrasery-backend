import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { CanvaUser } from "../../user/guards/canva-jwt.guard";

export const CanvaUserDecorator = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): CanvaUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.canva;
  },
);
