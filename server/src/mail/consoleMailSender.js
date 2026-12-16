import { randomUUID } from 'node:crypto';
import { logger } from '../common/logger.js';

export const consoleMailSender = {
  async send(message) {
    const messageId = randomUUID();
    logger.info(
      {
        event: 'mail.console',
        messageId,
        to: message.to,
        subject: message.subject,
      },
      `Письмо не отправлено (MAIL_DRIVER=console). Текст:\n${message.text}`,
    );
    return { messageId };
  },
};
