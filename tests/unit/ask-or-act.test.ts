import { describe, expect, it } from 'vitest';
import { decideAskOrAct } from '@/agent/ask-or-act';

const baseCtx = {
  hasCartItems: false,
  hasPriorDishReference: false,
  lastAssistantAskedQuestion: false,
  hasPendingPreview: false,
  selectedDishId: false,
};

describe('ask-or-act deterministic pre-LLM router', () => {
  it('1. GREETs on English greeting without asking a question', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'hi' });
    expect(d.action).toBe('GREET');
    if (d.action === 'GREET') expect(d.reply).not.toContain('?');
  });

  it('2. GREETs on Hinglish greeting (namaste / kaise ho)', () => {
    expect(decideAskOrAct({ ...baseCtx, message: 'namaste' }).action).toBe('GREET');
    expect(decideAskOrAct({ ...baseCtx, message: 'hello, kaise ho' }).action).toBe('GREET');
  });

  it('3. ACTs when a greeting also includes a dish clue ("hi give paneer")', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'hi give paneer' });
    expect(d.action).toBe('ACT');
  });

  it('4. ASKs exactly one question for vague English request ("something nice")', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'something nice' });
    expect(d.action).toBe('ASK');
    if (d.action === 'ASK') expect((d.question.match(/\?/g) ?? []).length).toBe(1);
  });

  it('5. ASKs exactly one question for vague Hinglish request ("kuch acha khila do")', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'kuch acha khila do' });
    expect(d.action).toBe('ASK');
    if (d.action === 'ASK') expect((d.question.match(/\?/g) ?? []).length).toBe(1);
  });

  it('6. ASKs when user says "order dinner for me" with no clues', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'order dinner for me' });
    expect(d.action).toBe('ASK');
    expect(d.reason).toContain('no_clues');
  });

  it('7. ASKs on "make it two" with empty cart and no prior dish reference', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'make it two' });
    expect(d.action).toBe('ASK');
    expect(d.reason).toBe('quantity_without_reference');
  });

  it('8. ASKs on Hinglish "do kar do" with nothing to refer to', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'do kar do' });
    expect(d.action).toBe('ASK');
    expect(d.reason).toBe('quantity_without_reference');
  });

  it('9. ACTs on "make it two" when cart has items', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'make it two', hasCartItems: true });
    expect(d.action).toBe('ACT');
  });

  it('10. ASKs on "swap it" with empty cart and no prior dish reference', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'swap it' });
    expect(d.action).toBe('ASK');
    expect(d.reason).toBe('swap_without_reference');
  });

  it('11. ACTs on "swap it" when prior chat mentioned a dish', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'swap it', hasPriorDishReference: true });
    expect(d.action).toBe('ACT');
  });

  it('12. ACTs immediately on spice + budget + ETA + allergy clues', () => {
    const d = decideAskOrAct({
      ...baseCtx,
      message: 'Something spicy under 300 in 30 minutes, no peanuts',
    });
    expect(d.action).toBe('ACT');
    expect(d.reason).toContain('spice');
    expect(d.reason).toContain('budget');
    expect(d.reason).toContain('time');
    expect(d.reason).toContain('allergy');
  });

  it('13. ACTs immediately on cuisine clue ("South Indian")', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'south indian' });
    expect(d.action).toBe('ACT');
    expect(d.reason).toContain('cuisine');
  });

  it('14. ACTs immediately on diet clue ("make it jain")', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'make it jain' });
    expect(d.action).toBe('ACT');
    expect(d.reason).toContain('diet');
  });

  it('15. ACTs immediately on Hinglish allergy clue ("mujhe moongfali se allergy hai")', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'mujhe moongfali se allergy hai' });
    expect(d.action).toBe('ACT');
    expect(d.reason).toContain('allergy');
  });

  it('16. ACTs with forceSearch on "yes" after one clarifying question', () => {
    const d = decideAskOrAct({
      ...baseCtx,
      message: 'yes',
      lastAssistantAskedQuestion: true,
    });
    expect(d.action).toBe('ACT');
    if (d.action === 'ACT') expect(d.forceSearch).toBe(true);
    expect(d.reason).toBe('accepted_after_question');
  });

  it('17. ACTs with forceSearch on "anything" / "you pick" / "kuch bhi" after one question', () => {
    for (const msg of ['anything', 'you pick', 'kuch bhi', 'jo bhi acha ho']) {
      const d = decideAskOrAct({
        ...baseCtx,
        message: msg,
        lastAssistantAskedQuestion: true,
      });
      expect(d.action).toBe('ACT');
      if (d.action === 'ACT') expect(d.forceSearch).toBe(true);
    }
  });

  it('18. Never asks twice in a row even if the second reply is still vague', () => {
    const d = decideAskOrAct({
      ...baseCtx,
      message: 'something nice',
      lastAssistantAskedQuestion: true,
    });
    expect(d.action).toBe('ACT');
    if (d.action === 'ACT') expect(d.forceSearch).toBe(true);
    expect(d.reason).toBe('never_ask_twice');
  });

  it('19. Always ACTs on structured dish card tap', () => {
    const d = decideAskOrAct({ ...baseCtx, message: 'Add Dosa', selectedDishId: true });
    expect(d.action).toBe('ACT');
    expect(d.reason).toBe('structured_dish_tap');
  });

  it('20. ACTs on "view cart" / "track order" / "cancel order" operational requests', () => {
    expect(decideAskOrAct({ ...baseCtx, message: 'view my cart' }).action).toBe('ACT');
    expect(decideAskOrAct({ ...baseCtx, message: 'track my order' }).action).toBe('ACT');
    expect(decideAskOrAct({ ...baseCtx, message: 'cancel my order' }).action).toBe('ACT');
  });

  it('21. DECLINEs politely (no search, no question) on English refusals after a question', () => {
    for (const msg of ['no thanks', 'no, do not add anything', 'no thank you', 'never mind', "don't add anything"]) {
      const d = decideAskOrAct({ ...baseCtx, message: msg, lastAssistantAskedQuestion: true });
      expect(d.action).toBe('DECLINE');
      if (d.action === 'DECLINE') expect(d.reply).not.toContain('?');
    }
  });

  it('22. DECLINEs politely (no search, no question) on Hinglish refusals after a question', () => {
    for (const msg of ['nahi chahiye', 'rehne do', 'mat karo', 'abhi nahi', 'nahi bhai']) {
      const d = decideAskOrAct({ ...baseCtx, message: msg, lastAssistantAskedQuestion: true });
      expect(d.action).toBe('DECLINE');
      if (d.action === 'DECLINE') expect(d.reply).not.toContain('?');
    }
  });

  it('23. Runs operational commands cleanly (forceSearch=false) even after a question', () => {
    for (const msg of ['cancel my order', 'track my order', 'view my cart']) {
      const d = decideAskOrAct({ ...baseCtx, message: msg, lastAssistantAskedQuestion: true });
      expect(d.action).toBe('ACT');
      expect(d.reason).toBe('operational_command');
      if (d.action === 'ACT') expect(d.forceSearch).toBe(false);
    }
  });
});
