import { spawn } from "node:child_process";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const tasks = ["dev:frontend", "dev:backend"].map((script) =>
  spawn(npm, ["run", script], { stdio: "inherit" }),
);

const stop = () => tasks.forEach((task) => task.kill("SIGTERM"));

process.on("SIGINT", stop);
process.on("SIGTERM", stop);
