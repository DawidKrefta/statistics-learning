const distributionButtons = document.querySelectorAll("[data-distribution]");
const sampleSizeInput = document.querySelector("#sample-size");
const sampleSizeOutput = document.querySelector("#sample-size-value");
const speedInput = document.querySelector("#animation-speed");
const startButton = document.querySelector("#start-button");
const pauseButton = document.querySelector("#pause-button");
const resetButton = document.querySelector("#reset-button");
const sourceCanvas = document.querySelector("#source-chart");
const meansCanvas = document.querySelector("#means-chart");
const stageText = document.querySelector("#stage-text");
const sampleValue = document.querySelector("#sample-value");
const sampleMean = document.querySelector("#sample-mean");
const samplesComplete = document.querySelector("#samples-complete");
const progressBar = document.querySelector("#simulation-progress");

const sourceContext = sourceCanvas.getContext("2d");
const meansContext = meansCanvas.getContext("2d");
const maximumSamples = 1000;
let distribution = "uniform";
let sampleMeans = [];
let currentSample = [];
let timer = null;
let running = false;
let animationStep = 0;

const palettes = {
  navy: "#0b1f44",
  blue: "#276cac",
  lightBlue: "#dcecf9",
  gold: "#d9ab45",
  grid: "#d8e2ee",
  muted: "#718096",
  white: "#ffffff",
};

function normalRandom() {
  const first = Math.random();
  const second = Math.random();
  return Math.sqrt(-2 * Math.log(first)) * Math.cos(2 * Math.PI * second);
}

function generateValue() {
  if (distribution === "uniform") {
    return Math.floor(Math.random() * 6) + 1;
  }

  if (distribution === "bernoulli") {
    return Math.random() < 0.2 ? 1 : 0;
  }

  return Math.max(-3, Math.min(3, normalRandom()));
}

function getDomain() {
  if (distribution === "uniform") return { minimum: 0.5, maximum: 6.5, label: "Die outcome" };
  if (distribution === "bernoulli") return { minimum: -0.05, maximum: 1.05, label: "Coin result" };
  return { minimum: -3.5, maximum: 3.5, label: "Normal value" };
}

function formatObservation(value) {
  return distribution === "normal" ? value.toFixed(2) : String(value);
}

function getSourceShape() {
  if (distribution === "uniform") {
    return Array(6).fill(1 / 6);
  }

  if (distribution === "bernoulli") {
    return [0.8, 0.2];
  }

  const bins = Array(24).fill(0);
  for (let index = 0; index < bins.length; index += 1) {
    const x = (index / (bins.length - 1)) * 6 - 3;
    bins[index] = Math.exp(-0.5 * x ** 2);
  }
  return bins;
}

function formatAxisValue(value) {
  if (value === 0 || value >= 1) return String(Math.round(value));
  return value.toFixed(2);
}

function drawBars(canvas, context, values, selectedIndex = -1) {
  const { width, height } = canvas;
  const padding = { top: 22, right: 18, bottom: 36, left: 42 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const peak = Math.max(...values, 1);
  const gap = values.length > 12 ? 2 : 8;
  const barWidth = chartWidth / values.length;

  context.clearRect(0, 0, width, height);
  context.fillStyle = "#f5f8fc";
  context.fillRect(0, 0, width, height);
  context.strokeStyle = palettes.grid;
  context.lineWidth = 1;

  context.font = "10px DM Sans, sans-serif";
  context.fillStyle = palettes.muted;
  context.textAlign = "right";
  for (let row = 0; row <= 4; row += 1) {
    const y = padding.top + (chartHeight * row) / 4;
    context.beginPath();
    context.moveTo(padding.left, y);
    context.lineTo(width - padding.right, y);
    context.stroke();
    const labelValue = peak * (1 - row / 4);
    context.fillText(formatAxisValue(labelValue), padding.left - 7, y + 3);
  }

  values.forEach((value, index) => {
    const barHeight = (value / peak) * chartHeight;
    context.fillStyle = index === selectedIndex ? palettes.gold : palettes.blue;
    context.fillRect(
      padding.left + index * barWidth + gap / 2,
      padding.top + chartHeight - barHeight,
      Math.max(1, barWidth - gap),
      barHeight,
    );
  });
}

function getBinIndex(value, binCount, domain) {
  const ratio = (value - domain.minimum) / (domain.maximum - domain.minimum);
  return Math.max(0, Math.min(binCount - 1, Math.floor(ratio * binCount)));
}

function drawMeans() {
  const domain = getDomain();
  const binCount = 30;
  const bins = Array(binCount).fill(0);

  for (const mean of sampleMeans) {
    bins[getBinIndex(mean, binCount, domain)] += 1;
  }

  drawBars(meansCanvas, meansContext, bins);
  meansContext.fillStyle = palettes.muted;
  meansContext.font = "10px DM Sans, sans-serif";
  for (let tick = 0; tick <= 4; tick += 1) {
    const value = domain.minimum + ((domain.maximum - domain.minimum) * tick) / 4;
    const x = 42 + ((meansCanvas.width - 60) * tick) / 4;
    meansContext.textAlign = tick === 0 ? "left" : tick === 4 ? "right" : "center";
    meansContext.fillText(
      value.toFixed(distribution === "bernoulli" ? 2 : 1),
      x,
      meansCanvas.height - 11,
    );
  }
}

function drawSource(value) {
  const shape = getSourceShape();
  let highlightedIndex = -1;

  if (value !== null) {
    if (distribution === "uniform") {
      highlightedIndex = Math.round(value) - 1;
    } else if (distribution === "bernoulli") {
      highlightedIndex = value;
    } else {
      highlightedIndex = getBinIndex(value, shape.length, getDomain());
    }
  }

  drawBars(sourceCanvas, sourceContext, shape, highlightedIndex);
  sourceContext.fillStyle = palettes.muted;
  sourceContext.font = "10px DM Sans, sans-serif";

  if (distribution === "uniform") {
    const barWidth = (sourceCanvas.width - 60) / 6;
    for (let index = 0; index < 6; index += 1) {
      sourceContext.textAlign = "center";
      sourceContext.fillText(
        String(index + 1),
        42 + barWidth * (index + 0.5),
        sourceCanvas.height - 11,
      );
    }
    return;
  }

  if (distribution === "bernoulli") {
    const centers = [42 + (sourceCanvas.width - 60) / 4, 42 + ((sourceCanvas.width - 60) * 3) / 4];
    sourceContext.textAlign = "center";
    sourceContext.fillText("0", centers[0], sourceCanvas.height - 11);
    sourceContext.fillText("1", centers[1], sourceCanvas.height - 11);
    return;
  }

  for (const tick of [-3, -2, -1, 0, 1, 2, 3]) {
    const x = 42 + ((sourceCanvas.width - 60) * (tick + 3)) / 6;
    sourceContext.textAlign = "center";
    sourceContext.fillText(String(tick), x, sourceCanvas.height - 11);
  }
}

function speed() {
  const value = Number(speedInput.value);
  if (value === 9) return 20;
  return 840 - value * 75;
}

function updateProgress() {
  const count = sampleMeans.length;
  samplesComplete.textContent = `${count.toLocaleString("en-US")} / ${maximumSamples.toLocaleString("en-US")}`;
  progressBar.value = count;
}

function setStage(text) {
  stageText.textContent = text;
}

function stopTimer() {
  if (timer) {
    window.clearTimeout(timer);
    timer = null;
  }
}

function completeSample() {
  const mean =
    currentSample.reduce((sum, value) => sum + value, 0) / currentSample.length;
  sampleMeans.push(mean);
  sampleMean.textContent = mean.toFixed(2);
  setStage(`Mean added to the chart: ${mean.toFixed(2)}`);
  drawMeans();
  updateProgress();

  if (sampleMeans.length >= maximumSamples) {
    running = false;
    startButton.disabled = false;
    pauseButton.disabled = true;
    setStage("Complete — the sampling distribution is ready.");
    return;
  }

  currentSample = [];
  animationStep = 0;
  timer = window.setTimeout(tick, speed());
}

function tick() {
  if (!running) return;

  const sampleSize = Number(sampleSizeInput.value);

  if (Number(speedInput.value) === 9) {
    const batchSize = maximumSamples - sampleMeans.length;
    for (let batchIndex = 0; batchIndex < batchSize; batchIndex += 1) {
      currentSample = Array.from({ length: sampleSize }, generateValue);
      const mean =
        currentSample.reduce((sum, observation) => sum + observation, 0) / sampleSize;
      sampleMeans.push(mean);
      sampleMean.textContent = mean.toFixed(2);
    }
    sampleValue.textContent = currentSample.map(formatObservation).join(", ");
    drawSource(currentSample[currentSample.length - 1]);
    drawMeans();
    updateProgress();

    if (sampleMeans.length >= maximumSamples) {
      running = false;
      startButton.disabled = false;
      pauseButton.disabled = true;
      setStage("Complete — the sampling distribution is ready.");
      return;
    }

    currentSample = [];
    timer = window.setTimeout(tick, 0);
    return;
  }

  if (animationStep < sampleSize) {
    const value = generateValue();
    currentSample.push(value);
    sampleValue.textContent = currentSample.map(formatObservation).join(", ");
    sampleMean.textContent = "—";
    drawSource(value);
    setStage(`Collecting observation ${animationStep + 1} of ${sampleSize}`);
    animationStep += 1;
    timer = window.setTimeout(tick, speed());
    return;
  }

  completeSample();
}

function startSimulation() {
  if (sampleMeans.length >= maximumSamples) return;
  running = true;
  startButton.disabled = true;
  pauseButton.disabled = false;
  timer = window.setTimeout(tick, 100);
}

function pauseSimulation() {
  running = false;
  stopTimer();
  startButton.disabled = false;
  pauseButton.disabled = true;
  setStage("Paused. Continue when you are ready.");
}

function resetSimulation() {
  running = false;
  stopTimer();
  sampleMeans = [];
  currentSample = [];
  animationStep = 0;
  sampleValue.textContent = "—";
  sampleMean.textContent = "—";
  startButton.disabled = false;
  pauseButton.disabled = true;
  updateProgress();
  drawMeans();
  drawSource(null);
  setStage("Choose a distribution and start the simulation.");
}

distributionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    distribution = button.dataset.distribution;
    distributionButtons.forEach((item) => {
      item.classList.toggle("active", item === button);
      item.setAttribute("aria-pressed", String(item === button));
    });
    resetSimulation();
  });
});

sampleSizeInput.addEventListener("input", () => {
  sampleSizeOutput.textContent = sampleSizeInput.value;
  resetSimulation();
});
startButton.addEventListener("click", startSimulation);
pauseButton.addEventListener("click", pauseSimulation);
resetButton.addEventListener("click", resetSimulation);

progressBar.max = maximumSamples;
sampleSizeOutput.textContent = sampleSizeInput.value;
resetSimulation();
