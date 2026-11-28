-- Store the tsvector so ranking reads it instead of re-parsing every matching chunk.
ALTER TABLE "knowledge_chunks" ADD COLUMN "tsv" tsvector;
UPDATE "knowledge_chunks" SET "tsv" = to_tsvector('simple', "searchText");
DROP INDEX IF EXISTS "knowledge_chunks_fts_idx";
-- An expression index on purpose: Prisma does not diff expression indexes, while a plain index on this
-- Unsupported column would be dropped by the next "migrate dev". Queries filter on the same expression.
CREATE INDEX "knowledge_chunks_tsv_idx" ON "knowledge_chunks" USING GIN (coalesce("tsv", ''::tsvector));
