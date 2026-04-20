import "dotenv/config";
import { defaultOrder } from "./config.js";
import { runOrder } from "./order.js";

const args = new Set(process.argv.slice(2));
const submit = args.has("--submit");
const dryRun = args.has("--dry-run") || !submit;

if (dryRun && !submit) {
  console.log("Dry run — will stop one click before Place Order. Pass --submit to actually place.\n");
}

runOrder(defaultOrder, { submit })
  .then((result) => {
    console.log("\n=== Result ===");
    console.log(JSON.stringify(result, null, 2));
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
