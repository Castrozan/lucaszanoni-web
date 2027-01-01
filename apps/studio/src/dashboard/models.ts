import type { Model } from "./board";

export const bestModels = (models: readonly Model[]): Model[] =>
  models.filter(
    (model) =>
      !models.some((one) => one.job === model.job && one.rank < model.rank),
  );
