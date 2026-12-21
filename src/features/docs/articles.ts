import overviewMd from './content/overview.md';
import authMd from './content/auth.md';
import epDetailsMd from './content/ep-details.md';
import epCreateMd from './content/ep-create.md';
import epStatusMd from './content/ep-status.md';
import epCancelMd from './content/ep-cancel.md';
import epRemoveMd from './content/ep-remove.md';
import webhooksMd from './content/webhooks.md';
import errorsMd from './content/errors.md';
import mcpMd from './content/mcp.md';

export interface DocArticle {
  slug: string;
  title: string;
  category: string;
  badge?: string;
  badgeColor?: string;
  content: string;
}

export const DOCS_ARTICLES: Record<string, DocArticle> = {
  "overview": { ...({"slug":"overview","title":"Швидкий старт та Base URL","category":"Швидкий старт"}), content: overviewMd },
  "auth": { ...({"slug":"auth","title":"Авторизація X-Token","category":"Швидкий старт"}), content: authMd },
  "ep-details": { ...({"slug":"ep-details","title":"Дані мерчанта","category":"Ендпоінти API","badge":"GET","badgeColor":"emerald"}), content: epDetailsMd },
  "ep-create": { ...({"slug":"ep-create","title":"Створення рахунку (Invoice)","category":"Ендпоінти API","badge":"POST","badgeColor":"blue"}), content: epCreateMd },
  "ep-status": { ...({"slug":"ep-status","title":"Статус рахунку","category":"Ендпоінти API","badge":"GET","badgeColor":"emerald"}), content: epStatusMd },
  "ep-cancel": { ...({"slug":"ep-cancel","title":"Скасування та повернення","category":"Ендпоінти API","badge":"POST","badgeColor":"amber"}), content: epCancelMd },
  "ep-remove": { ...({"slug":"ep-remove","title":"Деактивація рахунку","category":"Ендпоінти API","badge":"POST","badgeColor":"rose"}), content: epRemoveMd },
  "webhooks": { ...({"slug":"webhooks","title":"Webhooks та Callbacks","category":"Зворотні виклики"}), content: webhooksMd },
  "errors": { ...({"slug":"errors","title":"Формати помилок API","category":"Довідка"}), content: errorsMd },
  "mcp": { ...({"slug":"mcp","title":"Paymock MCP Server (AI Асистент)","category":"Швидкий старт","badge":"AI / MCP","badgeColor":"blue"}), content: mcpMd },
};
