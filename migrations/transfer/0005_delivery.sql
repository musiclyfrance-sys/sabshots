-- Delivery of retouched photos and e-mails sent after a payment.
-- payments:
--   email            client's e-mail, given on the Stripe page (erased with the gallery)
--   lang             language of the client page when paying (language of the e-mails)
--   delivered_at     retouch: when Yassir delivered the retouched photos
--   notified_at      when Yassir received the e-mail about this order
--   confirmed_at     when the client received the confirmation e-mail
--   ready_mailed_at  retouch: when the client received "your photos are ready"
--   reminded_at      retouch: when Yassir received the reminder the day before the due date
-- photos:
--   order_id         retouched photo: the order (payments.id) it belongs to.
--                    The client only sees it once the order is delivered.
ALTER TABLE payments ADD COLUMN email TEXT;
ALTER TABLE payments ADD COLUMN lang TEXT;
ALTER TABLE payments ADD COLUMN delivered_at INTEGER;
ALTER TABLE payments ADD COLUMN notified_at INTEGER;
ALTER TABLE payments ADD COLUMN confirmed_at INTEGER;
ALTER TABLE payments ADD COLUMN ready_mailed_at INTEGER;
ALTER TABLE payments ADD COLUMN reminded_at INTEGER;
ALTER TABLE photos ADD COLUMN order_id TEXT;
