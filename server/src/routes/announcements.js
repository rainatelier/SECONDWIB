import { Router } from "express";
import { logActivity, notifyUser, notifyRoles } from "../db/notifications.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  POST_CATEGORIES,
  AUDIENCES,
  EVENT_TYPES,
  listPosts,
  createPost,
  updatePost,
  deletePost,
  toggleLike,
  listEvents,
  getEvent,
  createEvent,
  deleteEvent,
  toggleJoin,
  toggleRemind,
  listJoinedEvents,
} from "../db/announcements.js";

const router = Router();

function fail(res, status, code, message) {
  return res.status(status).json({ code, message });
}

function kindOf(user) {
  if (user.role === "admin") return "admin";
  if (user.role === "volunteer" || user.role === "organization") return "vol";
  return "com";
}

const idOf = (req) => Number.parseInt(req.params.id, 10);

const MAX_PHOTOS = 5;
const MAX_PHOTO_CHARS = 1_600_000;
const PHOTO_RE = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/;

function cleanPost(body = {}) {
  const draft = !!body.draft;
  const title = String(body.title ?? "").trim();
  const text = String(body.body ?? "").trim();
  const category = body.category ?? "Announcement";
  const audience = body.audience ?? "Everyone";
  const photos = Array.isArray(body.photos) ? body.photos : [];

  if (title.length < 3)
    return {
      error: ["BAD_TITLE", "Give your post a title (at least 3 characters)."],
    };
  if (title.length > 90)
    return { error: ["BAD_TITLE", "Title can be up to 90 characters."] };
  if (!draft && text.length < 3)
    return {
      error: ["BAD_BODY", "Write a short description before publishing."],
    };
  if (text.length > 400)
    return { error: ["BAD_BODY", "Description can be up to 400 characters."] };
  if (!POST_CATEGORIES.includes(category))
    return { error: ["BAD_CATEGORY", "Choose a valid category."] };
  if (!AUDIENCES.includes(audience))
    return { error: ["BAD_AUDIENCE", "Choose who can see the post."] };
  if (photos.length > MAX_PHOTOS)
    return { error: ["BAD_PHOTO", `You can add up to ${MAX_PHOTOS} photos.`] };
  for (const photo of photos) {
    if (
      typeof photo !== "string" ||
      photo.length > MAX_PHOTO_CHARS ||
      !PHOTO_RE.test(photo)
    ) {
      return {
        error: ["BAD_PHOTO", "Photos must be JPG or PNG, up to 5 MB each."],
      };
    }
  }
  return {
    data: {
      title,
      body: text,
      category,
      audience,
      pinned: !!body.pinned,
      draft,
      photos,
    },
  };
}

function cleanEvent(body = {}) {
  const title = String(body.title ?? "").trim();
  const location = String(body.location ?? "").trim();
  const type = body.type ?? "Distribution";
  const audience = body.audience ?? "Everyone";
  const date = String(body.date ?? "");
  const time = String(body.time ?? "");

  if (title.length < 3)
    return { error: ["BAD_TITLE", "Give the event a title."] };
  if (title.length > 90)
    return { error: ["BAD_TITLE", "Title can be up to 90 characters."] };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    return { error: ["BAD_DATE", "Choose a date."] };
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    return { error: ["BAD_TIME", "Choose a time."] };
  if (location.length < 3)
    return { error: ["BAD_LOCATION", "Enter the location."] };
  if (location.length > 90)
    return { error: ["BAD_LOCATION", "Location can be up to 90 characters."] };
  if (!EVENT_TYPES.includes(type))
    return { error: ["BAD_TYPE", "Choose a valid type."] };
  if (!AUDIENCES.includes(audience))
    return { error: ["BAD_AUDIENCE", "Choose who can see it."] };
  return { data: { title, type, date, time, location, audience } };
}

router.use(requireAuth);

router.get("/posts", (req, res) => {
  res.json({ posts: listPosts(kindOf(req.user), req.user.id) });
});

router.post("/posts", requireRole("admin"), (req, res) => {
  const { data, error } = cleanPost(req.body);
  if (error) return fail(res, 400, ...error);
  const post = createPost(data, req.user.id);
  if (!data.draft) {
    notifyRoles(
      ["volunteer", "organization", "community"],
      `New announcement: ${data.title}`,
      null,
    );
  }
  logActivity(`${req.user.name} posted an announcement: ${data.title}`);
  res.status(201).json({ post });
});

router.patch("/posts/:id", requireRole("admin"), (req, res) => {
  const { data, error } = cleanPost(req.body);
  if (error) return fail(res, 400, ...error);
  const post = updatePost(idOf(req), data, req.user.id);
  if (!post) return fail(res, 404, "NOT_FOUND", "Post not found.");
  res.json({ post });
});

router.delete("/posts/:id", requireRole("admin"), (req, res) => {
  if (!deletePost(idOf(req)))
    return fail(res, 404, "NOT_FOUND", "Post not found.");
  res.json({ ok: true });
});

router.post("/posts/:id/like", (req, res) => {
  const result = toggleLike(idOf(req), req.user.id, kindOf(req.user));
  if (!result) return fail(res, 404, "NOT_FOUND", "Post not found.");
  res.json(result);
});

router.get("/events", (req, res) => {
  res.json({ events: listEvents(kindOf(req.user), req.user.id) });
});

router.get(
  "/events/joined",
  requireRole("volunteer", "organization"),
  (req, res) => {
    res.json({ events: listJoinedEvents(req.user.id) });
  },
);

router.post("/events", requireRole("admin"), (req, res) => {
  const { data, error } = cleanEvent(req.body);
  if (error) return fail(res, 400, ...error);
  const event = createEvent(data, req.user.id);
  notifyRoles(
    ["volunteer", "organization", "community"],
    `New event: ${data.title}`,
    null,
  );
  logActivity(`${req.user.name} created an event: ${data.title}`);
  res.status(201).json({ event });
});

router.delete("/events/:id", requireRole("admin"), (req, res) => {
  if (!deleteEvent(idOf(req)))
    return fail(res, 404, "NOT_FOUND", "Event not found.");
  res.json({ ok: true });
});

router.post(
  "/events/:id/join",
  requireRole("volunteer", "organization"),
  (req, res) => {
    const event = getEvent(idOf(req), req.user.id);
    if (!event || !["Everyone", "Volunteers"].includes(event.audience)) {
      return fail(res, 404, "NOT_FOUND", "Event not found.");
    }
    const joined = toggleJoin(event.id, req.user.id);
    notifyUser(
      req.user.id,
      `You ${joined.isJoined ? "joined" : "left"} ${event.title}`,
      "/volunteer/activities",
    );
    logActivity(
      `${req.user.name} ${joined.isJoined ? "joined" : "left"} ${event.title}`,
    );
    res.json({ event: joined });
  },
);

router.post("/events/:id/remind", requireRole("community"), (req, res) => {
  const event = getEvent(idOf(req), req.user.id);
  if (!event || !["Everyone", "Community"].includes(event.audience)) {
    return fail(res, 404, "NOT_FOUND", "Event not found.");
  }
  const reminded = toggleRemind(event.id, req.user.id);
  if (reminded.isReminded)
    notifyUser(req.user.id, `Reminder set: ${event.title}`);
  res.json({ event: reminded });
});

export default router;
