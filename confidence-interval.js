const canvas = document.querySelector("#confidence-chart");
const context = canvas.getContext("2d");
const buttons = document.querySelectorAll("[data-confidence]");
const criticalValue = document.querySelector("#critical-value");
const probabilityFormula = document.querySelector("#probability-formula");
const tailResult = document.querySelector("#tail-result");

const criticalValues = {
  "0.90": 1.645,
  "0.95": 1.96,
  "0.99": 2.576,
};

function normalDensity(x) {
  return Math.exp(-0.5 * x ** 2) / Math.sqrt(2 * Math.PI);
}

function chartX(value) {
  const padding = 60;
  return padding + ((value + 4) / 8) * (canvas.width - padding * 2);
}

function chartY(value) {
  const top = 34;
  const bottom = canvas.height - 58;
  return bottom - (value / 0.42) * (bottom - top);
}

function drawConfidenceInterval(confidence) {
  const z = criticalValues[confidence];
  const alpha = 1 - Number(confidence);
  const width = canvas.width;
  const height = canvas.height;
  const baseline = chartY(0);
  const left = chartX(-z);
  const right = chartX(z);

  context.clearRect(0, 0, width, height);
  context.fillStyle = "#f5f8fc";
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgba(76, 155, 222, 0.14)";
  context.beginPath();
  context.moveTo(left, baseline);
  for (let x = -z; x <= z; x += 0.02) {
    context.lineTo(chartX(x), chartY(normalDensity(x)));
  }
  context.lineTo(right, baseline);
  context.closePath();
  context.fill();

  const fillTail = (start, end) => {
    context.fillStyle = "rgba(217, 171, 69, 0.34)";
    context.beginPath();
    context.moveTo(chartX(start), baseline);
    for (let x = start; x <= end; x += 0.02) {
      context.lineTo(chartX(x), chartY(normalDensity(x)));
    }
    context.lineTo(chartX(end), baseline);
    context.closePath();
    context.fill();
  };
  fillTail(-4, -z);
  fillTail(z, 4);

  context.strokeStyle = "#0b1f44";
  context.lineWidth = 4;
  context.beginPath();
  for (let x = -4; x <= 4; x += 0.02) {
    const pointX = chartX(x);
    const pointY = chartY(normalDensity(x));
    if (x === -4) context.moveTo(pointX, pointY);
    else context.lineTo(pointX, pointY);
  }
  context.stroke();

  context.strokeStyle = "#d9ab45";
  context.lineWidth = 2;
  for (const position of [left, right]) {
    context.setLineDash([6, 5]);
    context.beginPath();
    context.moveTo(position, chartY(normalDensity(z)));
    context.lineTo(position, baseline);
    context.stroke();
  }
  context.setLineDash([]);

  context.strokeStyle = "#8ea1b8";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(chartX(-4), baseline);
  context.lineTo(chartX(4), baseline);
  context.stroke();

  context.fillStyle = "#63708a";
  context.font = "13px DM Sans, sans-serif";
  context.textAlign = "center";
  for (let tick = -4; tick <= 4; tick += 1) {
    context.fillText(String(tick), chartX(tick), baseline + 25);
  }

  context.fillStyle = "#17467f";
  context.font = "700 14px DM Sans, sans-serif";
  context.fillText(`−zα/2 = −${z.toFixed(3)}`, left, baseline + 50);
  context.fillText(`zα/2 = ${z.toFixed(3)}`, right, baseline + 50);

  criticalValue.innerHTML = `\\(z_{\\alpha/2}=${z.toFixed(3)}\\)`;
  probabilityFormula.innerHTML =
    `\\[P(-${z.toFixed(3)} \\lt Z \\lt ${z.toFixed(3)}) = ${confidence}\\]`;
  tailResult.innerHTML =
    `\\(\\alpha=${alpha.toFixed(2)}\\), so each tail has probability ` +
    `\\(\\frac{\\alpha}{2}=${(alpha / 2).toFixed(3)}\\)`;

  window.MathJax?.typesetPromise?.([criticalValue, probabilityFormula, tailResult]);
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    buttons.forEach((item) => {
      item.classList.toggle("active", item === button);
      item.setAttribute("aria-pressed", String(item === button));
    });
    drawConfidenceInterval(button.dataset.confidence);
  });
});

drawConfidenceInterval("0.95");
