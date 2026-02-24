import { Controller, Get } from "@nestjs/common";

@Controller()
export class AppController {
  @Get("health")
  getHealth() {
    const packageJson = require("../../package.json");
    return {
      ok: true,
      app_version: packageJson.version,
    };
  }
}
