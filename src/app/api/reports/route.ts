import { randomUUID } from "node:crypto";
import { saveFindReport } from "@/lib/report-service";

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

export async function POST(request: Request) {
  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { error: "The report could not be read. Please try again." },
      { status: 400 },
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
    return Response.json(
      { error: "Check the name, price, UPC, and store fields." },
      { status: 400 },
    );
  }

  const price = Number(priceValue);
  if (!Number.isFinite(price) || price <= 0 || price > 500) {
    return Response.json(
      { error: "Enter a price greater than $0 and no more than $500." },
      { status: 400 },
    );
  }

  let photoDataUrl: string | undefined;
  if (photo instanceof File && photo.size > 0) {
    if (!photo.type.startsWith("image/")) {
      return Response.json(
        { error: "The optional photo must be an image." },
        { status: 400 },
      );
    }

    if (photo.size > MAX_PHOTO_BYTES) {
      return Response.json(
        { error: "Photos must be 3 MB or smaller." },
        { status: 400 },
      );
    }

    const base64 = Buffer.from(await photo.arrayBuffer()).toString("base64");
    photoDataUrl = `data:${photo.type};base64,${base64}`;
  } else if (photo && typeof photo !== "string") {
    return Response.json(
      { error: "The optional photo could not be read." },
      { status: 400 },
    );
  }

  saveFindReport({
    id: randomUUID(),
    name: name.trim(),
    price,
    upc,
    store: store.trim(),
    photoDataUrl,
    submittedAt: new Date().toISOString(),
  });

  return Response.json(
    { message: "Thanks! Your find has been submitted." },
    { status: 201 },
  );
}
