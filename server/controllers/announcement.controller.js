import Announcement from "../models/Announcement.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getPagination, paginated } from "../utils/pagination.js";
import { notifyRole } from "../services/notification.service.js";
import { ROLES } from "../utils/constants.js";

const audienceFor = (role) =>
  role === ROLES.STUDENT ? ["All", "Students"] : role === ROLES.OFFICER ? ["All", "Officers"] : null;

export const listAnnouncements = asyncHandler(async (req, res) => {
  const filter = {};
  const audiences = audienceFor(req.user.role);
  if (audiences) {
    filter.$or = [{ audience: { $in: audiences } }];
    if (req.user.role === ROLES.OFFICER) filter.$or.push({ createdBy: req.user._id }); // officers also see their own posts
  }
  const pg = getPagination(req.query);
  const [data, total] = await Promise.all([
    Announcement.find(filter)
      .populate("createdBy", "name role")
      .sort({ isPinned: -1, createdAt: -1 })
      .skip(pg.skip)
      .limit(pg.limit),
    Announcement.countDocuments(filter),
  ]);
  res.json(paginated(data, total, pg));
});

export const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, message, audience = "All", isPinned } = req.body;
  const announcement = await Announcement.create({ title, message, audience, isPinned, createdBy: req.user._id });

  const payload = { title: `Announcement: ${title}`, message: message.slice(0, 140), type: "announcement" };
  if (audience !== "Officers") await notifyRole("student", { ...payload, link: "/student/announcements" });
  if (audience !== "Students") await notifyRole("officer", { ...payload, link: "/officer/announcements" });
  res.status(201).json({ success: true, message: "Announcement published", data: announcement });
});

const findEditable = async (req) => {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) throw new ApiError(404, "Announcement not found");
  // admins can manage any announcement; officers only their own
  if (req.user.role === ROLES.OFFICER && !announcement.createdBy.equals(req.user._id))
    throw new ApiError(403, "You can only modify your own announcements");
  return announcement;
};

export const updateAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await findEditable(req);
  for (const f of ["title", "message", "audience", "isPinned"]) if (req.body[f] !== undefined) announcement[f] = req.body[f];
  await announcement.save();
  res.json({ success: true, message: "Announcement updated", data: announcement });
});

export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await findEditable(req);
  await announcement.deleteOne();
  res.json({ success: true, message: "Announcement deleted" });
});
