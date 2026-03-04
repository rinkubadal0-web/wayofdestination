import { schema, OutputType } from "./settings_GET.schema";
import { getServerUserSession } from '../../helpers/getServerUserSession';
import { db } from '../../helpers/db';
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user: currentUser } = await getServerUserSession(request);

    if (currentUser.role !== "admin") {
      return new Response(
        superjson.stringify({ error: "Unauthorized: Admin access required" }),
        { status: 403 }
      );
    }

    // Fetch settings from the admin_settings table
    const settingsRows = await db
      .selectFrom("adminSettings")
      .select(["settingKey", "settingValue"])
      .where("settingKey", "in", [
        "min_wallet_balance",
        "commission_rate",
        "cancellation_charge",
        "duty_visibility_seconds",
        "duty_cooldown_seconds",
      ])
      .execute();

    console.log("Fetched admin settings:", settingsRows);

    // Build a map for easy lookup
    const settingsMap = new Map<string, string>();
    for (const row of settingsRows) {
      settingsMap.set(row.settingKey, row.settingValue);
    }

    // Parse the settings and ensure all required settings exist
    const minWalletBalanceStr = settingsMap.get("min_wallet_balance");
    const commissionRateStr = settingsMap.get("commission_rate");
    const cancellationChargeStr = settingsMap.get("cancellation_charge");
    const dutyVisibilitySecondsStr = settingsMap.get("duty_visibility_seconds");
    const dutyCooldownSecondsStr = settingsMap.get("duty_cooldown_seconds");

    if (!minWalletBalanceStr || !commissionRateStr || !cancellationChargeStr) {
      const missing = [];
      if (!minWalletBalanceStr) missing.push("min_wallet_balance");
      if (!commissionRateStr) missing.push("commission_rate");
      if (!cancellationChargeStr) missing.push("cancellation_charge");
      
      return new Response(
        superjson.stringify({ error: `Missing required settings: ${missing.join(", ")}` }),
        { status: 500 }
      );
    }

    const minWalletBalance = parseFloat(minWalletBalanceStr);
    const commissionRate = parseFloat(commissionRateStr);
    const cancellationCharge = parseFloat(cancellationChargeStr);
    // Default duty timer values if not yet configured
    const dutyVisibilitySeconds = dutyVisibilitySecondsStr ? parseFloat(dutyVisibilitySecondsStr) : 30;
    const dutyCooldownSeconds = dutyCooldownSecondsStr ? parseFloat(dutyCooldownSecondsStr) : 60;

    if (isNaN(minWalletBalance) || isNaN(commissionRate) || isNaN(cancellationCharge)) {
      return new Response(
        superjson.stringify({ error: "Invalid number format in settings" }),
        { status: 500 }
      );
    }

    const settings: OutputType = {
      minWalletBalance,
      commissionRate,
      cancellationCharge,
      dutyVisibilitySeconds,
      dutyCooldownSeconds,
    };

    return new Response(superjson.stringify(settings), { status: 200 });
  } catch (error) {
    console.error("Error fetching admin settings:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}