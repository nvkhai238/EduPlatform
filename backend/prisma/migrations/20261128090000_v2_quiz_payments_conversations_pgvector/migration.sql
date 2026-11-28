-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "vector";

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'CANCELLED');

-- AlterTable
ALTER TABLE "chat_messages" ADD COLUMN     "conversationId" TEXT;

-- AlterTable
-- Keep existing 1536-d vectors: convert double precision[] to vector instead of dropping the column.
ALTER TABLE "knowledge_chunks" ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "searchText" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "embedding_v2" vector(1536);
UPDATE "knowledge_chunks" SET "embedding_v2" = "embedding"::vector(1536) WHERE cardinality("embedding") = 1536;
ALTER TABLE "knowledge_chunks" DROP COLUMN "embedding";
ALTER TABLE "knowledge_chunks" RENAME COLUMN "embedding_v2" TO "embedding";

-- Paid lesson chunks become private. searchText is lowercased here; a reindex also folds diacritics.
UPDATE "knowledge_chunks" k SET "isPublic" = l."isFree"
FROM "lessons" l WHERE k."sourceType" = 'LESSON' AND k."sourceId" = l."id";
UPDATE "knowledge_chunks" SET "searchText" = lower("title" || ' ' || "content");

-- CreateTable
CREATE TABLE "conversations" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "courseId" TEXT,
    "lessonId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quiz_questions" (
    "id" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" TEXT[],
    "correctIndex" INTEGER NOT NULL,
    "explanation" TEXT,
    "position" INTEGER NOT NULL,

    CONSTRAINT "quiz_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quiz_attempts" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "answers" INTEGER[],
    "score" DOUBLE PRECISION NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quiz_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "provider" TEXT NOT NULL DEFAULT 'vnpay',
    "txnRef" TEXT NOT NULL,
    "providerTxn" TEXT,
    "paidAt" TIMESTAMP(3),
    "raw" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- Move V1 chat history (one thread per user) into one conversation per user.
INSERT INTO "conversations" ("id", "userId", "title", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, "userId", 'Hội thoại trước đây', min("createdAt"), max("createdAt")
FROM "chat_messages" GROUP BY "userId";
UPDATE "chat_messages" m SET "conversationId" = c."id" FROM "conversations" c WHERE c."userId" = m."userId";
ALTER TABLE "chat_messages" ALTER COLUMN "conversationId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "conversations_userId_updatedAt_idx" ON "conversations"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "conversations_userId_lessonId_idx" ON "conversations"("userId", "lessonId");

-- CreateIndex
CREATE INDEX "quiz_questions_lessonId_position_idx" ON "quiz_questions"("lessonId", "position");

-- CreateIndex
CREATE INDEX "quiz_attempts_studentId_lessonId_idx" ON "quiz_attempts"("studentId", "lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "orders_txnRef_key" ON "orders"("txnRef");

-- CreateIndex
CREATE INDEX "orders_studentId_status_idx" ON "orders"("studentId", "status");

-- CreateIndex
CREATE INDEX "orders_courseId_idx" ON "orders"("courseId");

-- CreateIndex
CREATE INDEX "orders_status_createdAt_idx" ON "orders"("status", "createdAt");

-- CreateIndex
CREATE INDEX "chat_messages_conversationId_createdAt_idx" ON "chat_messages"("conversationId", "createdAt");

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_questions" ADD CONSTRAINT "quiz_questions_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Full-text index Prisma cannot express in the schema (expression indexes are not diffed, so no drift).
-- No HNSW index on purpose: exact vector scan is fast enough at ~20k chunks, keeps full recall under the
-- access filter, and Prisma would try to drop an HNSW index on every migrate dev.
CREATE INDEX "knowledge_chunks_fts_idx" ON "knowledge_chunks" USING GIN (to_tsvector('simple', "searchText"));
