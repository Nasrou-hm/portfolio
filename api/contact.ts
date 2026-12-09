import type { IncomingMessage, ServerResponse } from 'node:http';
import { PERSONAL_INFO } from '../src/data/portfolioData';

type ContactRequest = IncomingMessage & { body?: unknown };

function respond(
  response: ServerResponse,
  statusCode: number,
  body: { success: boolean; message?: string }
) {
  response.statusCode = statusCode;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify(body));
}

export default async function handler(
  request: ContactRequest,
  response: ServerResponse
) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    respond(response, 405, { success: false, message: 'Method not allowed.' });
    return;
  }

  const { email, subject, message } =
    typeof request.body === 'object' && request.body !== null
      ? request.body as Record<string, unknown>
      : {};

  if (
    typeof email !== 'string' ||
    typeof subject !== 'string' ||
    typeof message !== 'string' ||
    !email.trim() ||
    !message.trim() ||
    email.length > 254 ||
    subject.length > 200 ||
    message.length > 10000
  ) {
    respond(response, 400, { success: false, message: 'Please check the form fields.' });
    return;
  }

  try {
    const upstream = await fetch(
      `https://formsubmit.co/ajax/${encodeURIComponent(PERSONAL_INFO.email)}`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim(),
          _replyto: email.trim(),
          _subject: subject.trim() || 'New portfolio contact message',
          subject: subject.trim(),
          message: message.trim()
        })
      }
    );

    const result: unknown = await upstream.json();
    const providerSuccess =
      typeof result === 'object' && result !== null && 'success' in result
        ? result.success
        : undefined;
    const succeeded = providerSuccess === true || providerSuccess === 'true';

    if (!upstream.ok || !succeeded) {
      console.error('Form submission provider returned an unsuccessful response:', upstream.status);
      respond(response, 502, {
        success: false,
        message: 'The email service could not accept your message.'
      });
      return;
    }

    respond(response, 200, { success: true });
  } catch (error) {
    console.error('Contact form provider request failed:', error);
    respond(response, 502, {
      success: false,
      message: 'The email service is temporarily unavailable.'
    });
  }
}
