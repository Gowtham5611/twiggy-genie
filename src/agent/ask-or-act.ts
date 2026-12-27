import { parseChatRestrictions } from '@/agent/restrictions-parser';

export interface AskOrActInput {
  message: string;
  hasCartItems: boolean;
  hasPriorDishReference: boolean;
  lastAssistantAskedQuestion: boolean;
  hasPendingPreview: boolean;
  selectedDishId: boolean;
}

export type AskOrActDecision =
  | { action: 'GREET'; reason: string; reply: string; clues: string[] }
  | { action: 'DECLINE'; reason: string; reply: string; clues: string[] }
  | { action: 'ASK'; reason: string; question: string; clues: string[] }
  | { action: 'ACT'; reason: string; forceSearch: boolean; clues: string[] };

const GREETING_ONLY_RE =
  /^\s*(?:hi+|hello+|hey+|hlo|hola|yo|sup|namaste|namaskar|salaam|salam|good\s+(?:morning|afternoon|evening)|kaise\s+ho|kya\s+haal(?:\s+hai)?|how\s+are\s+you|help)(?:[\s,!.]*(?:hi+|hello+|hey+|namaste|namaskar|kaise\s+ho|kya\s+haal(?:\s+hai)?|how\s+are\s+you|genie|bro|buddy|friend|ji))*[\s!.,?]*$/i;

const HINGLISH_CUE_RE =
  /\b(kuch|khana|khila|mangwa|mangwao|chahiye|bhook|bhookh|dikhao|batao|karo|kar\s+do|nahi|nhi|mera|meri|mujhe|aap|tum|kaise|haal|teekha|tikha|masaledar|bina|haan|ha|kuch\s+bhi|jo\s+bhi|koi\s+bhi|badal|dusra|doosra|ye|wo)\b/i;

const ACCEPT_AFTER_QUESTION_RE =
  /^\s*(?:yes|yeah|yep|yup|sure|ok|okay|alright|fine|haan|ha|han|theek\s+hai|thik\s+hai|chale|chalega|anything|anything\s+(?:works|is\s+fine)|whatever|you\s+pick|pick\s+(?:one|for\s+me)|choose\s+for\s+me|surprise\s+me|kuch\s+bhi|jo\s+bhi(?:\s+acha\s+ho|\s+accha\s+ho)?|koi\s+bhi|tum\s+(?:batao|choose\s+karo|pick\s+karo)|aap\s+(?:batao|choose\s+karo|pick\s+karo))\s*[!.,]*$/i;

const QUANTITY_REF_RE =
  /\b(?:make\s+it\s+(?:two|2|three|3|double)|double\s+it|add\s+one\s+more|one\s+more|do\s+kar\s+do|ek\s+aur|usko\s+do\s+kar\s+do)\b/i;

const SWAP_REF_RE =
  /\b(?:swap\s+(?:it|that|this)|replace\s+(?:it|that|this)|change\s+(?:it|that|this)|badal\s+do|isko\s+badal\s+do|usko\s+badal\s+do|substitute\s+(?:it|that))\b/i;

const ORDER_REF_RE =
  /^\s*(?:ok|okay|alright|haan|ha)?\s*(?:order|add|get)\s+(?:it|that|this|ye|wo)\s*[!.,]*$/i;

const OPERATIONAL_RE =
  /\b(?:view\s+(?:my\s+)?cart|show\s+(?:my\s+)?cart|what(?:'s|\s+is)\s+in\s+(?:my\s+)?cart|preview(?:\s+my\s+order)?|place\s+(?:my\s+)?order|track(?:\s+my\s+order)?|order\s+status|where\s+is\s+my\s+order|cancel(?:\s+my\s+order)?|my\s+usual|usual\s+order|clear\s+cart|empty\s+cart)\b/i;

const REFUSAL_RE =
  /^\s*(?:(?:no|nope|nah|nahi|nhi|na)(?:[\s,!.]*(?:thanks?|thank\s+you|bhai|yaar|ji|boss|bro|please|pls|plz))?|never\s*mind|not\s+now|no\s+need|skip\s+it|leave\s+it|forget\s+it|nothing(?:\s+(?:right\s+now|now|today|thanks?|thank\s+you))?|(?:(?:no|nope|nah|nahi|nhi)[\s,]+)?(?:do\s+not|don'?t)\s+(?:add|order|search|find|get)\s+(?:anything|nothing|it)|(?:kuch\s+)?(?:nahi|nhi)\s+chahiye|abhi\s+(?:nahi|nhi)|rehne\s+do|rahne\s+do|chhod\s+do|mat\s+karo|kuch\s+mat\s+(?:add\s+)?karo|add\s+mat\s+karo|band\s+karo)(?:[\s,!.]*(?:thanks?|thank\s+you|bhai|yaar|ji|boss|bro|please|pls|plz|right\s+now|now|today|abhi|rehne\s+do))*\s*[!.,]*$/i;

const CUISINE_RE =
  /\b(?:south\s+indian|north\s+indian|chinese|indo[\s-]?chinese|biryani|street\s+food|chaat|desserts?|sweets?|healthy|seafood|italian|continental|mughlai|punjabi|gujarati|bengali|thai|mexican)\b/i;

const MILD_SPICE_RE =
  /\b(?:less\s+spicy|mild|milder|not\s+spicy|non[\s-]?spicy|no\s+spice|light\s+spice|kam\s+teekha|kam\s+tikha)\b|कम\s*तीखा/i;

// Common filler/vague words stripped to detect whether any real dish word remains.
const NON_CLUE_WORDS_RE =
  /\b(?:i|i'm|im|am|me|my|we|us|you|your|it|that|this|something|anything|nothing|nice|good|tasty|yummy|delicious|best|great|hot|fresh|light|heavy|quick|fast|simple|normal|regular|special|order|get|give|find|show|suggest|recommend|want|need|craving|feeling|hungry|eat|have|for|dinner|lunch|breakfast|snack|snacks|meal|food|dish|dishes|item|items|please|pls|plz|can|could|would|should|just|some|any|a|an|the|to|of|in|on|at|with|from|and|or|is|are|be|now|today|tonight|right|also|very|really|too|more|less|hi|hello|hey|ok|okay|yes|yeah|yep|haan|ha|kuch|acha|accha|badiya|badhiya|khana|khila|do|kar|karo|mangwa|mangwao|chahiye|bhook|bhookh|lagi|hai|hain|dikhao|batao|bhi|jo|koi|mein|me|se|ko|ke|ka|ki|mera|meri|mujhe|aap|tum|ye|wo|raat|subah|dopahar)\b/gi;

function isHinglish(text: string): boolean {
  return HINGLISH_CUE_RE.test(text);
}

function hasConcreteDishWord(text: string): boolean {
  const cleaned = text
    .replace(/\b(?:under|below|less\s+than|within|max|maximum|budget|upto|up\s+to|in)\s*(?:₹|rs\.?|inr)?\s*\d{1,5}\s*(?:min|mins|minute|minutes|hr|hrs|hour|hours|rs|inr)?\b/gi, ' ')
    .replace(NON_CLUE_WORDS_RE, ' ')
    .replace(/[^a-zA-Z\u0900-\u097F\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return false;
  return cleaned.split(' ').some((w) => w.length >= 3);
}

function extractFoodClues(text: string): string[] {
  const r = parseChatRestrictions(text);
  const clues: string[] = [];
  if (CUISINE_RE.test(text)) clues.push('cuisine');
  if (r.minSpice !== null || MILD_SPICE_RE.test(text)) clues.push('spice');
  if (r.maxBudget !== null || r.clearBudget) clues.push('budget');
  if (r.maxEtaMinutes !== null || r.clearEta) clues.push('time');
  if (r.overrideDiet !== null) clues.push('diet');
  if (r.extraAllergens.length > 0) clues.push('allergy');
  if (!clues.includes('cuisine') && hasConcreteDishWord(text)) clues.push('dish');
  return clues;
}

/**
 * Deterministic pre-LLM router: decides GREET, DECLINE, ASK (exactly one question), or ACT
 * strictly from code BEFORE calling any LLM provider or Quick Mode.
 */
export function decideAskOrAct(input: AskOrActInput): AskOrActDecision {
  const text = input.message.trim();
  const hinglish = isHinglish(text);

  // 1. Structured dish card tap always acts immediately.
  if (input.selectedDishId) {
    return { action: 'ACT', reason: 'structured_dish_tap', forceSearch: false, clues: ['dish_id'] };
  }

  // 2. Pure greeting gets a warm greeting, never a question loop.
  if (GREETING_ONLY_RE.test(text)) {
    return {
      action: 'GREET',
      reason: 'greeting',
      reply: hinglish
        ? 'Namaste! Batayein kya khane ka mann hai — dish, cuisine, spice level ya budget — main safe options dhoondh dunga.'
        : "Hello! Tell me what you're craving — a dish, cuisine, spice level, or budget — and I'll find safe options.",
      clues: [],
    };
  }

  // 3. Operational cart/order commands always act cleanly (never forced into a search).
  if (OPERATIONAL_RE.test(text)) {
    return { action: 'ACT', reason: 'operational_command', forceSearch: false, clues: ['order_or_cart'] };
  }

  // 4. Explicit refusals (English & Hinglish) get a short polite reply with no search and no question.
  if (REFUSAL_RE.test(text)) {
    const r = parseChatRestrictions(text);
    const hasRestriction =
      r.extraAllergens.length > 0 ||
      r.overrideDiet !== null ||
      r.maxBudget !== null ||
      r.maxEtaMinutes !== null ||
      r.minSpice !== null;
    if (!hasRestriction) {
      return {
        action: 'DECLINE',
        reason: 'user_refusal',
        reply: hinglish
          ? 'Theek hai, kuch add nahi kiya. Jab mann kare bata dena.'
          : "No problem — I didn't add or search for anything. Just let me know whenever you're ready.",
        clues: [],
      };
    }
  }

  // 5. After one clarifying question, NEVER ask twice in a row.
  //    Force a search only when the user accepts or gives no real food clue.
  if (input.lastAssistantAskedQuestion) {
    if (ACCEPT_AFTER_QUESTION_RE.test(text)) {
      return {
        action: 'ACT',
        reason: 'accepted_after_question',
        forceSearch: true,
        clues: ['user_deferred_choice'],
      };
    }
    const postClues = extractFoodClues(text);
    if (postClues.length > 0) {
      return {
        action: 'ACT',
        reason: `clue_present:${postClues.join(',')}`,
        forceSearch: false,
        clues: postClues,
      };
    }
    return {
      action: 'ACT',
      reason: 'never_ask_twice',
      forceSearch: true,
      clues: ['post_question_turn'],
    };
  }

  // 6. Reference-dependent edits with nothing in cart or prior chat ask ONE question.
  const hasRef = input.hasCartItems || input.hasPriorDishReference || input.hasPendingPreview;
  if (!hasRef) {
    if (QUANTITY_REF_RE.test(text)) {
      return {
        action: 'ASK',
        reason: 'quantity_without_reference',
        question: hinglish
          ? 'Kaunsi dish ki do quantity chahiye? Dish ya cuisine bata dein, main safe options dhoondh dunga.'
          : "Which dish would you like two of? Tell me a dish or cuisine and I'll find safe options.",
        clues: [],
      };
    }
    if (SWAP_REF_RE.test(text)) {
      return {
        action: 'ASK',
        reason: 'swap_without_reference',
        question: hinglish
          ? 'Kaunsi dish badalni hai? Jo khane ka mann ho bata dein, main safe alternatives dhoondh dunga.'
          : "Which dish would you like to swap? Tell me what you're craving and I'll suggest safe alternatives.",
        clues: [],
      };
    }
    if (ORDER_REF_RE.test(text)) {
      return {
        action: 'ASK',
        reason: 'order_without_reference',
        question: hinglish
          ? 'Kaunsi dish add karni hai? Dish ya cuisine bata dein, main safe matches dikhata hoon.'
          : "Which dish should I add? Tell me a dish or cuisine and I'll find safe matches.",
        clues: [],
      };
    }
  } else if (QUANTITY_REF_RE.test(text) || SWAP_REF_RE.test(text) || ORDER_REF_RE.test(text)) {
    return {
      action: 'ACT',
      reason: 'reference_available_in_cart_or_chat',
      forceSearch: false,
      clues: [input.hasCartItems ? 'cart_item' : 'prior_dish'],
    };
  }

  // 7. Check concrete clues via existing deterministic parser + cuisine/dish check.
  const clues = extractFoodClues(text);

  if (clues.length > 0) {
    return {
      action: 'ACT',
      reason: `clue_present:${clues.join(',')}`,
      forceSearch: false,
      clues,
    };
  }

  // 8. No clues at all: ask exactly ONE concise clarifying question (English or Hinglish).
  return {
    action: 'ASK',
    reason: 'no_clues_ambiguous',
    question: hinglish
      ? 'Kaunsi cuisine, kitna teekha, ya kitne budget mein mangwana hai?'
      : 'What cuisine, spice level, or budget are you in the mood for?',
    clues: [],
  };
}
