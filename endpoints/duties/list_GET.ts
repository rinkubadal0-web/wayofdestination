import { schema, OutputType } from "./list_GET.schema";
import superjson from 'superjson';
import { db } from "../../helpers/db";
import { sql } from "kysely";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";

const MAX_LOCAL_RANGE_KM = 60;

/**
 * Applies the driver duty visibility timer logic for local open duties.
 * - Creates a view record if none exists (first_shown_at = now)
 * - Hides duties that are expired and within cooldown window
 * - Hides duties where visibility window has passed and driver hasn't offered
 * - Always shows duties where driver has already offered
 * Returns the filtered list of duty IDs that should be visible to this driver.
 */
async function applyLocalDutyTimerLogic(
  dutyIds: number[],
  driverId: number,
  visibilitySeconds: number,
  cooldownSeconds: number
): Promise<number[]> {
  if (dutyIds.length === 0) return [];

  const now = new Date();

  // Fetch existing view records for this driver and these duties
  const existingViews = await db
    .selectFrom("driverDutyViews")
    .select(["id", "dutyId", "firstShownAt", "expiredAt", "hasOffered"])
    .where("driverId", "=", driverId)
    .where("dutyId", "in", dutyIds)
    .execute();

  const viewsByDutyId = new Map(existingViews.map((v) => [v.dutyId, v]));

  // Determine which duties need a new view record
  const newViewDutyIds = dutyIds.filter((id) => !viewsByDutyId.has(id));

  // Bulk insert new view records
  if (newViewDutyIds.length > 0) {
    const newViews = newViewDutyIds.map((dutyId) => ({
      driverId,
      dutyId,
      firstShownAt: now,
      expiredAt: null,
      hasOffered: false,
    }));
    await db.insertInto("driverDutyViews").values(newViews).execute();

    // Add them to the map so we can include them in the visible list
    for (const dutyId of newViewDutyIds) {
      viewsByDutyId.set(dutyId, {
        id: 0, // placeholder, not needed for filtering
        dutyId,
        firstShownAt: now,
        expiredAt: null,
        hasOffered: false,
      });
    }
  }

  const dutiesToExpire: number[] = [];
  const visibleDutyIds: number[] = [];

  for (const dutyId of dutyIds) {
    const view = viewsByDutyId.get(dutyId);
    if (!view) {
      // Shouldn't happen after above logic, but be safe
      visibleDutyIds.push(dutyId);
      continue;
    }

    // If driver has already offered → always show
    if (view.hasOffered) {
      visibleDutyIds.push(dutyId);
      continue;
    }

    // If already expired and within cooldown window → hide
    if (view.expiredAt !== null) {
      const cooldownEndMs = new Date(view.expiredAt).getTime() + cooldownSeconds * 1000;
      if (now.getTime() < cooldownEndMs) {
        // Still in cooldown → hide
        continue;
      } else {
        // Cooldown has passed → show again (treat as fresh)
        visibleDutyIds.push(dutyId);
        continue;
      }
    }

    // Check if visibility window has passed
    const firstShownAt = new Date(view.firstShownAt);
    const visibilityEndMs = firstShownAt.getTime() + visibilitySeconds * 1000;

    if (now.getTime() > visibilityEndMs) {
      // Visibility window expired → mark as expired and hide
      dutiesToExpire.push(dutyId);
      continue;
    }

    // Still within visibility window → show
    visibleDutyIds.push(dutyId);
  }

  // Bulk update expired duties
  if (dutiesToExpire.length > 0) {
    console.log(`Marking ${dutiesToExpire.length} duties as expired for driver ${driverId}`);
    await db
      .updateTable("driverDutyViews")
      .set({ expiredAt: now })
      .where("driverId", "=", driverId)
      .where("dutyId", "in", dutiesToExpire)
      .where("expiredAt", "is", null)
      .execute();
  }

  return visibleDutyIds;
}

/**
 * Fetches visibility and cooldown seconds from admin_settings.
 */
async function fetchTimerSettings(): Promise<{
  visibilitySeconds: number;
  cooldownSeconds: number;
}> {
  const settings = await db
    .selectFrom("adminSettings")
    .select(["settingKey", "settingValue"])
    .where("settingKey", "in", [
      "duty_visibility_seconds",
      "duty_cooldown_seconds",
    ])
    .execute();

  let visibilitySeconds = 30;
  let cooldownSeconds = 60;

  for (const s of settings) {
    if (s.settingValue) {
      const parsed = parseFloat(s.settingValue);
      if (!isNaN(parsed)) {
        if (s.settingKey === "duty_visibility_seconds") visibilitySeconds = parsed;
        if (s.settingKey === "duty_cooldown_seconds") cooldownSeconds = parsed;
      }
    }
  }

  return { visibilitySeconds, cooldownSeconds };
}

export async function handle(request: Request) {
  try {
    const url = new URL(request.url);
    const statusParam = url.searchParams.get('status');
    const forUserIdParam = url.searchParams.get('forUserId');
    const postedByUserIdParam = url.searchParams.get('postedByUserId');
    const dutyTypeParam = url.searchParams.get('dutyType');
    const searchCityParam = url.searchParams.get('searchCity');
    const driverLatParam = url.searchParams.get('driverLat');
    const driverLngParam = url.searchParams.get('driverLng');
    const rangeKmParam = url.searchParams.get('rangeKm');
    const outstationRangeKmParam = url.searchParams.get('outstationRangeKm');

    const input = schema.parse({
      status: statusParam || 'open',
      forUserId: forUserIdParam ? parseInt(forUserIdParam, 10) : undefined,
      postedByUserId: postedByUserIdParam ? parseInt(postedByUserIdParam, 10) : undefined,
      dutyType: dutyTypeParam ?? undefined,
      searchCity: searchCityParam ?? undefined,
      driverLat: driverLatParam ? parseFloat(driverLatParam) : undefined,
      driverLng: driverLngParam ? parseFloat(driverLngParam) : undefined,
      rangeKm: rangeKmParam ? parseFloat(rangeKmParam) : undefined,
      outstationRangeKm: outstationRangeKmParam ? parseFloat(outstationRangeKmParam) : undefined,
    });

    // Authenticate the user (required for timer logic and security)
    let currentUserId: number | null = null;
    try {
      const { user } = await getServerUserSession(request);
      currentUserId = user.id;
    } catch (authError) {
      if (authError instanceof NotAuthenticatedError) {
        return new Response(
          superjson.stringify({ error: "Not authenticated" }),
          { status: 401 }
        );
      }
      throw authError;
    }

    let query = db
      .selectFrom('duties')
      .innerJoin('carTypes', 'duties.carTypeId', 'carTypes.id')
      .innerJoin('users', 'duties.posterId', 'users.id')
      .select([
        'duties.id',
        'duties.carTypeId',
        'duties.rideType',
        'duties.dutyDate',
        'duties.dutyTime',
        'duties.pickCity',
        'duties.pickAddress',
        'duties.pickLat',
        'duties.pickLng',
        'duties.dropCity',
        'duties.dropAddress',
        'duties.dropLat',
        'duties.dropLng',
        'duties.destinationCity',
        'duties.destinationAddress',
        'duties.totalAmount',
        'duties.driverEarn',
        'duties.commission',
        'duties.posterName',
        'duties.posterId',
        'duties.assignedDriverId',
        'duties.assignedCabId',
        'duties.status',
        'duties.createdAt',
        'duties.estimatedDistance',
        'duties.totalSeats',
        'duties.bookedSeats',
        'carTypes.name as carTypeName',
        'users.displayName as posterDisplayName',
        sql<number>`(SELECT COUNT(*) FROM duty_stops WHERE duty_id = duties.id)`.as('stopsCount')
      ]);

    // Apply status filter
    if (input.postedByUserId !== undefined) {
      // For "My Posted Duties" - show only open, accepted, and on_way (exclude completed and cancelled)
      query = query.where('duties.status', 'in', ['open', 'accepted', 'on_way']);
    } else {
      query = query.where('duties.status', '=', input.status);
    }

    // If forUserId is provided, filter by user involvement (poster OR assigned driver)
    if (input.forUserId !== undefined) {
      query = query.where((eb) =>
        eb.or([
          eb('duties.posterId', '=', input.forUserId!),
          eb('duties.assignedDriverId', '=', input.forUserId!)
        ])
      );
    }

    // If postedByUserId is provided, filter only by poster
    if (input.postedByUserId !== undefined) {
      query = query.where('duties.posterId', '=', input.postedByUserId);
    }

    // City-based classification: local = same city, outstation = different cities
    // This replaces the old rideType-based filtering
    if (input.dutyType === 'local') {
      // Same city rides (case-insensitive comparison)
      query = query.where(
        sql<boolean>`LOWER(duties.pick_city) = LOWER(duties.drop_city)`
      );
    } else if (input.dutyType === 'outstation') {
      // Different city rides (case-insensitive comparison)
      query = query.where(
        sql<boolean>`LOWER(duties.pick_city) != LOWER(duties.drop_city)`
      );
    }

    // City search: case-insensitive match on pickCity OR dropCity
    // When city search is active for outstation, distance filter is skipped (handled below)
    const hasCitySearch = input.searchCity !== undefined && input.searchCity.trim() !== '';
    if (hasCitySearch) {
      const cityPattern = `%${input.searchCity!.trim()}%`;
      query = query.where((eb) =>
        eb.or([
          eb('duties.pickCity', 'ilike', cityPattern),
          eb('duties.dropCity', 'ilike', cityPattern),
        ])
      );
    }

    // Haversine distance filter for LOCAL duties
    // Cap local range at MAX_LOCAL_RANGE_KM (60km)
    if (
      input.dutyType === 'local' &&
      input.driverLat !== undefined &&
      input.driverLng !== undefined &&
      input.rangeKm !== undefined
    ) {
      const { driverLat, driverLng } = input;
      const cappedRange = Math.min(input.rangeKm, MAX_LOCAL_RANGE_KM);

      console.log(`Local range filter: requested=${input.rangeKm}km, capped=${cappedRange}km`);

      query = query.where((eb) =>
        eb.or([
          // Duties without pick coordinates still show up
          eb('duties.pickLat', 'is', null),
          // Haversine formula
          sql<boolean>`(6371 * acos(cos(radians(${sql.val(driverLat)})) * cos(radians(duties.pick_lat)) * cos(radians(duties.pick_lng) - radians(${sql.val(driverLng)})) + sin(radians(${sql.val(driverLat)})) * sin(radians(duties.pick_lat)))) <= ${sql.val(cappedRange)}`,
        ])
      );
    }

    // Haversine distance filter for OUTSTATION duties
    // Only apply when city search is NOT active (city search overrides range)
    if (
      input.dutyType === 'outstation' &&
      !hasCitySearch &&
      input.driverLat !== undefined &&
      input.driverLng !== undefined &&
      input.outstationRangeKm !== undefined
    ) {
      const { driverLat, driverLng, outstationRangeKm } = input;

      console.log(`Outstation range filter: ${outstationRangeKm}km`);

      query = query.where((eb) =>
        eb.or([
          // Duties without pick coordinates still show up
          eb('duties.pickLat', 'is', null),
          // Haversine formula
          sql<boolean>`(6371 * acos(cos(radians(${sql.val(driverLat)})) * cos(radians(duties.pick_lat)) * cos(radians(duties.pick_lng) - radians(${sql.val(driverLng)})) + sin(radians(${sql.val(driverLat)})) * sin(radians(duties.pick_lat)))) <= ${sql.val(outstationRangeKm)}`,
        ])
      );
    }

    let duties = await query
      .orderBy('duties.dutyDate', 'asc')
      .orderBy('duties.dutyTime', 'asc')
      .execute();

    // Apply local duty timer logic for open local duties when authenticated
    // Only apply to the requesting driver themselves (not for admin/owner views)
    const shouldApplyTimerLogic =
      input.dutyType === 'local' &&
      input.status === 'open' &&
      input.postedByUserId === undefined &&
      input.forUserId === undefined &&
      currentUserId !== null;

    if (shouldApplyTimerLogic && currentUserId !== null) {
      const dutyIds = duties.map((d) => d.id);
      const { visibilitySeconds, cooldownSeconds } = await fetchTimerSettings();

      console.log(`Applying timer logic for driver ${currentUserId}: ${dutyIds.length} duties, visibility=${visibilitySeconds}s, cooldown=${cooldownSeconds}s`);

      const visibleDutyIds = await applyLocalDutyTimerLogic(
        dutyIds,
        currentUserId,
        visibilitySeconds,
        cooldownSeconds
      );

      const visibleSet = new Set(visibleDutyIds);
      duties = duties.filter((d) => visibleSet.has(d.id));

      console.log(`Timer logic result: ${duties.length} visible duties for driver ${currentUserId}`);
    }

    return new Response(superjson.stringify(duties satisfies OutputType));
  } catch (error) {
    console.error("Error listing duties:", error);
    return new Response(
      superjson.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500 }
    );
  }
}