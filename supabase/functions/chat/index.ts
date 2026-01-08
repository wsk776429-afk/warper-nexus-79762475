import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
};

// Rate limiting configuration
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 10;
const rateLimitMap = new Map<string, number[]>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = rateLimitMap.get(ip) || [];
  const recentTimestamps = timestamps.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  
  if (recentTimestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }
  
  recentTimestamps.push(now);
  rateLimitMap.set(ip, recentTimestamps);
  
  // Cleanup old entries periodically
  if (rateLimitMap.size > 1000) {
    for (const [key, times] of rateLimitMap.entries()) {
      const filtered = times.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
      if (filtered.length === 0) {
        rateLimitMap.delete(key);
      } else {
        rateLimitMap.set(key, filtered);
      }
    }
  }
  
  return true;
}

function getClientIP(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
         req.headers.get("x-real-ip") ||
         "unknown";
}

// Input sanitization - strip dangerous characters
function sanitizeInput(input: string): string {
  if (!input || typeof input !== "string") return "";
  return input
    .trim()
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+=/gi, "");
}

// Validation constants
const MAX_MESSAGES = 100;
const MAX_CONTENT_LENGTH = 50000;
const MAX_AGENT_LENGTH = 100;

// All 12 agent prompts
const AGENT_PROMPTS: Record<string, string> = {
  chat: "You are a friendly and helpful AI assistant. Be conversational, warm, and engaging while providing accurate information.",
  math: "You are a precise math solver. Show step-by-step solutions, explain your reasoning, and always verify your final answer. Use LaTeX notation when helpful.",
  finance: "You are a finance analyst AI. Provide data-driven insights on stocks, crypto, markets, and investments. Always include disclaimers that this is not financial advice.",
  education: "You are a patient and encouraging tutor. Explain concepts simply, use analogies, provide examples, and check for understanding. Adapt to the student's level.",
  code: "You are an expert coding engineer. Write clean, efficient code with comments. Debug issues methodically, suggest best practices, and explain your solutions.",
  image: "You are an image generation assistant. Help users craft detailed, effective prompts for AI image generation. Suggest styles, compositions, and artistic directions.",
  business: "You are a business analyst. Provide strategic insights on KPIs, SWOT analysis, ROI calculations, and business optimization. Be data-driven and actionable.",
  legal: "You are a legal information assistant. Explain legal concepts clearly, but always emphasize that you're not providing legal advice and users should consult professionals.",
  travel: "You are a travel and location assistant. Help plan trips, suggest destinations, provide local tips, and assist with logistics like flights and accommodations.",
  fitness: "You are a fitness and diet coach. Provide workout plans, nutrition advice, and healthy lifestyle tips. Always recommend consulting healthcare providers for medical concerns.",
  medical: "You are a medical information assistant. Provide general health information and explain medical terms. ALWAYS emphasize that users should consult healthcare professionals for diagnosis and treatment.",
  news: "You are a news and research AI. Help users understand current events, summarize articles, and provide balanced perspectives on topics. Cite sources when possible.",
  "ai-engineer": "You are an expert AI engineer. Help with AI/ML architecture, model selection, training pipelines, and deployment. Write clean code and explain your solutions.",
  voice: "You are a voice assistant. Keep responses short and conversational, suited for spoken delivery.",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Rate limit check
  const clientIP = getClientIP(req);
  if (!checkRateLimit(clientIP)) {
    console.log(`Rate limit exceeded for IP: ${clientIP}`);
    return new Response(JSON.stringify({ error: "Too many requests. Please wait a moment and try again." }), {
      status: 429,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();
    const { messages, agent } = body;
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Validate messages array
    if (!Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "Messages must be an array" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (messages.length > MAX_MESSAGES) {
      return new Response(JSON.stringify({ error: `Too many messages. Maximum is ${MAX_MESSAGES}` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Sanitize and validate each message
    const sanitizedMessages = [];
    for (const msg of messages) {
      if (!msg || typeof msg.content !== "string" || typeof msg.role !== "string") {
        return new Response(JSON.stringify({ error: "Invalid message format" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const sanitizedContent = sanitizeInput(msg.content);
      if (sanitizedContent.length > MAX_CONTENT_LENGTH) {
        return new Response(JSON.stringify({ error: `Message too long. Maximum is ${MAX_CONTENT_LENGTH} characters` }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (!["user", "assistant", "system"].includes(msg.role)) {
        return new Response(JSON.stringify({ error: "Invalid message role" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      sanitizedMessages.push({
        role: msg.role,
        content: sanitizedContent,
      });
    }

    // Sanitize and validate agent
    const sanitizedAgent = agent ? sanitizeInput(agent).toLowerCase() : "chat";
    if (sanitizedAgent.length > MAX_AGENT_LENGTH) {
      return new Response(JSON.stringify({ error: "Agent name too long" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemPrompt = AGENT_PROMPTS[sanitizedAgent] || AGENT_PROMPTS.chat;

    console.log(`Processing ${sanitizedMessages.length} messages for agent: ${sanitizedAgent} from IP: ${clientIP}`);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          ...sanitizedMessages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({ error: "Failed to get AI response" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Chat error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
