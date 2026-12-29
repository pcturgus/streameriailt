-- VIP tipas: mokamas arba dovanota vieta
ALTER TABLE "VipSponsor" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'PAID';
