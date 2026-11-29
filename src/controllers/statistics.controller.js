import statisticsService from "../services/statistics.service.js";

const overview = async (req, res) => {
  const data = await statisticsService.overview(req.validated.query);
  return res.status(200).json({ data });
};

const posts = async (req, res) => {
  const data = await statisticsService.posts(req.validated.query);
  return res.status(200).json({ data });
};

const users = async (req, res) => {
  const data = await statisticsService.users(req.validated.query);
  return res.status(200).json({ data });
};

const reports = async (req, res) => {
  const data = await statisticsService.reports(req.validated.query);
  return res.status(200).json({ data });
};

const places = async (req, res) => {
  const data = await statisticsService.places(req.validated.query);
  return res.status(200).json({ data });
};

const categories = async (req, res) => {
  const data = await statisticsService.categories(req.validated.query);
  return res.status(200).json({ data });
};

const matches = async (req, res) => {
  const data = await statisticsService.matches(req.validated.query);
  return res.status(200).json({ data });
};

export default { overview, posts, users, reports, places, categories, matches };
