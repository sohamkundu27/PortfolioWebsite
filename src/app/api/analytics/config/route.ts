import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const consentCountries = new Set(
  "AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH".split(" "),
);

export function GET(request: NextRequest) {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com").trim().replace(/\/$/, "");
  const countryHeader = request.headers.get("x-vercel-ip-country") ?? "";
  const country = /^[A-Z]{2}$/.test(countryHeader) && countryHeader !== "XX" ? countryHeader : undefined;
  const regionHeader = request.headers.get("x-vercel-ip-country-region") ?? "";
  const region = country && /^[A-Z0-9]{1,3}$/.test(regionHeader) ? `${country}-${regionHeader}` : undefined;
  const requireConsent = process.env.POSTHOG_REQUIRE_OPT_IN === "1" || !country || consentCountries.has(country);
  const headers = { "Cache-Control": "private, no-store" };

  if (!token || !/^phc_[a-zA-Z0-9]+$/.test(token) || !/^https:\/\/(us|eu)\.i\.posthog\.com$/.test(host)) {
    return new NextResponse(null, { status: 204, headers });
  }

  return NextResponse.json({ token, host, country, region, requireConsent }, { headers });
}
