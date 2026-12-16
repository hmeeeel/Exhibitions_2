import { config } from '../config.js';
import { consoleMailSender } from './consoleMailSender.js';
import { createSmtpMailSender } from './smtpMailSender.js';

export const mailer = config.MAIL_DRIVER === 'smtp' ? createSmtpMailSender() : consoleMailSender;
