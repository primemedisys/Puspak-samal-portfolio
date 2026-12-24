import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const { host, port, user, pass, from } = env.mail;

export const isMailConfigured = () => Boolean(host && from);

let transport;
const getTransport = () => {
  transport ??= nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // other ports upgrade with STARTTLS
    requireTLS: env.isProd && port !== 465,
    auth: user ? { user, pass } : undefined,
  });
  return transport;
};

export const sendMail = ({ to, subject, text }) => getTransport().sendMail({ from, to, subject, text });
