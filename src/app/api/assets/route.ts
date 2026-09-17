import { NextRequest, NextResponse } from "next/server";
import { createAsset, listAssets } from "@/lib/assets";

export async function GET() {
  return NextResponse.json({ assets: listAssets() });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (!name) {
    return NextResponse.json({ error: "Asset name is required" }, { status: 400 });
  }

  const asset = createAsset({
    name,
    assetType: typeof body?.assetType === "string" ? body.assetType : "",
    notes: typeof body?.notes === "string" ? body.notes : "",
    customerName: typeof body?.customerName === "string" ? body.customerName : "",
    siteReference: typeof body?.siteReference === "string" ? body.siteReference : "",
    status: typeof body?.status === "string" ? body.status : undefined,
    nextInspectionDate: typeof body?.nextInspectionDate === "string" ? body.nextInspectionDate : null,
    leaseEndDate: typeof body?.leaseEndDate === "string" ? body.leaseEndDate : null,
    quantity: typeof body?.quantity === "number" ? body.quantity : undefined,
  });

  return NextResponse.json({ asset }, { status: 201 });
}
