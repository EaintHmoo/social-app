import { Router } from "express";
import auth from "../auth/auth.middleware.js";
import validate from "../../shared/middleware/validate.js";
import { createCommentSchema, updateCommentSchema } from "./comment.validator.js";
import { index, show, store, update, destroy } from "./comment.controller.js";

// Plain JSON bodies now: the multipart image upload is gone until the Phase 3 media pipeline.
const router = Router();
router.use(auth);

router.get("/", index);
router.get("/:id", show);
router.post("/", validate(createCommentSchema), store);
router.post("/:id/reply", validate(createCommentSchema), store);
router.patch("/:id", validate(updateCommentSchema), update);
router.delete("/:id", destroy);

export default router;
