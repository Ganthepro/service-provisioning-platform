import type { NextRequest } from "next/server";
import { applyList } from "@/lib/mock/paginate";
import { store, withJobUrl } from "@/lib/mock/store";

/** Spans all four job types in one list, exactly like the real endpoint. */
export async function GET(request: NextRequest) {
  const page = applyList(store.jobs, request.nextUrl.searchParams, {
    searchFields: ["serviceName", "version"],
    defaultSort: "-createdAt",
  });

  return Response.json({ ...page, data: page.data.map(withJobUrl) });
}
