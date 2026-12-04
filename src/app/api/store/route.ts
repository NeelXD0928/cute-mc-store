import { NextResponse } from "next/server";
import { getPublicStoreData } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicStoreData();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to fetch store data:", error);
    return NextResponse.json(
      { error: "Failed to load store data." },
      { status: 500 }
    );
  }
}
