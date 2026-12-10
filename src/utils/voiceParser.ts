import { MenuItem, StockId, VoiceParseResult } from '../types';

const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  ek: 1,
  aik: 1,
  ik: 1,
  one: 1,
  do: 2,
  two: 2,
  teen: 3,
  three: 3,
  chaar: 4,
  char: 4,
  four: 4,
  paanch: 5,
  panch: 5,
  five: 5,
  cheh: 6,
  che: 6,
  six: 6,
  saat: 7,
  seven: 7,
  aath: 8,
  eight: 8,
  nau: 9,
  nine: 9,
  das: 10,
  ten: 10,
};

const STOCK_SYNONYMS: { stockId: StockId; keywords: string[] }[] = [
  { stockId: 'cheeni', keywords: ['cheeni', 'chini', 'sugar', 'meetha'] },
  { stockId: 'chicken', keywords: ['chicken', 'murgi', 'murghi', 'gosht'] },
  { stockId: 'rice', keywords: ['rice', 'chawal', 'chaawal', 'basmati'] },
  { stockId: 'chai_patti', keywords: ['patti', 'chai patti', 'tea leaves', 'chay patti'] },
];

function normalizeWordNumber(token: string): number | null {
  const clean = token.toLowerCase().trim();
  if (/^\d+$/.test(clean)) {
    return parseInt(clean, 10);
  }
  if (clean in NUMBER_WORDS) {
    return NUMBER_WORDS[clean];
  }
  return null;
}

export function parseVoiceCommand(rawInput: string, menuItems: MenuItem[]): VoiceParseResult {
  const rawText = rawInput.trim();
  const text = rawText.toLowerCase();

  if (!text) {
    return {
      type: 'unknown',
      rawText,
      message: 'Kuch sunai nahi diya. Dubara bolen ya likhen.',
    };
  }

  // 1. Check if this is a Stock query ("Cheeni kitni bachi hai?", "Chicken kitna hai?", "Rice stock?")
  const isStockQuestion =
    text.includes('kitni') ||
    text.includes('kitna') ||
    text.includes('bachi') ||
    text.includes('bacha') ||
    text.includes('stock') ||
    text.includes('baqi') ||
    text.includes('baki') ||
    text.includes('remaining') ||
    text.includes('how much');

  if (isStockQuestion) {
    for (const entry of STOCK_SYNONYMS) {
      if (entry.keywords.some((kw) => text.includes(kw))) {
        return {
          type: 'stock_query',
          stockId: entry.stockId,
          rawText,
        };
      }
    }
  }

  // 2. Extract table / token / parcel label
  let tableLabel = 'Counter Order';
  const tableMatch = text.match(/(?:table|mez|tb)\s*(?:no\.?|number|#)?\s*(\d+|ek|aik|do|teen|chaar|char|paanch|che|saat|aath)/i);
  const tokenMatch = text.match(/(?:token|slip)\s*(?:no\.?|number|#)?\s*(\d+)/i);

  if (tableMatch) {
    const num = normalizeWordNumber(tableMatch[1]) ?? tableMatch[1];
    tableLabel = `Table ${num}`;
  } else if (tokenMatch) {
    tableLabel = `Token #${tokenMatch[1]}`;
  } else if (text.includes('parcel') || text.includes('takeaway') || text.includes('pack')) {
    tableLabel = 'Parcel';
  }

  // 3. Remove table prefix clause before parsing item quantities
  let itemText = text
    .replace(/(?:table|mez|tb)\s*(?:no\.?|number|#)?\s*(?:\d+|ek|aik|do|teen|chaar|char|paanch|che|saat|aath)\s*(?:pe|par|per|pay|ka|ki|ke|for)?/gi, ' ')
    .replace(/(?:token|slip)\s*(?:no\.?|number|#)?\s*\d+\s*(?:pe|par|per|pay|ka|ki|ke|for)?/gi, ' ')
    .replace(/\b(?:aur|and|plus|with|plate|plates|cup|cups|piece|pieces|pcs|bhej|do|lagao|laga|dena|karo)\b/gi, (match) =>
      // keep "do" only if it is right before a food item or number; otherwise separator
      match.toLowerCase() === 'do' ? ' do ' : ','
    );

  // Build flat list of (alias, menuItem) sorted longest alias first
  const aliasPairs: { alias: string; menuItem: MenuItem }[] = [];
  for (const item of menuItems) {
    for (const alias of item.aliases) {
      aliasPairs.push({ alias: alias.toLowerCase(), menuItem: item });
    }
  }
  aliasPairs.sort((a, b) => b.alias.length - a.alias.length);

  // Split by commas or find matches sequentially with preceding quantity
  const matchedMap = new Map<string, { menuItem: MenuItem; quantity: number }>();

  // Scan segments split by comma
  const segments = itemText.split(/[,&+\n]+/).map((s) => s.trim()).filter(Boolean);

  for (const segment of segments) {
    let working = segment;
    // Also handle "2 biryani 1 chai" inside single segment without commas
    for (const pair of aliasPairs) {
      const escaped = pair.alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(
        `(?:(\\d+|ek|aik|ik|one|do|two|teen|three|chaar|char|four|paanch|panch|five|cheh|che|six|saat|seven|aath|eight|nau|nine|das|ten)\\s+)?\\b${escaped}\\b`,
        'i'
      );
      const match = working.match(regex);
      if (match) {
        const qty = match[1] ? normalizeWordNumber(match[1]) ?? 1 : 1;
        const existing = matchedMap.get(pair.menuItem.id);
        if (existing) {
          existing.quantity += qty;
        } else {
          matchedMap.set(pair.menuItem.id, { menuItem: pair.menuItem, quantity: qty });
        }
        // Blank out matched portion so shorter aliases don't double-match
        working = working.replace(match[0], ' ');
      }
    }
  }

  const parsedItems = Array.from(matchedMap.values());

  if (parsedItems.length === 0) {
    // Fallback: maybe user asked stock question without "kitni/bachi" e.g. "Cheeni stock"
    for (const entry of STOCK_SYNONYMS) {
      if (entry.keywords.some((kw) => text.includes(kw))) {
        return {
          type: 'stock_query',
          stockId: entry.stockId,
          rawText,
        };
      }
    }

    return {
      type: 'unknown',
      rawText,
      message: 'Samajh nahi aaya. Aise bolen: "Table 3 pe 2 Biryani, 1 Chai" ya "Cheeni kitni bachi hai?"',
    };
  }

  return {
    type: 'order',
    tableLabel,
    items: parsedItems,
    rawText,
  };
}
