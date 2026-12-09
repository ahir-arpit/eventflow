import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";

export async function GET() {
  try {
    const conn = await connectDB();
    await conn.connection.db?.admin().ping();
    return NextResponse.json({ status: "ok", database: "mongodb" });
  } catch (error) {
    console.error("Health check error:", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
