import { Router } from "express";
import systemRoutes from "./systemRoutes.js";

const router = Router();

router.use("/", systemRoutes);

export default router;