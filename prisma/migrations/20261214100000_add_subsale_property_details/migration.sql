-- Add optional details for subsale property listings.
ALTER TABLE "Land"
ADD COLUMN "builtUpSize" DOUBLE PRECISION,
ADD COLUMN "lotType" TEXT,
ADD COLUMN "marketValue" TEXT,
ADD COLUMN "tenure" TEXT;
