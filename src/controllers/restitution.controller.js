import { RestitutionService } from "../services/restitution.service.js";

const restitution = new RestitutionService();

const getTicketId = (req) =>
  req.validated?.params?.ticketId ?? req.params.ticketId;
const getBody = (req) => req.validated?.body ?? req.body ?? {};

const requestMeeting = async (req, res) => {
  const data = await restitution.requestMeeting(
    getTicketId(req),
    req.user,
    getBody(req),
  );
  return res.status(200).json({ message: "Meeting requested.", data });
};

const confirmMeeting = async (req, res) => {
  const data = await restitution.confirmMeeting(getTicketId(req), req.user);
  return res.status(200).json({ message: "Meeting confirmed.", data });
};

const rejectMeeting = async (req, res) => {
  const data = await restitution.rejectMeeting(
    getTicketId(req),
    req.user,
    getBody(req),
  );
  return res.status(200).json({ message: "Meeting rejected.", data });
};

const requestDeposit = async (req, res) => {
  const data = await restitution.requestDeposit(
    getTicketId(req),
    req.user,
    getBody(req),
  );
  return res.status(200).json({ message: "Staff deposit requested.", data });
};

const receiveByStaff = async (req, res) => {
  const data = await restitution.receiveByStaff(
    getTicketId(req),
    req.user,
    getBody(req),
  );
  return res.status(200).json({ message: "Object received by staff.", data });
};

const confirmRestitution = async (req, res) => {
  const data = await restitution.confirmRestitution(
    getTicketId(req),
    req.user,
    getBody(req),
  );
  return res
    .status(200)
    .json({ message: "Object restitution confirmed.", data });
};

export default {
  requestMeeting,
  confirmMeeting,
  rejectMeeting,
  requestDeposit,
  receiveByStaff,
  confirmRestitution,
};
