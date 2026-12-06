import { describe, expect, it } from 'vitest';
import { HelpAssistantService } from './help-assistant.service';

describe('HelpAssistantService', () => {
  const service = new HelpAssistantService();

  it('suggests the right contact for account and support questions', () => {
    const answer = service.answer('Who should I contact about account access?');

    expect(answer.answer).toContain('workspace administrator');
    expect(answer.route).toBeUndefined();
  });

  it('returns workflow guidance and a relevant page link', () => {
    const answer = service.answer('My CAR is stuck in containment');

    expect(answer.answer).toContain('Containment');
    expect(answer.route).toBe('/workflow');
  });

  it('asks users to contact an administrator when no local answer matches', () => {
    const answer = service.answer('How can I change the application source code?');

    expect(answer.answer).toContain('could not find a matching answer');
    expect(answer.answer).toContain('workspace administrator');
  });
});
