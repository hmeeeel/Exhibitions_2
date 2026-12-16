import { lookup } from 'node:dns/promises';
import { SMTPS_PORT } from '@app/shared';
import nodemailer from 'nodemailer';
import { logger } from '../common/logger.js';
import { config, requireConfigValue } from '../config.js';

const TIMEOUT_MS = 10_000;

export function createSmtpMailSender() {
  const host = requireConfigValue('SMTP_HOST');
  const from = requireConfigValue('SMTP_FROM');

  return {
    async send(message) {
      try {
        const { address } = await lookup(host, { family: 4 });
        const transporter = nodemailer.createTransport({
          host: address,
          port: config.SMTP_PORT,
          // На порту 465 соединение шифруется сразу; на 587 - командой STARTTLS после подключения.
          secure: config.SMTP_PORT === SMTPS_PORT,
          requireTLS: config.SMTP_PORT !== SMTPS_PORT,
          tls: { servername: host },
          auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASS } : undefined,
          connectionTimeout: TIMEOUT_MS,
          greetingTimeout: TIMEOUT_MS,
          socketTimeout: TIMEOUT_MS * 1.5,
        });
        try {
          const info = await transporter.sendMail({ from, ...message });
          logger.info(
            { event: 'mail.sent', messageId: info.messageId, to: message.to },
            'Письмо отправлено',
          );
          return { messageId: info.messageId };
        } finally {
          transporter.close();
        }
      } catch (error) {
        logger.error({ err: error, event: 'mail.failed', to: message.to }, 'SMTP: ошибка отправки');
        throw error;
      }
    },
  };
}
