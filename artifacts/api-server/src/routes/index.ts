import { Router, type IRouter } from "express";
import healthRouter from "./health";
import profileRouter from "./profile";
import dashboardRouter from "./dashboard";
import workoutsRouter from "./workouts";
import achievementsRouter from "./achievements";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(profileRouter);
router.use(dashboardRouter);
router.use(workoutsRouter);
router.use(achievementsRouter);
router.use(settingsRouter);

export default router;
