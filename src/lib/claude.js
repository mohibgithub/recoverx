const CLAUDE_API_KEY = import.meta.env.VITE_CLAUDE_API_KEY

// ─── Fallback templates (used when AI key missing or API fails) ────────────────
function getFallbackMessage({ memberName, amount, daysOverdue, tone, language }) {
  const amt = `₹${Number(amount || 0).toLocaleString('en-IN')}`

  const templates = {
    hinglish: {
      friendly: `Namaste ${memberName} ji! 🙏\n\nAapki FitZone membership ki ${amt} payment ${daysOverdue} din se pending hai.\n\nKripya jaldi se payment karein aur apni membership active rakhein! 💪\n\nKoi bhi problem ho toh batayein — hum help karenge. 😊`,
      firm: `Hi ${memberName},\n\n⚠️ Aapki ${amt} membership payment ${daysOverdue} din se overdue hai.\n\nPlease aaj payment karein — warna membership suspend ho sakti hai.\n\nContact karein: [Gym Number]`,
      final: `${memberName} ji,\n\n🚨 FINAL NOTICE: Aapki ${amt} payment ${daysOverdue} din se due hai.\n\nAaj payment nahi hui toh membership cancel ho jayegi.\n\nAbhi contact karein: [Gym Number]`,
    },
    hindi: {
      friendly: `नमस्ते ${memberName} जी! 🙏\n\nआपकी ${amt} की membership payment ${daysOverdue} दिन से pending है।\n\nकृपया जल्दी payment करें और membership active रखें! 💪`,
      firm: `${memberName} जी,\n\n⚠️ आपकी ${amt} payment ${daysOverdue} दिन से overdue है।\n\nकृपया आज ही payment करें।`,
      final: `${memberName} जी,\n\n🚨 अंतिम सूचना: ${amt} payment ${daysOverdue} दिन से बकाया है। आज payment न होने पर membership रद्द होगी।`,
    },
    english: {
      friendly: `Hi ${memberName}! 👋\n\nJust a friendly reminder that your gym membership payment of ${amt} has been pending for ${daysOverdue} days.\n\nPlease renew to keep enjoying your workouts! 💪`,
      firm: `Dear ${memberName},\n\n⚠️ Your membership payment of ${amt} is ${daysOverdue} days overdue.\n\nPlease make the payment today to avoid suspension.`,
      final: `Dear ${memberName},\n\n🚨 FINAL NOTICE: Your ${amt} payment is ${daysOverdue} days overdue. Your membership will be cancelled if payment is not received today.\n\nContact us immediately: [Gym Number]`,
    },
  }

  const langTemplates = templates[language] || templates.hinglish
  return langTemplates[tone] || langTemplates.friendly
}

// ─── Main export ───────────────────────────────────────────────────────────────
export async function generateRecoveryMessage({ memberName, amount, daysOverdue, tone, language }) {
  // If no API key configured — use fallback immediately, no error shown
  if (!CLAUDE_API_KEY || CLAUDE_API_KEY === 'sk-ant-your-key-here') {
    return {
      message: getFallbackMessage({ memberName, amount, daysOverdue, tone, language }),
      error: null,
      source: 'template',
    }
  }

  const toneMap = {
    friendly: 'warm, friendly, and encouraging',
    firm: 'polite but firm and professional',
    final: 'serious, urgent, and final warning',
  }
  const langMap = {
    hindi: 'Hindi only (Devanagari script)',
    english: 'English only',
    hinglish: 'Hinglish — casual mix of Hindi and English, Indian style',
  }

  const prompt = `You are a gym membership recovery specialist. Generate a WhatsApp message to recover an overdue payment.

Member Details:
- Name: ${memberName}
- Amount Due: ₹${amount}
- Days Overdue: ${daysOverdue} days
- Tone: ${toneMap[tone] || toneMap.friendly}
- Language: ${langMap[language] || langMap.hinglish}

Rules:
- Keep it under 150 words
- Address member by name
- Include the exact amount and days overdue
- End with a clear call to action
- Use relevant WhatsApp emojis
- Do NOT include payment links (owner adds manually)
- Sound human, not automated

Return ONLY the message text — no preamble, no quotes, no explanation.`

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!response.ok) {
      // API failed — fall back to template silently
      const fallback = getFallbackMessage({ memberName, amount, daysOverdue, tone, language })
      return { message: fallback, error: null, source: 'template' }
    }

    const data = await response.json()
    const text = data?.content?.[0]?.text?.trim()
    if (!text) {
      return {
        message: getFallbackMessage({ memberName, amount, daysOverdue, tone, language }),
        error: null,
        source: 'template',
      }
    }

    return { message: text, error: null, source: 'ai' }
  } catch {
    // Network error — fall back to template, don't break UI
    return {
      message: getFallbackMessage({ memberName, amount, daysOverdue, tone, language }),
      error: null,
      source: 'template',
    }
  }
}
