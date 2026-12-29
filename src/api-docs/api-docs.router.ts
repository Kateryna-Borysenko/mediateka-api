import { readFileSync } from "node:fs";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import type { JsonObject } from "swagger-ui-express";
import { parse } from "yaml";
import { logger } from "../logger.ts";

const descriptionFile = new URL("../../docs/openapi.yaml", import.meta.url);

function readDescription(): JsonObject {
  const description: unknown = parse(readFileSync(descriptionFile, "utf8"));
  // An empty file is valid YAML, but there is nothing to show.
  if (typeof description !== "object" || description === null) {
    throw new Error("docs/openapi.yaml does not contain an API description");
  }
  return description;
}

export const apiDocsRouter = Router();

// A broken description must not stop the rest of the API from starting.
try {
  const description = readDescription();
  apiDocsRouter.use(swaggerUi.serve);
  apiDocsRouter.get(
    "/",
    swaggerUi.setup(description, { customSiteTitle: "Mediateka API" }),
  );
} catch (error) {
  logger.error({ err: error }, "API documentation is unavailable");
  apiDocsRouter.use(() => {
    throw error;
  });
}
