-- CreateEnum
CREATE TYPE "ImageStatus" AS ENUM ('PENDING', 'PROCESSING', 'ACCEPTED', 'REJECTED');

-- CreateTable
CREATE TABLE "images" (
    "id" UUID NOT NULL,
    "session_id" VARCHAR(64) NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(64) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "storage_key" VARCHAR(255) NOT NULL,
    "preview_key" VARCHAR(255),
    "status" "ImageStatus" NOT NULL DEFAULT 'PENDING',
    "rejection_reasons" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "phash" CHAR(16),
    "blur_score" DOUBLE PRECISION,
    "face_count" INTEGER,
    "face_ratio" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "images_session_id_created_at_idx" ON "images"("session_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "images_session_id_status_idx" ON "images"("session_id", "status");

-- CreateIndex
CREATE INDEX "images_status_idx" ON "images"("status");
