-- AlterTable
ALTER TABLE "EntrepreneurProfile" ADD COLUMN     "marketplaces" "Marketplace"[] DEFAULT ARRAY[]::"Marketplace"[],
ALTER COLUMN "salesExperience" DROP NOT NULL,
ALTER COLUMN "capitalAvailableCents" DROP NOT NULL,
ALTER COLUMN "hoursPerWeek" DROP NOT NULL,
ALTER COLUMN "revenueGoalCents" DROP NOT NULL,
ALTER COLUMN "nichesOfInterest" SET DEFAULT ARRAY[]::TEXT[],
ALTER COLUMN "hasProducts" DROP NOT NULL,
ALTER COLUMN "hasSuppliers" DROP NOT NULL,
ALTER COLUMN "mainDifficulties" SET DEFAULT ARRAY[]::TEXT[];
