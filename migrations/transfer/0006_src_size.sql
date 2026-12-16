-- Automatic compression in the admin upload (16/12/2026).
-- photos:
--   size      bytes stored (the compressed file, or the original when kept)
--   src_size  bytes of the file Yassir chose, so dropping the folder again
--             still recognises the photos already sent. NULL for photos sent
--             before compression (their size is the original size).
ALTER TABLE photos ADD COLUMN src_size INTEGER;
