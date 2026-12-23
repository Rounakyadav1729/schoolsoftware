const asyncHandler = require('./asyncHandler');
const Counter = require('../models/Counter');
const logActivity = require('./logActivity');
const { toCSV } = require('./csv');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pick = (obj, keys) =>
  keys.reduce((acc, k) => {
    if (obj[k] !== undefined) acc[k] = obj[k];
    return acc;
  }, {});

/**
 * Builds tenant-scoped CRUD handlers for a model.
 * Every query includes { schoolId: req.user.schoolId } so one school can never touch another's data.
 */
module.exports = ({
  Model,
  label, // e.g. "Student"
  logType, // Activity type
  fields, // whitelist of writable fields (blocks mass-assignment of schoolId etc.)
  searchFields = [],
  filterFields = [],
  autoId, // { key: 'studentId', counter: 'student', prefix: 'STU', pad: 4 }
  nameKey = 'name',
  csvColumns = [],
  filename = 'export',
}) => {
  const scope = (req) => ({ schoolId: req.user.schoolId });

  const buildQuery = (req) => {
    const query = scope(req);
    const { search } = req.query;

    if (search && searchFields.length) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      query.$or = searchFields.map((f) => ({ [f]: rx }));
    }
    filterFields.forEach((f) => {
      if (req.query[f]) query[f] = String(req.query[f]);
    });
    return query;
  };

  const list = asyncHandler(async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const sortField = String(req.query.sortField || 'createdAt').replace(/[^\w.]/g, '');
    const sortOrder = req.query.sortOrder === '1' || req.query.sortOrder === 'asc' ? 1 : -1;

    const query = buildQuery(req);
    const [data, total] = await Promise.all([
      Model.find(query)
        .sort({ [sortField]: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Model.countDocuments(query),
    ]);
    res.json({ data, total, page, limit, pages: Math.ceil(total / limit) });
  });

  const getOne = asyncHandler(async (req, res) => {
    const doc = await Model.findOne({ _id: req.params.id, ...scope(req) }).lean();
    if (!doc) return res.status(404).json({ message: `${label} not found` });
    res.json(doc);
  });

  const create = asyncHandler(async (req, res) => {
    const body = pick(req.body, fields);
    if (autoId && !body[autoId.key]) {
      const n = await Counter.next(req.user.schoolId, autoId.counter);
      body[autoId.key] = `${autoId.prefix}-${String(n).padStart(autoId.pad || 4, '0')}`;
    }
    const doc = await Model.create({ ...body, schoolId: req.user.schoolId });
    logActivity(req, logType, `${label} added: ${doc[nameKey]}`);
    res.status(201).json(doc);
  });

  const update = asyncHandler(async (req, res) => {
    const doc = await Model.findOne({ _id: req.params.id, ...scope(req) });
    if (!doc) return res.status(404).json({ message: `${label} not found` });
    doc.set(pick(req.body, fields)); // schoolId is not in whitelist, so it cannot be changed
    await doc.save(); // save() so model hooks (e.g. fee totals) run
    logActivity(req, logType, `${label} updated: ${doc[nameKey]}`);
    res.json(doc);
  });

  const remove = asyncHandler(async (req, res) => {
    const doc = await Model.findOneAndDelete({ _id: req.params.id, ...scope(req) });
    if (!doc) return res.status(404).json({ message: `${label} not found` });
    logActivity(req, logType, `${label} deleted: ${doc[nameKey]}`);
    res.json({ message: `${label} deleted` });
  });

  const exportCsv = asyncHandler(async (req, res) => {
    const rows = await Model.find(buildQuery(req)).sort({ createdAt: -1 }).lean();
    const csv = toCSV(rows, csvColumns);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
    res.send('﻿' + csv); // BOM so Excel reads UTF-8 correctly
  });

  return { list, getOne, create, update, remove, exportCsv };
};
