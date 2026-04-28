import { NextRequest } from "next/server";
import type { VisionExtraction } from "@/lib/vision";

type GeminiGenerateResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
};

function estimateExpiryDays(rawText: string) {
  const normalized = rawText.toLowerCase();

  const ddmmyyyy = normalized.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    const target = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    const diff = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (Number.isFinite(diff) && diff > 0) return diff;
  }

  const yyyymmdd = normalized.match(/(\d{4})[\/\-](\d{2})[\/\-](\d{2})/);
  if (yyyymmdd) {
    const [, yyyy, mm, dd] = yyyymmdd;
    const target = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    const diff = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (Number.isFinite(diff) && diff > 0) return diff;
  }

  return null;
}

function deriveTitle(rawText: string) {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines[0] ?? "Uploaded inventory";
}

function deriveCondition(rawText: string) {
  const text = rawText.toLowerCase();

  if (text.includes("cold") || text.includes("refrigerat")) return "Cold chain maintained";
  if (text.includes("sealed")) return "Sealed";
  if (text.includes("fragile")) return "Handle with care";
  return "Needs seller review";
}

async function runGeminiImageExtraction(
  imageContent: string,
  mimeType: string,
): Promise<VisionExtraction> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing.");
  }

  const prompt = `
You are extracting product label information from an uploaded package image for a supply chain app.
Return valid JSON only with this exact shape:
{
  "title": "string",
  "notes": "string",
  "condition": "string",
  "expiryDays": 0,
  "rawText": "string"
}

Rules:
- "title" should be the product name visible on the package.
- "notes" should summarize useful packaging or storage details.
- "condition" should be a practical inventory condition such as "Sealed", "Cold chain maintained", or "Needs seller review".
- "expiryDays" should be an integer estimate if an expiry or use-before date is visible, otherwise use null.
- "rawText" should contain the main readable text from the label.
`;

  const models = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];
  let data: GeminiGenerateResponse | null = null;
  let lastError = "Gemini image extraction failed.";

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            generationConfig: {
              responseMimeType: "application/json",
            },
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType,
                      data: imageContent,
                    },
                  },
                ],
              },
            ],
          }),
        },
      );

      if (response.ok) {
        data = (await response.json()) as GeminiGenerateResponse;
        break;
      }

      const errorText = await response.text();
      lastError = `${model} failed with status ${response.status}: ${errorText}`;

      if (response.status === 503 && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        continue;
      }

      break;
    }

    if (data) {
      break;
    }
  }

  if (!data) {
    throw new Error(lastError);
  }

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini vision fallback did not return text.");
  }

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  const jsonText =
    firstBrace >= 0 && lastBrace > firstBrace
      ? text.slice(firstBrace, lastBrace + 1)
      : text;

  const parsed = JSON.parse(jsonText) as VisionExtraction;
  return {
    title: parsed.title || deriveTitle(parsed.rawText || ""),
    notes: parsed.notes || (parsed.rawText || "").slice(0, 280),
    condition: parsed.condition || deriveCondition(parsed.rawText || ""),
    expiryDays:
      typeof parsed.expiryDays === "number"
        ? parsed.expiryDays
        : estimateExpiryDays(parsed.rawText || ""),
    rawText: parsed.rawText || "",
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { imageBase64?: string };

    if (!body.imageBase64) {
      return Response.json({ error: "imageBase64 is required." }, { status: 400 });
    }

    const [header, payload] = body.imageBase64.split(",");
    const mimeTypeMatch = header?.match(/data:(.*?);base64/);
    const mimeType = mimeTypeMatch?.[1] ?? "image/png";
    const imageContent = payload ?? body.imageBase64;

    const extraction = await runGeminiImageExtraction(imageContent, mimeType);
    return Response.json(extraction);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to analyze image.";
    return Response.json({ error: message }, { status: 500 });
  }
}
