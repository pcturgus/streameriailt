-- YouTube gyvos transliacijos vaizdo ID, kad svetainės lange veiktų grotuvas ir chatas
ALTER TABLE "LiveStream" ADD COLUMN "videoId" TEXT;
