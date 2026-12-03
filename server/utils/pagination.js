// sort query format: ?sort=field:asc|desc  (field must be in the allow-list)
export const getPagination = (query, { sortable = ["createdAt"], defaultSort = "-createdAt" } = {}) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  let sort = defaultSort;
  if (query.sort) {
    const [field, dir] = String(query.sort).split(":");
    if (sortable.includes(field)) sort = (dir === "asc" ? "" : "-") + field;
  }
  return { page, limit, skip: (page - 1) * limit, sort };
};

export const paginated = (data, total, { page, limit }) => ({
  success: true,
  data,
  pagination: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) },
});
