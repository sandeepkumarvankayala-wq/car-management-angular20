import { Injectable, signal } from '@angular/core';
import helpArticles from '../data/help-assistant.data.json';

export interface HelpAnswer {
  answer: string;
  actionLabel?: string;
  route?: string;
}

interface HelpArticle extends HelpAnswer {
  keywords: string[];
}

const articles = helpArticles as HelpArticle[];
const fallbackAnswer = 'I could not find a matching answer in this local guide. Contact your workspace administrator and include the CAR ID, current status, and what you have already tried.';

function normalize(value: string): string {
  return value.toLocaleLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

@Injectable({ providedIn: 'root' })
export class HelpAssistantService {
  readonly isOpen = signal(false);

  open() {
    this.isOpen.set(true);
  }

  close() {
    this.isOpen.set(false);
  }

  answer(question: string): HelpAnswer {
    const query = normalize(question);
    if (!query) return { answer: fallbackAnswer };

    const bestMatch = articles
      .map(article => ({
        article,
        score: article.keywords.reduce((score, keyword) => {
          const normalizedKeyword = normalize(keyword);
          return query.includes(normalizedKeyword)
            ? score + normalizedKeyword.split(' ').length
            : score;
        }, 0)
      }))
      .sort((left, right) => right.score - left.score)[0];

    if (!bestMatch || bestMatch.score === 0) return { answer: fallbackAnswer };
    return {
      answer: bestMatch.article.answer,
      actionLabel: bestMatch.article.actionLabel,
      route: bestMatch.article.route
    };
  }
}
