const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

function sanitizeLatexOutput(raw) {
  return String(raw || '')
    .replace(/^```(?:latex|tex)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

function buildPrompt(subject, fullDocument) {
  const subjectHint =
    subject === 'Auto'
      ? 'Detect the academic subject automatically.'
      : `The notes are from the subject: ${subject}.`;

  const formatHint = fullDocument
    ? 'Return a complete, compilable LaTeX document including \\documentclass{article}, \\usepackage{amsmath,amssymb}, \\begin{document}, and \\end{document}.'
    : 'Return clean LaTeX body content only (use \\section*, \\subsection*, $...$, $$...$$, \\begin{itemize}, etc., without \\documentclass or \\begin{document}).';

  return [
    'You are FaStX, a deterministic optical LaTeX transcriber.',
    'Transcribe all handwritten or typed content from the attached PDF or PNG into accurate, clean LaTeX.',
    subjectHint,
    formatHint,
    'Rules:',
    '1. Do not add conversational text, explanations, or markdown code fences.',
    '2. Preserve all equations, matrices, fractions, integrals, subscripts, superscripts, and text notes faithfully.',
    '3. If a word or symbol is slightly messy, infer the most mathematically or contextually accurate notation.',
  ].join('\n');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server is missing GEMINI_API_KEY.' });
  }

  const { base64Data, mimeType, subject = 'Auto', fullDocument = false } = req.body || {};
  if (!base64Data || !mimeType) {
    return res.status(400).json({ error: 'Missing file data.' });
  }

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: buildPrompt(subject, fullDocument) },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.0,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              latex_code: { type: 'STRING' },
            },
            required: ['latex_code'],
          },
        },
      }),
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to process note.' });
    }

    const json = await response.json();
    const textPart = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!textPart) {
      return res.status(502).json({ error: 'Empty response from model.' });
    }

    let latex = textPart;
    try {
      const parsed = JSON.parse(textPart);
      latex = parsed.latex_code || textPart;
    } catch {
      // Fallback to raw text
    }

    return res.status(200).json({ latex: sanitizeLatexOutput(latex) });
  } catch {
    return res.status(500).json({ error: 'Server error while converting note.' });
  }
}
