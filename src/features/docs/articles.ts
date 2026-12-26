import overviewMd from './content/overview.md?raw';
import authMd from './content/auth.md?raw';
import epDetailsMd from './content/ep-details.md?raw';
import epCreateMd from './content/ep-create.md?raw';
import epStatusMd from './content/ep-status.md?raw';
import epFinalizeMd from './content/ep-finalize.md?raw';
import epCancelMd from './content/ep-cancel.md?raw';
import epRemoveMd from './content/ep-remove.md?raw';
import webhooksMd from './content/webhooks.md?raw';
import errorsMd from './content/errors.md?raw';
import mcpMd from './content/mcp.md?raw';

export interface DocArticle {
  slug: string;
  title: string;
  category: string;
  badge?: string;
  content: string;
}

export const DOCS_ARTICLES: DocArticle[] = [
  { slug: 'overview', title: 'Швидкий старт та Base URL', category: 'Швидкий старт', content: overviewMd },
  { slug: 'auth', title: 'Авторизація X-Token', category: 'Швидкий старт', content: authMd },
  { slug: 'mcp', title: 'PayMock MCP Server (AI)', category: 'Швидкий старт', badge: 'AI / MCP', content: mcpMd },
  { slug: 'ep-details', title: 'Дані мерчанта', category: 'Ендпоінти API', badge: 'GET', content: epDetailsMd },
  { slug: 'ep-create', title: 'Створення рахунку', category: 'Ендпоінти API', badge: 'POST', content: epCreateMd },
  { slug: 'ep-status', title: 'Статус рахунку', category: 'Ендпоінти API', badge: 'GET', content: epStatusMd },
  { slug: 'ep-finalize', title: 'Списання Hold (Capture)', category: 'Ендпоінти API', badge: 'POST', content: epFinalizeMd },
  { slug: 'ep-cancel', title: 'Скасування та повернення', category: 'Ендпоінти API', badge: 'POST', content: epCancelMd },
  { slug: 'ep-remove', title: 'Деактивація рахунку', category: 'Ендпоінти API', badge: 'POST', content: epRemoveMd },
  { slug: 'webhooks', title: 'Webhooks та HMAC-SHA256', category: 'Зворотні виклики', content: webhooksMd },
  { slug: 'errors', title: 'Формати помилок API', category: 'Довідка', content: errorsMd },
];
