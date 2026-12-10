/// <reference types="@cloudflare/workers-types" />

import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { RecentFind } from "@/lib/types";

export const runtime = "nodejs";

type CloudflareEnv = {
  FINDS_DB?: D1Database;
  FIND_PHOTOS?: R2Bucket;
};

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  const limitValue = new URL(request.url).searchParams.get("limit");
  const requestedLimit = limitValue ? Number(limitValue) : 6;
  if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
    return jsonResponse({ error: "The report limit must be a positive integer." }, 400);
  }
  const limit = Math.min(requestedLimit, 20);

  const { env } = await getCloudflareContext({ async: true });
  const database = (env as CloudflareEnv).FINDS_DB;
  if (!database) {
    return jsonResponse(
      { error: "Recent find storage is not configured for this Cloudflare deployment.", reports: [] },
      503,
    );
  }

  try {
    const result = await database.prepare(
      `SELECT id, name, price, upc, store, submitted_at AS submittedAt
       FROM find_reports
       ORDER BY submitted_at DESC
       LIMIT ?`,
    )
      .bind(limit)
      .all<RecentFind>();

    return jsonResponse({ reports: result.results ?? [] });
  } catch (error) {
    console.error("Could not load find reports.", error);
    return jsonResponse(
      { error: "Recent community finds could not be loaded." },
      500,
    );
  }
}

export async function POST(request: Request) {
  const { env } = await getCloudflareContext({ async: true });
  const cloudflareEnv = env as CloudflareEnv;
  if (!cloudflareEnv.FINDS_DB) {
    return jsonResponse(
      { error: "Report storage is not configured for this Cloudflare deployment." },
      503,
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse(
      { error: "The report could not be read. Please try again." },
      400,
    );
  }

  const name = formData.get("name");
  const priceValue = formData.get("price");
  const upc = formData.get("upc");
  const store = formData.get("store");
  const photo = formData.get("photo");

  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 120 ||
    typeof priceValue !== "string" ||
    !/^\d+(?:\.\d{1,2})?$/.test(priceValue) ||
    typeof upc !== "string" ||
    !/^\d{8,14}$/.test(upc) ||
    typeof store !== "string" ||
    store.trim().length < 2 ||
    store.trim().length > 120
  ) {
    return jsonResponse(
      { error: "Check the name, price, UPC, and store fields." },
      400,
    );
  }

  const price = Number(priceValue);
  if (!Number.isFinite(price) || price <= 0 || price > 500) {
    return jsonResponse(
      { error: "Enter a price greater than $0 and no more than $500." },
      400,
    );
  }

  let image: File | undefined;
  if (photo instanceof File && photo.size > 0) {
    if (!ACCEPTED_IMAGE_TYPES.has(photo.type)) {
      return jsonResponse(
        { error: "Use a JPEG, PNG, WebP, or GIF image." },
        400,
      );
    }
    if (photo.size > MAX_PHOTO_BYTES) {
      return jsonResponse({ error: "Photos must be 3 MB or smaller." }, 400);
    }
    image = photo;
  } else if (photo && typeof photo !== "string") {
    return jsonResponse(
      { error: "The optional photo could not be read." },
      400,
    );
  }

  const report: RecentFind = {
    id: crypto.randomUUID(),
    name: name.trim(),
    price,
    upc,
    store: store.trim(),
    submittedAt: new Date().toISOString(),
  };
  const photoKey = image ? `finds/${report.id}` : null;

  try {
    if (image && photoKey) {
      if (!cloudflareEnv.FIND_PHOTOS) {
        return jsonResponse(
          { error: "Photo storage is not configured for this Cloudflare deployment." },
          503,
        );
      }
      await cloudflareEnv.FIND_PHOTOS.put(photoKey, await image.arrayBuffer(), {
        httpMetadata: { contentType: image.type },
      });
    }

    await cloudflareEnv.FINDS_DB.prepare(
      `INSERT INTO find_reports
        (id, name, price, upc, store, photo_key, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        report.id,
        report.name,
        report.price,
        report.upc,
        report.store,
        photoKey,
        report.submittedAt,
      )
      .run();

    return jsonResponse(
      { message: "Thanks! Your find has been submitted.", report },
      201,
    );
  } catch (error) {
    if (photoKey) {
      try {
        await cloudflareEnv.FIND_PHOTOS?.delete(photoKey);
      } catch (cleanupError) {
        console.error("Could not clean up an unlinked find photo.", cleanupError);
      }
    }
    console.error("Could not save find report.", error);
    return jsonResponse(
      { error: "Your find could not be saved. Please try again." },
      500,
    );
  }
}
