-- WhatsApp messages can also go to a staff member (smart meter message to Satyam), not only to the customer / surveyor.
ALTER TABLE "whatsapp_messages" DROP CONSTRAINT "whatsapp_messages_recipient_chk";
ALTER TABLE "whatsapp_messages" ADD CONSTRAINT "whatsapp_messages_recipient_chk" CHECK ("recipient_type" IN ('customer','surveyor','staff'));
