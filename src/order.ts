import { Stagehand } from "@browserbasehq/stagehand";
import { z } from "zod";
import type { OrderConfig } from "./config.js";

export type OrderResult = {
  submitted: boolean;
  summary: {
    items: { name: string; price: string }[];
    subtotal: string;
    total: string;
    etaMinutes?: number;
  } | null;
  confirmation: {
    orderNumber?: string;
    etaMinutes?: number;
    totalCharged?: string;
  } | null;
  sessionUrl: string | undefined;
};

export async function runOrder(
  order: OrderConfig,
  opts: { submit: boolean },
): Promise<OrderResult> {
  const contextId = required("BROWSERBASE_CONTEXT_ID");
  const apiKey = required("BROWSERBASE_API_KEY");
  const projectId = required("BROWSERBASE_PROJECT_ID");
  required("ANTHROPIC_API_KEY");

  const stagehand = new Stagehand({
    env: "BROWSERBASE",
    apiKey,
    model: "anthropic/claude-sonnet-4-20250514",
    verbose: 1,
    browserbaseSessionCreateParams: {
      projectId,
      browserSettings: {
        context: { id: contextId, persist: true },
      },
    },
  });

  await stagehand.init();
  const page = stagehand.context.pages()[0] ?? (await stagehand.context.newPage());
  const sessionUrl = stagehand.browserbaseSessionURL;
  if (sessionUrl) console.log(`→ Live view: ${sessionUrl}`);

  let summary: OrderResult["summary"] = null;
  let confirmation: OrderResult["confirmation"] = null;
  let submitted = false;

  try {
    console.log(`→ Opening ${order.storeUrl}`);
    await page.goto(order.storeUrl, { waitUntil: "domcontentloaded" });

    const auth = await stagehand.extract(
      "Is the user currently logged into DoorDash? Look for an account/profile menu vs a Sign In button in the header.",
      z.object({
        loggedIn: z.boolean(),
        detail: z.string().describe("one-sentence evidence"),
      }),
    );
    console.log(`→ Auth check: ${auth.loggedIn ? "logged in" : "NOT logged in"} (${auth.detail})`);
    if (!auth.loggedIn) {
      throw new Error(
        "Not logged in. Run `npm run bootstrap` and log into DoorDash in the live view.",
      );
    }

    if (order.addressLabel) {
      await stagehand.act(
        `If the delivery address is not already "${order.addressLabel}", open the address selector in the header and choose the "${order.addressLabel}" saved address. If it already matches, do nothing.`,
      );
    }

    for (const item of order.items) {
      const qty = item.quantity ?? 1;
      console.log(`→ Adding ${qty}× ${item.name}${item.modifiers ? ` (${item.modifiers})` : ""}`);
      await stagehand.act(`Find the menu item called "${item.name}" and click it to open its detail view.`);
      if (item.modifiers) {
        await stagehand.act(`Apply these modifiers: ${item.modifiers}. Select each option accordingly.`);
      }
      if (qty > 1) {
        await stagehand.act(`Set the quantity to ${qty} using the quantity stepper.`);
      }
      await stagehand.act("Click the button that adds this item to the cart (usually labeled 'Add to cart').");
    }

    await stagehand.act("Open the cart / checkout view.");
    await stagehand.act("Proceed to the checkout page.");

    if (order.tip > 0) {
      await stagehand.act(
        `Set the courier tip to $${order.tip}. If there is no exact preset, use the custom tip field.`,
      );
    }

    if (order.deliveryInstructions) {
      await stagehand.act(
        `Fill the delivery instructions / dropoff notes field with: "${order.deliveryInstructions}".`,
      );
    }

    summary = await stagehand.extract(
      "From the checkout page, extract each line item (name + price), the subtotal, the total (after fees/tip/tax), and the delivery ETA in minutes if shown.",
      z.object({
        items: z.array(z.object({ name: z.string(), price: z.string() })),
        subtotal: z.string(),
        total: z.string(),
        etaMinutes: z.number().optional(),
      }),
    );
    console.log("→ Checkout summary:");
    console.log(JSON.stringify(summary, null, 2));

    if (!opts.submit) {
      console.log("\nDry run complete. Not submitting. Run with --submit to place the order.");
      return { submitted, summary, confirmation, sessionUrl };
    }

    console.log("→ Placing order…");
    await stagehand.act("Click the final 'Place order' button to submit the order.");

    await page.waitForLoadState("networkidle", 20000).catch(() => {});

    confirmation = await stagehand.extract(
      "On the order confirmation page, extract: the order number if shown, the delivery ETA in minutes, and the total amount charged.",
      z.object({
        orderNumber: z.string().optional(),
        etaMinutes: z.number().optional(),
        totalCharged: z.string().optional(),
      }),
    );
    submitted = true;
    console.log("→ Confirmation:");
    console.log(JSON.stringify(confirmation, null, 2));
  } finally {
    await stagehand.close();
  }

  return { submitted, summary, confirmation, sessionUrl };
}

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} in env.`);
  return v;
}
