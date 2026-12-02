-- CreateTable
CREATE TABLE "ClubCreatorAccess" (
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClubCreatorAccess_pkey" PRIMARY KEY ("email")
);
