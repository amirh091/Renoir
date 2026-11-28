import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const existing = request.cookies.get("aether_session")?.value;
  if (
    existing &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      existing,
    )
  )
    return NextResponse.next();
  const session = crypto.randomUUID();
  request.cookies.set("aether_session", session);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set("aether_session", session, {
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
export const config = {
  matcher: ["/", "/api/workspace", "/api/agent", "/api/export"],
};
