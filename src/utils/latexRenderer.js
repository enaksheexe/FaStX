import katex from 'katex';

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function stripPreamble(latex) {
  const docMatch = latex.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
  if (docMatch) {
    return docMatch[1].trim();
  }
  return latex
    .replace(/\\documentclass(\[[^\]]*\])?\{[^}]*\}\s*/g, '')
    .replace(/\\usepackage(\[[^\]]*\])?\{[^}]*\}\s*/g, '')
    .replace(/\\(title|author|date)\{[^}]*\}\s*/g, '')
    .replace(/\\maketitle\s*/g, '')
    .trim();
}

function renderListBlock(inner, ordered) {
  const items = inner
    .split(/\\item\b/)
    .map((s) => s.trim())
    .filter(Boolean);
  const tag = ordered ? 'ol' : 'ul';
  const lis = items.map((item) => `<li>${item}</li>`).join('');
  return `<${tag}>${lis}</${tag}>`;
}

/**
 * Renders mixed LaTeX notes (sections, lists, inline text formatting, and math)
 * into sanitized HTML using KaTeX for all math expressions.
 */
export function renderLatexToHtml(rawLatex) {
  if (!rawLatex || !rawLatex.trim()) {
    return '';
  }

  let text = stripPreamble(rawLatex);
  const mathTokens = [];

  const pushMath = (expr, displayMode) => {
    const html = katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
    const token = `@@FASTX_MATH_${mathTokens.length}@@`;
    mathTokens.push(html);
    return token;
  };

  // 1. Display math environments
  text = text.replace(
    /\\begin\{(equation\*?|align\*?|gather\*?)\}([\s\S]*?)\\end\{\1\}/g,
    (_, env, body) => {
      const wrapped = env.startsWith('align')
        ? `\\begin{aligned}${body}\\end{aligned}`
        : env.startsWith('gather')
          ? `\\begin{gathered}${body}\\end{gathered}`
          : body;
      return `\n\n${pushMath(wrapped, true)}\n\n`;
    }
  );

  // 2. $$ ... $$ and \[ ... \]
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, expr) => `\n\n${pushMath(expr, true)}\n\n`);
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `\n\n${pushMath(expr, true)}\n\n`);

  // 3. Inline math \( ... \) and $ ... $
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => pushMath(expr, false));
  text = text.replace(/(?<!\\)\$([^$\n]+?)(?<!\\)\$/g, (_, expr) => pushMath(expr, false));

  // 4. Escape remaining prose
  text = escapeHtml(text);

  // 5. Structural LaTeX commands
  text = text
    .replace(/\\section\*?\{([^}]*)\}/g, '<h2>$1</h2>')
    .replace(/\\subsection\*?\{([^}]*)\}/g, '<h3>$1</h3>')
    .replace(/\\subsubsection\*?\{([^}]*)\}/g, '<h4>$1</h4>')
    .replace(/\\textbf\{([^}]*)\}/g, '<strong>$1</strong>')
    .replace(/\\textit\{([^}]*)\}/g, '<em>$1</em>')
    .replace(/\\emph\{([^}]*)\}/g, '<em>$1</em>')
    .replace(/\\texttt\{([^}]*)\}/g, '<code>$1</code>')
    .replace(/\\underline\{([^}]*)\}/g, '<u>$1</u>');

  // 6. Lists
  text = text.replace(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/g, (_, inner) =>
    renderListBlock(inner, false)
  );
  text = text.replace(/\\begin\{enumerate\}([\s\S]*?)\\end\{enumerate\}/g, (_, inner) =>
    renderListBlock(inner, true)
  );

  // 7. Paragraphs
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((block) => {
      if (/^<(h2|h3|h4|ul|ol)\b/.test(block) || /^@@FASTX_MATH_\d+@@$/.test(block)) {
        return block;
      }
      return `<p>${block.replace(/\n/g, '<br />')}</p>`;
    });

  let finalHtml = blocks.join('\n');

  // 8. Restore rendered KaTeX HTML
  mathTokens.forEach((html, idx) => {
    finalHtml = finalHtml.replace(`@@FASTX_MATH_${idx}@@`, html);
  });

  return finalHtml;
}
