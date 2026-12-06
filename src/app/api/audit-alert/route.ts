import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, branch, cashier, description } = body || {};

    const botToken = process.env.TELEGRAM_BOT_TOKEN || process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN || '';
    const chatId =
      process.env.TELEGRAM_OWNER_CHAT_ID ||
      process.env.DEVOPS_ALERT_CHAT_ID ||
      process.env.TELEGRAM_CHAT_ID ||
      '';

    if (!botToken || !chatId) {
      return NextResponse.json({ ok: true, telegramSent: false, reason: 'Telegram env not configured' });
    }

    const timeStr = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta'
    });

    const text =
      `🚨 <b>AUDIT ALERT: ${title || 'Anomali Operasional'}</b>\n` +
      `🏢 <b>Cabang:</b> ${branch || '-'}\n` +
      `👤 <b>Operator:</b> ${cashier || '-'}\n` +
      `⏰ <b>Waktu:</b> ${timeStr} WIB\n` +
      `📝 <b>Detail:</b> ${description || '-'}\n\n` +
      `<i>Cek feed CCTV & Log Audit di Dashboard Owner.</i>`;

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML'
      })
    });

    return NextResponse.json({ ok: true, telegramSent: res.ok });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Error' }, { status: 500 });
  }
}
