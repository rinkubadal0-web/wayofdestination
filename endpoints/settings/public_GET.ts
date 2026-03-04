import { schema, OutputType } from "./public_GET.schema";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { db } from "../../helpers/db";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    // Verify authentication (any role is allowed)
    await getServerUserSession(request);

    // Fetch the public settings
    const settings = await db
      .selectFrom("adminSettings")
      .select(["settingKey", "settingValue"])
      .where("settingKey", "in", [
        "cancellation_charge",
        "per_km_rate",
        "duty_visibility_seconds",
        "duty_cooldown_seconds",
        "min_wallet_balance",
      ])
      .execute();

    // Defaults
    let cancellationCharge = 0;
    let perKmRate = 12;
    let dutyVisibilitySeconds = 30;
    let dutyCooldownSeconds = 60;
    let minWalletBalance = 500;

    for (const setting of settings) {
      if (setting.settingValue) {
        const parsed = parseFloat(setting.settingValue);
        if (!isNaN(parsed)) {
          if (setting.settingKey === "cancellation_charge") {
            cancellationCharge = parsed;
          } else if (setting.settingKey === "per_km_rate") {
            perKmRate = parsed;
          } else if (setting.settingKey === "duty_visibility_seconds") {
            dutyVisibilitySeconds = parsed;
          } else if (setting.settingKey === "duty_cooldown_seconds") {
            dutyCooldownSeconds = parsed;
          } else if (setting.settingKey === "min_wallet_balance") {
            minWalletBalance = parsed;
          }
        }
      }
    }

    return new Response(
      superjson.stringify({
        cancellationCharge,
        perKmRate,
        dutyVisibilitySeconds,
        dutyCooldownSeconds,
        minWalletBalance,
      } satisfies OutputType)
    );
  } catch (error) {
    if (error instanceof Error) {
      // Handle auth errors specifically if needed, or generic errors
      const status = error.message.includes("Not authenticated") ? 401 : 500;
      return new Response(superjson.stringify({ error: error.message }), {
        status,
      });
    }
    return new Response(
      superjson.stringify({ error: "An unknown error occurred" }),
      { status: 500 }
    );
  }
}