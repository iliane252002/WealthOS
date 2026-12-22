-- La page /objectifs est retirée. La table n'est supprimée que si elle est vide.
DO $$
DECLARE has_rows BOOLEAN;
BEGIN
  LOCK TABLE "Goal" IN ACCESS EXCLUSIVE MODE;
  SELECT EXISTS (SELECT 1 FROM "Goal") INTO has_rows;
  IF NOT has_rows THEN
    DROP TABLE "Goal";
  END IF;
END $$;
