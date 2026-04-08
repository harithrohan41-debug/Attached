import { Router, type IRouter } from "express";
import healthRouter from "./health";
import devicesRouter from "./devices";
import modelsRouter from "./models";
import inferenceRouter from "./inference";
import logsRouter from "./logs";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(devicesRouter);
router.use(modelsRouter);
router.use(inferenceRouter);
router.use(logsRouter);
router.use(statsRouter);

export default router;
