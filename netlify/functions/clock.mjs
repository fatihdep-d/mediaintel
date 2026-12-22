import { execute, backup } from "../../server/store.mjs";
export const config = { schedule: "*/5 * * * *" };
export default async function () {
  await execute({ method: "TICK" });
  const now = new Date();
  if (now.getUTCHours() === 17 && now.getUTCMinutes() < 5) await backup();
}
