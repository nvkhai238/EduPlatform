const { ArticleStatus, UserRole } = require('@prisma/client');
const { prisma } = require('../lib/prisma');
const { slugify } = require('../lib/text');
const { knowledgeService } = require('./knowledge.service');

const articleCardSelect = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  coverImage: true,
  status: true,
  publishedAt: true,
  updatedAt: true,
  author: { select: { id: true, name: true } },
  category: { select: { id: true, name: true } },
};

async function uniqueSlug(title, excludeId) {
  const base = slugify(title);
  for (let i = 0; ; i += 1) {
    const slug = i ? `${base}-${i + 1}` : base;
    const taken = await prisma.article.findFirst({
      where: { slug, ...(excludeId ? { NOT: { id: excludeId } } : {}) },
      select: { id: true },
    });
    if (!taken) return slug;
  }
}

// publishedAt is stamped the first time an article goes live and cleared when it returns to draft.
function publishFields(status, current) {
  if (!status) return {};
  if (status === ArticleStatus.PUBLISHED) {
    return { status, publishedAt: current?.publishedAt || new Date() };
  }
  return { status, publishedAt: null };
}

function canManage(user, article) {
  return Boolean(user) && (user.role === UserRole.ADMIN || article.authorId === user.userId);
}

function readingMinutes(content) {
  return Math.max(1, Math.ceil(content.trim().split(/\s+/u).length / 200));
}

const articlesService = {
  canManage,

  async listPublished({ q } = {}) {
    const articles = await prisma.article.findMany({
      where: {
        status: ArticleStatus.PUBLISHED,
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { excerpt: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      // shortcut: loads full content to count words; store a word count column if article volume grows.
      select: { ...articleCardSelect, content: true },
      orderBy: { publishedAt: 'desc' },
      take: 100,
    });
    return articles.map(({ content, ...card }) => ({ ...card, readingMinutes: readingMinutes(content) }));
  },

  listForAuthor(user) {
    return prisma.article.findMany({
      where: user.role === UserRole.ADMIN ? {} : { authorId: user.userId },
      select: articleCardSelect,
      orderBy: { updatedAt: 'desc' },
    });
  },

  /** Published articles for everyone; drafts only for their author and admins. */
  async getForViewer(idOrSlug, user) {
    const article = await prisma.article.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: {
        author: { select: { id: true, name: true, bio: true } },
        category: { select: { id: true, name: true } },
      },
    });
    if (!article) return null;
    if (article.status !== ArticleStatus.PUBLISHED && !canManage(user, article)) return null;
    return { ...article, readingMinutes: readingMinutes(article.content), canManage: canManage(user, article) };
  },

  findById(id) {
    return prisma.article.findUnique({ where: { id } });
  },

  async create(authorId, data) {
    const article = await prisma.article.create({
      data: {
        ...data,
        ...publishFields(data.status),
        slug: await uniqueSlug(data.title),
        authorId,
      },
      select: articleCardSelect,
    });
    knowledgeService.queue(`article:${article.id}`, () => knowledgeService.indexArticle(article.id));
    return article;
  },

  async update(current, data) {
    const article = await prisma.article.update({
      where: { id: current.id },
      data: {
        ...data,
        ...publishFields(data.status, current),
        ...(data.title && data.title !== current.title
          ? { slug: await uniqueSlug(data.title, current.id) }
          : {}),
      },
      select: articleCardSelect,
    });
    knowledgeService.queue(`article:${article.id}`, () => knowledgeService.indexArticle(article.id));
    return article;
  },

  async remove(id) {
    await prisma.article.delete({ where: { id } });
    knowledgeService.queue(`article:${id}`, () => knowledgeService.indexArticle(id));
  },
};

module.exports = { articlesService };
