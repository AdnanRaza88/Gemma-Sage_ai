import { Router, type IRouter } from "express";
import healthRouter from "./health";
import geminiRouter from "./gemini";
import profileRouter from "./profile";
import sessionsRouter from "./sessions";
import modelsRouter from "./models";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(geminiRouter);
router.use(profileRouter);
router.use(sessionsRouter);
router.use(modelsRouter);
router.use(analyticsRouter);

export default router;
