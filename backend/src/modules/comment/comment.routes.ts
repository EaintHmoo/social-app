import { Router } from "express";
import auth from "../auth/auth.middleware.js";
import validate from "../../shared/middleware/validate.js";
import { createCommentSchema, updateCommentSchema } from "./comment.validator.js";
import { index, store, storeReply, update, destroy, replyComments } from "./comment.controller.js";

// The mount path contains :postId; mergeParams makes it available to handlers below.
const router = Router({ mergeParams: true });
router.use(auth);

router.get("/", index);
router.get("/:id/reply", replyComments);
router.post("/", validate(createCommentSchema), store);
router.post("/:id/reply", validate(createCommentSchema), storeReply);
router.patch("/:id", validate(updateCommentSchema), update);
router.delete("/:id", destroy);

export default router;
