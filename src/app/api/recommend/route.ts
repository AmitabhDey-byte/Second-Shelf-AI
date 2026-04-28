import { buildFallbackRecommendation } from "@/lib/matcher";
import type { Buyer, Listing, MatchResponse } from "@/lib/types";

type RequestPayload = {
  listing: Listing;
  buyers: Buyer[];
};

function extractJsonBlock(text: string) {
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1];

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }

  return text;
}

async function getGeminiRecommendation(payload: RequestPayload): Promise<MatchResponse> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return buildFallbackRecommendation(payload.listing, payload.buyers);
  }

  const prompt = `
You are helping an MVP called Second Shelf AI match surplus inventory with buyer businesses.
Return valid JSON only, with this exact shape:
{
  "provider": "Gemini",
  "listingTitle": "string",
  "summary": "string",
  "matches": [
    {
      "buyerId": "string",
      "buyerName": "string",
      "score": 0,
      "reason": "string",
      "routeType": "string",
      "expectedRecovery": "string",
      "urgency": "High" | "Medium" | "Low"
    }
  ]
}

Pick up to 3 best buyers. Keep reasons practical and supply-chain specific.
Listing:
${JSON.stringify(payload.listing, null, 2)}

Buyers:
${JSON.stringify(payload.buyers, null, 2)}
`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini request failed with status ${response.status}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
        }>;
      };
    }>;
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error("Gemini response did not include text");
  }

  const parsed = JSON.parse(extractJsonBlock(text)) as MatchResponse;
  return parsed;
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as RequestPayload;

    if (!payload?.listing || !payload?.buyers?.length) {
      return Response.json(
        { error: "Listing and buyer pool are required." },
        { status: 400 },
      );
    }

    try {
      const result = await getGeminiRecommendation(payload);
      return Response.json(result);
    } catch {
      const fallback = buildFallbackRecommendation(payload.listing, payload.buyers);
      return Response.json(fallback);
    }
  } catch {
    return Response.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
