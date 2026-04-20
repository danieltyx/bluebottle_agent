import "dotenv/config";
import { Browserbase } from "@browserbasehq/sdk";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

/**
 * One-time: creates a persistent Browserbase Context, opens a live session
 * pointed at DoorDash, and prints the live-view URL. You log into your
 * DoorDash account in that tab, then hit Enter here. Cookies flush to the
 * Context. Save the printed BROWSERBASE_CONTEXT_ID into .env.
 */
async function main() {
  const apiKey = required("BROWSERBASE_API_KEY");
  const projectId = required("BROWSERBASE_PROJECT_ID");

  const bb = new Browserbase({ apiKey });

  const existing = process.env.BROWSERBASE_CONTEXT_ID;
  const contextId = existing ?? (await bb.contexts.create({ projectId })).id;

  if (!existing) {
    console.log(`\nCreated new Browserbase Context: ${contextId}`);
    console.log(`Copy this into .env as BROWSERBASE_CONTEXT_ID before ordering.\n`);
  } else {
    console.log(`\nReusing Context ${contextId} (refreshing login).\n`);
  }

  const session = await bb.sessions.create({
    projectId,
    browserSettings: {
      context: { id: contextId, persist: true },
    },
  });

  const liveViewUrl = `https://www.browserbase.com/sessions/${session.id}`;
  console.log(`Session: ${session.id}`);
  console.log(`Live view (open in your browser, log into DoorDash here):\n  ${liveViewUrl}\n`);

  const rl = readline.createInterface({ input, output });
  await rl.question("Press Enter after you've finished logging in... ");
  rl.close();

  await bb.sessions.update(session.id, {
    projectId,
    status: "REQUEST_RELEASE",
  });

  console.log("\nSession released. Context cookies should now be persisted.");
  console.log(`BROWSERBASE_CONTEXT_ID=${contextId}`);
}

function required(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing ${name} in env. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
  return v;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
