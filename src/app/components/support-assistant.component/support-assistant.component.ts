import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HelpAnswer, HelpAssistantService } from '../../services/help-assistant.service';

interface ChatMessage extends HelpAnswer {
  role: 'assistant' | 'user';
}

@Component({
  selector: 'app-support-assistant',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './support-assistant.component.html',
  styleUrl: './support-assistant.component.css'
})
export class SupportAssistantComponent {
  readonly assistant = inject(HelpAssistantService);
  readonly messages = signal<ChatMessage[]>([{
    role: 'assistant',
    answer: 'Hi! Ask me about CAR creation, workflow stages, attachments, or who to contact. This guide uses local JSON data; a live AI service is not connected.'
  }]);
  question = '';

  submit() {
    const question = this.question.trim();
    if (!question) return;

    const answer = this.assistant.answer(question);
    this.messages.update(messages => [
      ...messages,
      { role: 'user', answer: question },
      { role: 'assistant', ...answer }
    ]);
    this.question = '';
  }
}
