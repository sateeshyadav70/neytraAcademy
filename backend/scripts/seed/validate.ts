import { buildSeedDataset } from "./build-dataset";
import { validateSeedDataset } from "./validators/dataset-validator";

const dataset = buildSeedDataset();
const report = validateSeedDataset(dataset);

console.log(JSON.stringify(report, null, 2));

if (!report.valid) {
  process.exitCode = 1;
}
