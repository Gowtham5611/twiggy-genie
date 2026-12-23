import { describe, expect, it } from 'vitest';
import { shouldAutoApproveText } from '@/agent/approval-parser';

describe('Bonus 3: Voice approval guard', () => {
  it('never allows voice transcripts to auto-approve an order even on "yes" or "haan"', () => {
    expect(shouldAutoApproveText('yes', 'voice')).toBe(false);
    expect(shouldAutoApproveText('haan', 'voice')).toBe(false);
    expect(shouldAutoApproveText('confirm order', 'voice')).toBe(false);
    expect(shouldAutoApproveText('place it', 'voice')).toBe(false);
  });

  it('still allows clear standalone text approvals', () => {
    expect(shouldAutoApproveText('yes', 'text')).toBe(true);
    expect(shouldAutoApproveText('haan order karo', 'text')).toBe(true);
    expect(shouldAutoApproveText('Haan par do kar do', 'text')).toBe(false);
  });
});
