// Built-in sample notes so users can test FaStX immediately without an API key.

function makeNoteSvg(title, lines) {
  const lineElements = lines
    .map(
      (line, idx) =>
        `<text x="36" y="${98 + idx * 38}" font-family="Comic Sans MS, cursive, sans-serif" font-size="20" fill="#1e293b">${line}</text>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <rect width="640" height="360" fill="#fffdf7" rx="8"/>
    <g stroke="#e2e8f0" stroke-width="1">
      <line x1="0" y1="64" x2="640" y2="64"/>
      <line x1="0" y1="104" x2="640" y2="104"/>
      <line x1="0" y1="144" x2="640" y2="144"/>
      <line x1="0" y1="184" x2="640" y2="184"/>
      <line x1="0" y1="224" x2="640" y2="224"/>
      <line x1="0" y1="264" x2="640" y2="264"/>
      <line x1="0" y1="304" x2="640" y2="304"/>
      <line x1="26" y1="0" x2="26" y2="360" stroke="#fca5a5"/>
    </g>
    <text x="36" y="42" font-family="Comic Sans MS, cursive, sans-serif" font-size="22" font-weight="bold" fill="#0f172a">${title}</text>
    ${lineElements}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_NOTES = [
  {
    id: 'calculus',
    label: 'Calculus (Gaussian Integral)',
    subject: 'Mathematics',
    fileName: 'gaussian_integral_note.png',
    previewUrl: makeNoteSvg('Calc II: Gaussian Integral', [
      'I = integral from -inf to +inf of e^(-x^2) dx',
      'Square both sides:',
      'I^2 = double integral e^(-(x^2 + y^2)) dx dy',
      'Polar: x^2 + y^2 = r^2, dx dy = r dr d(theta)',
      'I^2 = int(0..2pi) d(theta) * int(0..inf) r * e^(-r^2) dr = pi',
      'Therefore: I = sqrt(pi)',
    ]),
    latex: `\\section*{Gaussian Integral}

Let $I$ be the definite integral over the real line:
$$I = \\int_{-\\infty}^{\\infty} e^{-x^2} \\, dx$$

Squaring both sides gives a double integral in Cartesian coordinates:
$$I^2 = \\left( \\int_{-\\infty}^{\\infty} e^{-x^2} \\, dx \\right) \\left( \\int_{-\\infty}^{\\infty} e^{-y^2} \\, dy \\right) = \\iint_{\\mathbb{R}^2} e^{-(x^2 + y^2)} \\, dx \\, dy$$

Converting to polar coordinates ($x^2 + y^2 = r^2$, $dx \\, dy = r \\, dr \\, d\\theta$):
$$I^2 = \\int_{0}^{2\\pi} d\\theta \\int_{0}^{\\infty} r e^{-r^2} \\, dr = 2\\pi \\cdot \\frac{1}{2} = \\pi$$

Therefore:
$$\\int_{-\\infty}^{\\infty} e^{-x^2} \\, dx = \\sqrt{\\pi}$$`,
  },
  {
    id: 'physics',
    label: 'Physics (Kinematics)',
    subject: 'Physics',
    fileName: 'kinematics_notes.png',
    previewUrl: makeNoteSvg('Physics: Uniform Acceleration', [
      'Given constant acceleration a:',
      '1) v = v0 + a*t',
      '2) x - x0 = v0*t + (1/2)*a*t^2',
      '3) v^2 = v0^2 + 2*a*(x - x0)',
      'Projectile range: R = (v0^2 * sin(2*theta)) / g',
    ]),
    latex: `\\section*{Kinematics with Constant Acceleration}

For an object moving with constant acceleration $a$, initial velocity $v_0$, and initial position $x_0$:

\\begin{itemize}
  \\item Velocity as a function of time: $v = v_0 + at$
  \\item Displacement as a function of time: $\\Delta x = v_0 t + \\frac{1}{2}at^2$
  \\item Time-independent relation: $v^2 = v_0^2 + 2a\\Delta x$
\\end{itemize}

\\subsection*{Projectile Range}
For launch speed $v_0$ at angle $\\theta$ above flat ground:
$$R = \\frac{v_0^2 \\sin(2\\theta)}{g}$$`,
  },
  {
    id: 'linalg',
    label: 'Linear Algebra (Eigenvalues)',
    subject: 'Computer Science',
    fileName: 'eigenvalues_note.png',
    previewUrl: makeNoteSvg('Linear Algebra: Eigenvalues', [
      'A * v = lambda * v   (v != 0)',
      'Characteristic equation:',
      'det(A - lambda * I) = 0',
      'For A = [[2, 1], [1, 2]]:',
      '(2 - lambda)^2 - 1 = 0  =>  lambda = 1, 3',
    ]),
    latex: `\\section*{Eigenvalues and Eigenvectors}

A non-zero vector $\\mathbf{v}$ is an eigenvector of matrix $A$ with eigenvalue $\\lambda$ if:
$$A\\mathbf{v} = \\lambda\\mathbf{v}$$

The eigenvalues satisfy the characteristic equation:
$$\\det(A - \\lambda I) = 0$$

\\subsection*{Example}
For $A = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$:
$$\\det\\begin{pmatrix} 2 - \\lambda & 1 \\\\ 1 & 2 - \\lambda \\end{pmatrix} = (2 - \\lambda)^2 - 1 = 0$$
This gives $\\lambda_1 = 3$ and $\\lambda_2 = 1$.`,
  },
];
