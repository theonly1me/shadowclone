import { randomBytes } from "node:crypto";

export const newKey = () => "scproject_" + randomBytes(32).toString("hex");
