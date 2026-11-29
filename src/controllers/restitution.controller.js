import { RestitutionService } from "../services/restitution.service.js";

const restitution = new RestitutionService();

const requestMeeting = async (req, res) => {
  const data = await restitution.requestMeeting(
    req.validated.params.ticketId,
    req.user,
    req.validated.body,
  );
  return res.status(200).json({ message: "Meeting requested.", data });
};

const confirmMeeting = async (req, res) => {
  const data = await restitution.confirmMeeting(
    req.validated.params.ticketId,
    req.user,
  );
  return res.status(200).json({ message: "Meeting confirmed.", data });
};

const rejectMeeting = async (req, res) => {
  const data = await restitution.rejectMeeting(
    req.validated.params.ticketId,
    req.user,
    req.validated.body,
  );
  return res.status(200).json({ message: "Meeting rejected.", data });
};

const requestDeposit = async (req, res) => {
  const data = await restitution.requestDeposit(
    req.validated.params.ticketId,
    req.user,
    req.validated.body,
  );
  return res.status(200).json({ message: "Staff deposit requested.", data });
};

const receiveByStaff = async (req, res) => {
  const data = await restitution.receiveByStaff(
    req.validated.params.ticketId,
    req.user,
    req.validated.body,
  );
  return res.status(200).json({ message: "Object received by staff.", data });
};

const confirmRestitution = async (req, res) => {
  const data = await restitution.confirmRestitution(
    req.validated.params.ticketId,
    req.user,
    req.validated.body,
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
