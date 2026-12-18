import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const productsFile = path.join(projectRoot, 'src', 'data', 'products.js');

const COLOR_PALETTES = [
  { badgeColor: 'bg-purple-100 text-purple-800 border-purple-300', iconColor: 'text-purple-600' },
  { badgeColor: 'bg-blue-100 text-blue-800 border-blue-300', iconColor: 'text-blue-600' },
  { badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300', iconColor: 'text-emerald-600' },
  { badgeColor: 'bg-amber-50 text-amber-800 border-amber-200', iconColor: 'text-amber-600' },
  { badgeColor: 'bg-rose-100 text-rose-800 border-rose-300', iconColor: 'text-rose-600' },
  { badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300', iconColor: 'text-indigo-600' }
];

// Deterministic 6-category rotation queue so Gemini never defaults to repeating the same product
const ROTATING_PRODUCT_BACKLOG = [
  // Cycle 1
  { id: 'revolut', name: 'Revolut', category: 'Fintech & Consumer Super-App' },
  { id: 'miro', name: 'Miro', category: 'B2B PLG & Visual Collaboration' },
  { id: 'strava', name: 'Strava', category: 'Consumer Social Fitness & Habit' },
  { id: 'doordash', name: 'DoorDash', category: 'Three-Sided Logistics Marketplace' },
  { id: 'perplexity', name: 'Perplexity', category: 'AI Answer & Search Engine' },
  { id: 'cloudflare', name: 'Cloudflare', category: 'Edge Cloud & Security Infra' },
  // Cycle 2
  { id: 'wise', name: 'Wise', category: 'Cross-Border Payments & FX Rails' },
  { id: 'slack', name: 'Slack', category: 'Enterprise Messaging & Workflow' },
  { id: 'whatsapp', name: 'WhatsApp', category: 'Global Messaging & Business Rails' },
  { id: 'booking_com', name: 'Booking.com', category: 'Global Travel & OTA Marketplace' },
  { id: 'vercel', name: 'Vercel', category: 'Frontend Cloud & Developer DX' },
  { id: 'databricks', name: 'Databricks', category: 'Lakehouse Data & AI Platform' },
  // Cycle 3
  { id: 'adyen', name: 'Adyen', category: 'Unified Enterprise Acquiring' },
  { id: 'airtable', name: 'Airtable', category: 'No-Code Relational App Platform' },
  { id: 'discord', name: 'Discord', category: 'Community Voice & Social Graph' },
  { id: 'instacart', name: 'Instacart', category: 'Grocery Fulfillment & Retail Ads' },
  { id: 'supabase', name: 'Supabase', category: 'Open-Source Backend-as-a-Service' },
  { id: 'snowflake', name: 'Snowflake', category: 'Cloud Data Warehouse & Sharing' },
  // Cycle 4
  { id: 'plaid', name: 'Plaid', category: 'Open Banking & Account Linking' },
  { id: 'loom', name: 'Loom', category: 'Async Video & Viral PLG Loops' },
  { id: 'netflix', name: 'Netflix', category: 'Subscription Streaming & Personalization' },
  { id: 'vinted', name: 'Vinted', category: 'C2C Recommerce & Zero-Seller-Fee Moat' },
  { id: 'elevenlabs', name: 'ElevenLabs', category: 'Generative Voice & Audio AI' },
  { id: 'datadog', name: 'Datadog', category: 'Cloud Observability & Land-and-Expand' },
  // Cycle 5
  { id: 'nubank', name: 'Nubank', category: 'Digital Banking & Credit Underwriting' },
  { id: 'retool', name: 'Retool', category: 'Internal Tools & Developer Velocity' },
  { id: 'youtube', name: 'YouTube', category: 'Creator Revenue-Share & Video Engine' },
  { id: 'etsy', name: 'Etsy', category: 'Long-Tail Handmade Marketplace' },
  { id: 'postman', name: 'Postman', category: 'API Collaboration & Governance' },
  { id: 'hubspot', name: 'HubSpot', category: 'Inbound SMB CRM & Multi-Hub SaaS' },
  // Cycle 6
  { id: 'klarna', name: 'Klarna', category: 'BNPL Checkout & AI Shopping Network' },
  { id: 'monday_com', name: 'monday.com', category: 'Work OS & Horizontal Workflow' },
  { id: 'substack', name: 'Substack', category: 'Creator Publishing & Paid Subscriptions' },
  { id: 'deliveroo', name: 'Deliveroo', category: 'Urban Delivery & Editions Dark Kitchens' },
  { id: 'github_copilot', name: 'GitHub Copilot', category: 'Enterprise AI Coding & Ecosystem Distribution' },
  { id: 'twilio', name: 'Twilio', category: 'Programmable Communications APIs' },
  // Cycle 7
  { id: 'toast', name: 'Toast', category: 'Vertical Restaurant SaaS & Embedded Fintech' },
  { id: 'intercom', name: 'Intercom', category: 'AI-First Customer Service & Usage Pricing' },
  { id: 'calm', name: 'Calm', category: 'Consumer Wellness & Content Subscription' },
  { id: 'faire', name: 'Faire', category: 'B2B Wholesale Marketplace & Net-60 Credit' },
  { id: 'midjourney', name: 'Midjourney', category: 'Generative Visual AI & Community UX' },
  { id: 'okta', name: 'Okta', category: 'Enterprise Identity & Zero-Trust Access' }
];

function normalizeBrand(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/\b(ai|app|inc|hq|ide|platform)\b/g, '')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

function getTodayParis() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

async function discoverFlashModels(apiKey) {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.models || [])
      .filter(m => m.supportedGenerationMethods?.includes('generateContent') && /gemini.*flash/i.test(m.name))
      .map(m => m.name.replace(/^models\//, ''))
      .reverse();
  } catch {
    return [];
  }
}

async function callGemini(apiKey, prompt) {
  const discovered = await discoverFlashModels(apiKey);
  const models = [...new Set(['gemini-3.8-flash', 'gemini-flash-latest', ...discovered])];
  let lastError = null;

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.65
        }
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      lastError = new Error(`Model ${model} failed (${res.status}): ${errText.slice(0, 300)}`);
      console.warn(lastError.message);
      continue;
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      lastError = new Error(`Model ${model} returned empty content`);
      continue;
    }
    return JSON.parse(text);
  }

  throw lastError || new Error('All Gemini models failed');
}

function validateProduct(p, existingIds, existingBrands) {
  const requiredStrings = ['id', 'name', 'category', 'tagline', 'heroMetric', 'interviewCheatSheet'];
  for (const k of requiredStrings) {
    if (typeof p[k] !== 'string' || !p[k].trim()) {
      throw new Error(`Missing or invalid string field: ${k}`);
    }
  }
  p.id = p.id.toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, '');
  const brandKey = normalizeBrand(p.name) || normalizeBrand(p.id);

  if (existingIds.has(p.id) || existingBrands.has(brandKey)) {
    throw new Error(`Generated duplicate product: ${p.name} (id=${p.id}, brand=${brandKey})`);
  }
  if (!p.whatIsTheProduct?.summary || !Array.isArray(p.whatIsTheProduct?.coreSurfaces) || p.whatIsTheProduct.coreSurfaces.length < 3) {
    throw new Error('Invalid whatIsTheProduct structure');
  }
  if (!p.demographics?.geography || !p.demographics?.motivation || !p.demographics?.ageDistribution || !p.demographics?.retentionBenchmark) {
    throw new Error('Invalid demographics structure');
  }
  if (!Array.isArray(p.personas) || p.personas.length < 2) {
    throw new Error('Invalid personas structure');
  }
  if (!Array.isArray(p.nuances) || p.nuances.length < 2) {
    throw new Error('Invalid nuances structure');
  }
  if (!p.critiqueAnd10x?.proposal || !p.critiqueAnd10x?.tradeoffs) {
    throw new Error('Invalid critiqueAnd10x structure');
  }
  return p;
}

function buildPrompt(assignedTarget, existingNames) {
  const assignmentClause = assignedTarget
    ? `Write today's teardown SPECIFICALLY for "${assignedTarget.name}" (id: "${assignedTarget.id}", category: "${assignedTarget.category}"). Do NOT pick any other product.`
    : `Pick ONE iconic, real-world tech product that is strictly NOT in this already-covered list (${existingNames.join(', ')}) and NOT a variant of any product on that list.`;

  return `You are a Principal Product Manager writing a sharp, senior-PM interview teardown for ProdDaily.
${assignmentClause}

Return ONLY a valid JSON object matching this exact schema (no markdown fences, no extra keys):
{
  "id": "${assignedTarget ? assignedTarget.id : 'lowercase_snake_case_id'}",
  "name": "${assignedTarget ? assignedTarget.name : 'Product Name'}",
  "category": "${assignedTarget ? assignedTarget.category : 'Short 2-4 Word Category'}",
  "tagline": "One crisp sentence capturing the core product thesis",
  "heroMetric": "Real-world scale, revenue, or retention headline metrics",
  "whatIsTheProduct": {
    "summary": "2-3 sentence architectural and product overview",
    "coreSurfaces": [
      { "name": "Surface 1", "detail": "Concrete product mechanics" },
      { "name": "Surface 2", "detail": "Concrete product mechanics" },
      { "name": "Surface 3", "detail": "Concrete product mechanics" },
      { "name": "Surface 4", "detail": "Concrete product mechanics" }
    ]
  },
  "demographics": {
    "geography": "Key markets and geographic footprint",
    "motivation": "Core user/buyer motivation",
    "ageDistribution": "Primary user/buyer profile",
    "retentionBenchmark": "Concrete retention or NRR moat"
  },
  "personas": [
    {
      "name": "FirstName (Age, City) - 'Persona Nickname'",
      "archetype": "Short Archetype",
      "goal": "Primary goal",
      "painPoint": "Main friction before this product",
      "jtbd": "Jobs-to-be-done quote",
      "behavior": "Weekly usage pattern"
    },
    {
      "name": "FirstName (Age, City) - 'Persona Nickname'",
      "archetype": "Short Archetype",
      "goal": "Primary goal",
      "painPoint": "Main friction before this product",
      "jtbd": "Jobs-to-be-done quote",
      "behavior": "Weekly usage pattern"
    }
  ],
  "nuances": [
    { "title": "Strategic Nuance 1", "insight": "Deep PM insight on monetization, growth loop, or moat" },
    { "title": "Strategic Nuance 2", "insight": "Deep PM insight on product tradeoff or distribution" }
  ],
  "critiqueAnd10x": {
    "proposal": "Bold 10x product improvement proposal",
    "tradeoffs": "Key execution, business, or UX risks"
  },
  "interviewCheatSheet": "2-3 sentence senior PM interview soundbite summarizing business model, moat, and strategic edge."
}`;
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not set.');
  }

  // Import real JS array directly instead of regex-scraping keys (prevents quoted vs unquoted key blindness!)
  const mod = await import(`${pathToFileURL(productsFile).href}?t=${Date.now()}`);
  const curriculum = Array.isArray(mod.ALL_CURRICULUM_PRODUCTS) ? mod.ALL_CURRICULUM_PRODUCTS : [];

  const existingIds = new Set(curriculum.map(p => String(p.id || '').toLowerCase()).filter(Boolean));
  const existingNames = curriculum.map(p => p.name).filter(Boolean);
  const existingBrands = new Set(
    curriculum.flatMap(p => [normalizeBrand(p.name), normalizeBrand(p.id)]).filter(Boolean)
  );
  const existingDates = new Set(curriculum.map(p => p.releaseDate).filter(Boolean));
  const maxDay = curriculum.reduce((mx, p) => Math.max(mx, Number(p.day) || 0), 0);

  const todayStr = getTodayParis();
  const forceAdd = process.env.FORCE_ADD === 'true';

  if (existingDates.has(todayStr) && !forceAdd) {
    console.log(`Already have a product scheduled for ${todayStr}. Skipping.`);
    return;
  }

  const nextDay = maxDay + 1;
  const nextWeek = Math.ceil(nextDay / 5);
  const palette = COLOR_PALETTES[nextDay % COLOR_PALETTES.length];

  // Pick next uncovered product from deterministic 6-category rotation backlog
  const assignedTarget = ROTATING_PRODUCT_BACKLOG.find(
    item => !existingIds.has(item.id) && !existingBrands.has(normalizeBrand(item.name))
  ) || null;

  let validated = null;
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const targetForAttempt = attempt === 1 ? assignedTarget : null;
      console.log(
        `Generating Day ${nextDay} (${todayStr}) teardown via Gemini [attempt ${attempt}]${
          targetForAttempt ? ` -> ${targetForAttempt.name}` : ''
        }...`
      );
      const generated = await callGemini(apiKey, buildPrompt(targetForAttempt, existingNames));
      if (targetForAttempt) {
        generated.id = targetForAttempt.id;
        generated.name = targetForAttempt.name;
      }
      validated = validateProduct(generated, existingIds, existingBrands);
      break;
    } catch (err) {
      lastErr = err;
      console.warn(`Attempt ${attempt} validation failed: ${err.message}`);
    }
  }

  if (!validated) {
    throw lastErr || new Error('Failed to generate a unique valid product teardown after 3 attempts');
  }

  const finalProduct = {
    id: validated.id,
    week: nextWeek,
    day: nextDay,
    releaseDate: todayStr,
    name: validated.name,
    category: validated.category,
    badgeColor: palette.badgeColor,
    iconColor: palette.iconColor,
    tagline: validated.tagline,
    heroMetric: validated.heroMetric,
    whatIsTheProduct: validated.whatIsTheProduct,
    demographics: validated.demographics,
    personas: validated.personas,
    nuances: validated.nuances,
    critiqueAnd10x: validated.critiqueAnd10x,
    interviewCheatSheet: validated.interviewCheatSheet
  };

  const content = fs.readFileSync(productsFile, 'utf-8');
  const target = 'export const ALL_CURRICULUM_PRODUCTS = [\n';
  if (!content.includes(target)) {
    throw new Error('Could not find ALL_CURRICULUM_PRODUCTS array start');
  }

  const banner = `  // ========================================================\n  // DAY ${nextDay} (${todayStr}): ${finalProduct.name.toUpperCase()}\n  // ========================================================\n`;
  const objectString = '  ' + JSON.stringify(finalProduct, null, 2).replace(/\n/g, '\n  ') + ',\n\n';
  const updatedContent = content.replace(target, target + banner + objectString);

  fs.writeFileSync(productsFile, updatedContent, 'utf-8');
  console.log(`Added Day ${nextDay}: ${finalProduct.name} (${finalProduct.id}) for ${todayStr}`);
}

main().catch(err => {
  console.error('Daily teardown generation failed:', err);
  process.exit(1);
});
