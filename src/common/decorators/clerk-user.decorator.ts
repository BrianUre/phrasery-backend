import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { ClerkUser } from "../../admins/guards/clerk.guard";

export const ClerkUserDecorator = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): ClerkUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.clerk;
  },
);
