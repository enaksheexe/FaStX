const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

function sanitizeLatexOutput(raw) {
  return String(raw || '')
    .replace(/^```(?:latex|tex)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(file);
  });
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

async function callServerExtract(endpoint, file, subject, fullDocument) {
  const base64Data = await fileToBase64(file);
  const mimeType =
    file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png');

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      base64Data,
      mimeType,
      subject,
      fullDocument,
    }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => null);
    throw new Error(errData?.error || 'Could not convert the file. Please try again.');
  }

  const data = await res.json();
  const raw = data.latex || data.latex_code || '';
  if (!raw) {
    throw new Error('No LaTeX output was returned. Please try a clearer image or PDF.');
  }
  return sanitizeLatexOutput(raw);
}

/**
 * Extracts LaTeX from a PDF or PNG file using:
 * 1. Custom Backend URL (if set in Settings), or
 * 2. Gemini API key (from Settings or .env.local VITE_GEMINI_API_KEY), or
 * 3. Built-in /api/extract serverless endpoint (when hosted on Vercel).
 */
export async function extractLatexFromFile({
  file,
  apiKey,
  backendUrl,
  subject = 'Auto',
  fullDocument = false,
}) {
  if (!file) {
    throw new Error('Please upload a PDF or PNG file first.');
  }

  // 1. Optional custom backend URL (e.g. FastAPI + OpenCV /extract)
  if (backendUrl && backendUrl.trim()) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('subject', subject);

    const endpoint = backendUrl.trim().replace(/\/+$/, '');
    const res = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      throw new Error('Conversion service returned an error. Please try again.');
    }

    const data = await res.json();
    const raw = data.latex || data.latex_code || '';
    if (!raw) {
      throw new Error('No LaTeX output was returned. Please try again.');
    }
    return sanitizeLatexOutput(raw);
  }

  const resolvedKey = (apiKey || import.meta.env.VITE_GEMINI_API_KEY || '').trim();

  // 2. If no client-side key is configured, use the hosted /api/extract serverless function
  if (!resolvedKey) {
    try {
      return await callServerExtract('/api/extract', file, subject, fullDocument);
    } catch {
      throw new Error(
        'Conversion is not configured yet. Add your Gemini API key in Settings (or deploy with GEMINI_API_KEY on Vercel).'
      );
    }
  }

  // 3. Direct Gemini API mode (local dev or user-supplied key)
  const base64Data = await fileToBase64(file);
  const mimeType =
    file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png');

  const payload = {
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
  };

  const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(resolvedKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    const rawMsg = errJson?.error?.message || '';
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new Error('Invalid or unauthorized API key. Please check Settings.');
    }
    if (res.status === 429) {
      throw new Error('Rate limit reached. Please wait a few seconds and try again.');
    }
    throw new Error(rawMsg ? 'Conversion failed. Please try again.' : `Request failed (${res.status}).`);
  }

  const json = await res.json();
  const textPart = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!textPart) {
    throw new Error('No LaTeX output was returned. Please try a clearer image or PDF.');
  }

  try {
    const parsed = JSON.parse(textPart);
    return sanitizeLatexOutput(parsed.latex_code);
  } catch {
    return sanitizeLatexOutput(textPart);
  }
}
