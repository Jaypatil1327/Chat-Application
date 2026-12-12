import { getAuth } from "@clerk/express";
import { Router } from "express";
import { getUserFromClerk } from "../modules/users/user.service.js";
import {
  listChatUsers,
  listDirectMessages,
  addChatContact,
  removeChatContact,
} from "../modules/chat/chat.service.js";

export const chatRouter = Router();

chatRouter.get("/users", async (req, res, next) => {
  try {
    const auth = getAuth(req);

    if (!auth.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const profile = await getUserFromClerk(auth.userId);
    const currentUserId = profile.user.id as number;

    const users = await listChatUsers(currentUserId);

    res.json({ data: users });
  } catch (err) {
    next(err);
  }
});

chatRouter.post("/contacts", async (req, res, next) => {
  try {
    const auth = getAuth(req);

    if (!auth.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const { identifier } = req.body;
    if (!identifier) {
      return res.status(400).json({ error: "User ID or handle is required" });
    }

    const profile = await getUserFromClerk(auth.userId);
    const currentUserId = profile.user.id as number;

    const contact = await addChatContact({
      currentUserId,
      identifier,
    });

    res.status(201).json({ data: contact });
  } catch (err) {
    next(err);
  }
});

chatRouter.delete("/contacts/:contactUserId", async (req, res, next) => {
  try {
    const auth = getAuth(req);

    if (!auth.userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const profile = await getUserFromClerk(auth.userId);
    const currentUserId = profile.user.id as number;

    const contactUserId = Number(req.params.contactUserId);
    if (!contactUserId || isNaN(contactUserId)) {
      return res.status(400).json({ error: "Invalid contact user ID" });
    }

    await removeChatContact({
      currentUserId,
      contactUserId,
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

chatRouter.get(
  "/conversations/:otherUserId/messages",
  async (req, res, next) => {
    try {
      const auth = getAuth(req);

      if (!auth.userId) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const profile = await getUserFromClerk(auth.userId);
      const currentUserId = profile.user.id as number;

      const rawOtherUserId = req.params.otherUserId;
      const otherUserId = Number(rawOtherUserId);

      const limitParam = req.query.limit;
      const limit =
        typeof limitParam === "string" ? parseInt(limitParam, 10) : 100;

      const messages = await listDirectMessages({
        userId: currentUserId,
        otherUserId,
        limit: limit || 50,
      });

      res.json({ data: messages });
    } catch (err) {
      next(err);
    }
  }
);
