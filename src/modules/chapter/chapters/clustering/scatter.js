// Desenhos SVG locais do capítulo. Cada grupo tem cor e forma próprias, para não depender só da cor.

export const COLORS = ["#4f46e5", "#d97706", "#059669", "#db2777", "#0284c7", "#7c3aed", "#b91c1c", "#4d7c0f"];
const NEUTRAL = "#94a3b8";

export const decimal = (value, digits = 2) => value.toFixed(digits).replace(".", ",");
export const integer = value => Math.round(value).toLocaleString("pt-BR");

export function marker(group, x, y, size = 4) {
  if (group === null) return `<circle cx="${x}" cy="${y}" r="${size}" fill="${NEUTRAL}" />`;
  if (group < 0) {
    return `<path d="M${x - size} ${y - size}L${x + size} ${y + size}M${x - size} ${y + size}L${x + size} ${y - size}" stroke="${NEUTRAL}" stroke-width="1.8" />`;
  }
  const color = COLORS[group % COLORS.length];
  const s = size;
  const shapes = [
    `<circle cx="${x}" cy="${y}" r="${s}" fill="${color}" />`,
    `<path d="M${x} ${y - s * 1.25}L${x + s * 1.2} ${y + s * 0.9}H${x - s * 1.2}Z" fill="${color}" />`,
    `<rect x="${x - s * 0.9}" y="${y - s * 0.9}" width="${s * 1.8}" height="${s * 1.8}" fill="${color}" />`,
    `<path d="M${x} ${y - s * 1.35}L${x + s * 1.35} ${y}L${x} ${y + s * 1.35}L${x - s * 1.35} ${y}Z" fill="${color}" />`,
    `<circle cx="${x}" cy="${y}" r="${s * 0.85}" fill="none" stroke="${color}" stroke-width="2" />`,
    `<rect x="${x - s * 0.8}" y="${y - s * 0.8}" width="${s * 1.6}" height="${s * 1.6}" fill="none" stroke="${color}" stroke-width="2" />`,
    `<path d="M${x} ${y + s * 1.25}L${x + s * 1.2} ${y - s * 0.9}H${x - s * 1.2}Z" fill="${color}" />`,
    `<path d="M${x - s} ${y}H${x + s}M${x} ${y - s}V${y + s}" stroke="${color}" stroke-width="2.4" />`
  ];
  return shapes[group % shapes.length];
}

// Centroide: disco claro com o número do grupo.
function centroidMark(group, x, y) {
  return `<g><circle cx="${x}" cy="${y}" r="10" fill="#ffffff" stroke="${COLORS[group % COLORS.length]}" stroke-width="3.5" />
    <text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a">${group + 1}</text></g>`;
}

export const range = (values, pad = 0.06) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const margin = (max - min || 1) * pad;
  return [min - margin, max + margin];
};

// points em [x, y]. labels: null (sem grupo), índice do grupo ou -1 (ruído).
// Nos padrões de domínio e tamanho, uma unidade mede o mesmo nos dois eixos,
// e a distância vista na tela é proporcional à calculada.
export function scatterSvg({
  points, labels = null, centroids = [], trails = [], starts = [], flags = [], links = false,
  xDomain = [-10, 110], yDomain = [0, 100], width = 480, height = 400, xLabel = "", yLabel = "", ticks = false, label
}) {
  const left = ticks ? 52 : 0;
  const bottom = ticks ? 40 : 0;
  const sx = v => left + ((v - xDomain[0]) / (xDomain[1] - xDomain[0])) * (width - left);
  const sy = v => height - bottom - ((v - yDomain[0]) / (yDomain[1] - yDomain[0])) * (height - bottom);
  const tickValues = domain => [0.08, 0.5, 0.92].map(t => domain[0] + t * (domain[1] - domain[0]));
  const tickText = v => (Math.abs(v) >= 100 ? integer(v) : decimal(v, 1));
  const group = i => (labels ? labels[i] : null);

  const axes = !ticks ? "" : `
    <path d="M${left} 0V${height - bottom}H${width}" fill="none" stroke="${NEUTRAL}" />
    ${tickValues(xDomain).map(v => `<text x="${sx(v)}" y="${height - bottom + 15}" text-anchor="middle" font-size="12" fill="${NEUTRAL}">${tickText(v)}</text>`).join("")}
    ${tickValues(yDomain).map(v => `<text x="${left - 5}" y="${sy(v) + 4}" text-anchor="end" font-size="12" fill="${NEUTRAL}">${tickText(v)}</text>`).join("")}
    <text x="${(left + width) / 2}" y="${height - 6}" text-anchor="middle" font-size="13" fill="${NEUTRAL}">${xLabel}</text>
    <text transform="translate(12 ${(height - bottom) / 2}) rotate(-90)" text-anchor="middle" font-size="13" fill="${NEUTRAL}">${yLabel}</text>
  `;

  return `
    <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block" role="img" aria-label="${label}">
      ${axes}
      ${links && labels ? points.map((p, i) => {
        const c = centroids[labels[i]];
        return c ? `<line x1="${sx(p[0])}" y1="${sy(p[1])}" x2="${sx(c[0])}" y2="${sy(c[1])}" stroke="${COLORS[labels[i] % COLORS.length]}" stroke-opacity="0.25" />` : "";
      }).join("") : ""}
      ${points.map((p, i) => marker(group(i), sx(p[0]), sy(p[1]))).join("")}
      ${flags.map(i => `<circle cx="${sx(points[i][0])}" cy="${sy(points[i][1])}" r="8" fill="none" stroke="#059669" stroke-width="2" stroke-dasharray="4 2" />`).join("")}
      ${starts.map((c, i) => `<rect x="${sx(c[0]) - 8}" y="${sy(c[1]) - 8}" width="16" height="16" fill="none" stroke="${COLORS[i % COLORS.length]}" stroke-width="2.5" stroke-dasharray="3 2" />`).join("")}
      ${trails.map((path, i) => `<polyline points="${path.map(c => `${sx(c[0])},${sy(c[1])}`).join(" ")}" fill="none" stroke="${COLORS[i % COLORS.length]}" stroke-width="2" stroke-dasharray="5 3" />`).join("")}
      ${centroids.map((c, i) => centroidMark(i, sx(c[0]), sy(c[1]))).join("")}
    </svg>
  `;
}

// Curva simples por k, com o k selecionado em destaque. Valores nulos são omitidos.
export function lineSvg({ values, selected, title, format, yMax, width = 420, height = 170 }) {
  const present = values.filter(v => v.y !== null);
  const top = yMax ?? Math.max(...present.map(v => v.y)) * 1.08;
  const sx = k => 24 + ((k - values[0].x) / (values.at(-1).x - values[0].x)) * (width - 40);
  const sy = y => height - 24 - (y / top) * (height - 52);
  const current = present.find(v => v.x === selected);
  return `
    <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block" role="img" aria-label="${title} para cada número de grupos">
      <text x="6" y="15" font-size="13" font-weight="700" fill="${NEUTRAL}">${title}${current ? `: ${format(current.y)} com k = ${selected}` : `: não se define com k = ${selected}`}</text>
      <line x1="16" y1="${height - 24}" x2="${width - 8}" y2="${height - 24}" stroke="${NEUTRAL}" />
      <line x1="${sx(selected)}" y1="22" x2="${sx(selected)}" y2="${height - 24}" stroke="#059669" stroke-width="2" stroke-dasharray="5 4" />
      <polyline points="${present.map(v => `${sx(v.x)},${sy(v.y)}`).join(" ")}" fill="none" stroke="#4f46e5" stroke-width="2.5" />
      ${present.map(v => `<circle cx="${sx(v.x)}" cy="${sy(v.y)}" r="${v.x === selected ? 6 : 3.5}" fill="${v.x === selected ? "#059669" : "#4f46e5"}" />`).join("")}
      ${values.map(v => `<text x="${sx(v.x)}" y="${height - 8}" text-anchor="middle" font-size="12" fill="${NEUTRAL}">${v.x}</text>`).join("")}
    </svg>
  `;
}
