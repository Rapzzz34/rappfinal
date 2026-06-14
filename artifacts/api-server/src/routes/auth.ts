import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/requireAuth";

const router = Router();

router.post("/auth/register", async (req, res) => {
  const { email, password, name } = req.body as {
    email?: string;
    password?: string;
    name?: string;
  };

  if (!email || !password) {
    res.status(400).json({ error: "email and password are required" });
    return;
  }

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: name ?? "" },
  });

  if (error) {
    req.log.warn({ err: error }, "register failed");
    res.status(400).json({ error: error.message });
    return;
  }

  res.status(201).json({
    id: data.user.id,
    email: data.user.email,
    name: data.user.user_metadata?.["name"] ?? "",
  });
});

router.get("/auth/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(
    req.userId!
  );

  if (error || !data.user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const u = data.user;
  res.json({
    id: u.id,
    email: u.email,
    name: u.user_metadata?.["name"] ?? "",
    createdAt: u.created_at,
  });
});

router.patch("/auth/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  const { name, password } = req.body as { name?: string; password?: string };

  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.user_metadata = { name };
  if (password !== undefined) updates.password = password;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "Nothing to update" });
    return;
  }

  const { data, error } = await supabaseAdmin.auth.admin.updateUserById(
    req.userId!,
    updates
  );

  if (error) {
    req.log.warn({ err: error }, "update user failed");
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({
    id: data.user.id,
    email: data.user.email,
    name: data.user.user_metadata?.["name"] ?? "",
  });
});

router.get("/auth/users", requireAuth, async (_req, res) => {
  const { data, error } = await supabaseAdmin.auth.admin.listUsers();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  res.json(
    data.users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.user_metadata?.["name"] ?? "",
      createdAt: u.created_at,
    }))
  );
});

export default router;
